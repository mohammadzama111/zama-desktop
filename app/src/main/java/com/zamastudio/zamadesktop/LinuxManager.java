package com.zamastudio.zamadesktop;

import android.content.Context;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebView;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.zip.GZIPInputStream;

/**
 * Linux layer: Alpine rootfs download + extract + proot se chalana.
 * Sab kuch app ke apne storage me - koi root nahi chahiye.
 */
public class LinuxManager {
    public static final String ALPINE_ARM64 = "https://dl-cdn.alpinelinux.org/alpine/v3.20/releases/aarch64/alpine-minirootfs-3.20.3-aarch64.tar.gz";
    public static final String ALPINE_ARMV7 = "https://dl-cdn.alpinelinux.org/alpine/v3.20/releases/armv7/alpine-minirootfs-3.20.3-armv7.tar.gz";

    private final Context ctx;
    private final WebView web;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private Process proc;
    private OutputStream stdin;
    private final StringBuilder logBuf = new StringBuilder();
    private final java.text.SimpleDateFormat ts = new java.text.SimpleDateFormat("HH:mm:ss.SSS", java.util.Locale.US);

    public synchronized void log(String msg) {
        String line = ts.format(new java.util.Date()) + "  " + msg;
        logBuf.append(line).append("\n");
        if (logBuf.length() > 40000) logBuf.delete(0, logBuf.length() - 40000);
        out("[log] " + msg + "\n");
    }
    public synchronized String getLog() { return logBuf.toString(); }
    public synchronized void clearLog() { logBuf.setLength(0); }

    public LinuxManager(Context c, WebView w) { ctx = c; web = w; }

    private File dir() { File d = new File(ctx.getFilesDir(), "linux"); if (!d.exists()) d.mkdirs(); return d; }
    public File rootfs() { return new File(dir(), "rootfs"); }
    public File tarball() { return new File(dir(), "alpine.tar.gz"); }

    public boolean isInstalled() {
        File sh = new File(rootfs(), "bin/sh");
        return sh.exists();
    }

    public String prootPath() {
        String libs = ctx.getApplicationInfo().nativeLibraryDir;
        File f = new File(libs, "libproot.so");
        return f.getAbsolutePath();
    }

    private String abi() {
        return Build.SUPPORTED_ABIS.length > 0 ? Build.SUPPORTED_ABIS[0] : "armeabi-v7a";
    }

    public String rootfsUrl() {
        String a = abi();
        return a.startsWith("arm64") || a.startsWith("x86_64") ? ALPINE_ARM64 : ALPINE_ARMV7;
    }

    private void js(final String code) {
        ui.post(new Runnable() { public void run() { try { web.evaluateJavascript(code, null); } catch (Exception e) { } } });
    }
    private void progress(int pct, String note) {
        js("window.__linuxProgress && window.__linuxProgress(" + pct + "," + q(note) + ")");
    }
    private void out(String text) { js("window.__linuxOut && window.__linuxOut(" + q(text) + ")"); }
    private void fail(String msg) { js("window.__linuxError && window.__linuxError(" + q(msg) + ")"); }
    private static String q(String s) {
        if (s == null) return "''";
        return "'" + s.replace("\\", "\\\\").replace("'", "\\'").replace("\n", "\\n").replace("\r", "") + "'";
    }

    /** download + extract - background thread me */
    public void install() {
        new Thread(new Runnable() {
            public void run() {
                try {
                    log("install start (abi=" + abi() + ", url=" + rootfsUrl() + ")");
                    File tb = tarball();
                    if (!tb.exists() || tb.length() < 100000) {
                        progress(1, "Download shuru: " + rootfsUrl());
                        long t0 = System.currentTimeMillis();
                        HttpURLConnection c = (HttpURLConnection) new URL(rootfsUrl()).openConnection();
                        c.setConnectTimeout(20000);
                        c.setReadTimeout(30000);
                        c.setInstanceFollowRedirects(true);
                        int code = c.getResponseCode();
                        log("download HTTP " + code + " contentLength=" + c.getContentLength());
                        if (code != 200) { fail("Download fail (HTTP " + code + "). Internet check karo, phir Dobara try."); return; }
                        int total = c.getContentLength();
                        InputStream in = c.getInputStream();
                        FileOutputStream fos = new FileOutputStream(tb);
                        byte[] buf = new byte[16384];
                        long got = 0; int n; int lastPct = -1;
                        while ((n = in.read(buf)) > 0) {
                            fos.write(buf, 0, n);
                            got += n;
                            int pct = total > 0 ? (int) (got * 60 / total) : 30;
                            if (pct != lastPct) { lastPct = pct; progress(Math.max(1, pct), "Download " + (got / 1024 / 1024) + " MB" + (total > 0 ? " / " + (total / 1024 / 1024) + " MB" : "")); }
                        }
                        fos.close(); in.close();
                        log("download end: " + got + " bytes in " + (System.currentTimeMillis() - t0) + " ms");
                        if (got < 100000) { fail("Download adhoora (" + got + " bytes). Dobara try karo."); return; }
                    } else progress(60, "Pehle se download hai");

                    progress(62, "Extract ho raha hai...");
                    log("extract start -> " + rootfs().getAbsolutePath());
                    long te = System.currentTimeMillis();
                    File rf = rootfs();
                    if (!rf.exists()) rf.mkdirs();
                    int files = extractTarGz(tb, rf);
                    log("extract end: " + files + " files in " + (System.currentTimeMillis() - te) + " ms");
                    // symlink na bane to busybox se sh bana do (Alpine me /bin/sh -> busybox hota hai)
                    File sh = new File(rf, "bin/sh");
                    if (!sh.exists()) {
                        File bb = new File(rf, "bin/busybox");
                        if (bb.exists()) {
                            copy(bb, sh);
                            sh.setExecutable(true);
                            log("bin/sh symlink nahi bana - busybox se copy kar diya (fallback)");
                        } else log("bin/busybox bhi nahi mila - rootfs adhoora");
                    }
                    // apk add ke liye DNS
                    try {
                        File etc = new File(rf, "etc"); if (!etc.exists()) etc.mkdirs();
                        File rc = new File(etc, "resolv.conf");
                        if (!rc.exists() || rc.length() < 5) {
                            FileOutputStream fo = new FileOutputStream(rc);
                            fo.write("nameserver 1.1.1.1\nnameserver 8.8.8.8\n".getBytes("UTF-8"));
                            fo.close();
                            log("resolv.conf likha (apk add ke liye)");
                        }
                    } catch (Exception e) { log("resolv.conf error: " + e.getMessage()); }
                    if (!new File(rf, "bin/sh").exists()) { fail("Extract ke baad bin/sh nahi mila (" + files + " files). Rootfs kharab - Reset karke dobara try karo."); return; }
                    progress(100, "Ho gaya: " + files + " files");
                    js("window.__linuxInstalled && window.__linuxInstalled(" + files + ")");
                } catch (Exception e) {
                    StringBuilder st = new StringBuilder();
                    for (int i = 0; i < Math.min(4, e.getStackTrace().length); i++) st.append("\n  at ").append(e.getStackTrace()[i]);
                    log("install ERROR: " + e.getClass().getName() + ": " + e.getMessage() + st);
                    fail("Error: " + e.getClass().getSimpleName() + " - " + e.getMessage());
                }
            }
        }).start();
    }

    private void copy(File src, File dst) throws IOException {
        FileInputStream in = new FileInputStream(src);
        FileOutputStream out = new FileOutputStream(dst);
        byte[] b = new byte[16384];
        int n;
        while ((n = in.read(b)) > 0) out.write(b, 0, n);
        in.close(); out.close();
    }

    private int extractTarGz(File tar, File dest) throws IOException {
        GZIPInputStream gz = new GZIPInputStream(new FileInputStream(tar), 65536);
        byte[] header = new byte[512];
        int count = 0;
        String longName = null;
        while (true) {
            int read = readFully(gz, header, 512);
            if (read < 512) break;
            boolean empty = true;
            for (int i = 0; i < 512; i++) if (header[i] != 0) { empty = false; break; }
            if (empty) break;
            String name = new String(header, 0, 100, "UTF-8").trim();
            if (name.length() == 0) break;
            if (name.startsWith("./")) name = name.substring(2);
            long size = parseOctal(header, 124, 12);
            char type = (char) header[156];
            if (type == 'L') { // long name
                byte[] buf = new byte[(int) size];
                readFully(gz, buf, (int) size);
                longName = new String(buf, "UTF-8").trim();
                skipPadding(gz, size);
                continue;
            }
            if (longName != null) { name = longName; longName = null; }
            File f = new File(dest, name);
            if (type == '5') { f.mkdirs(); }
            else if (type == '0' || type == 0) {
                if (f.getParentFile() != null) f.getParentFile().mkdirs();
                FileOutputStream fos = new FileOutputStream(f);
                long left = size;
                byte[] buf = new byte[16384];
                while (left > 0) {
                    int n = gz.read(buf, 0, (int) Math.min(buf.length, left));
                    if (n <= 0) break;
                    fos.write(buf, 0, n);
                    left -= n;
                }
                fos.close();
                count++;
            } else if (type == '2') { // symlink
                String target = new String(header, 157, 100, "UTF-8").trim();
                if (f.getParentFile() != null) f.getParentFile().mkdirs();
                try { Runtime.getRuntime().exec(new String[]{"ln", "-sf", target, f.getAbsolutePath()}).waitFor(); } catch (Exception e) { }
            }
            skipPadding(gz, size);
        }
        gz.close();
        return count;
    }

    private static void skipPadding(InputStream in, long size) throws IOException {
        long pad = (512 - (size % 512)) % 512;
        byte[] b = new byte[(int) pad];
        readFully(in, b, (int) pad);
    }
    private static int readFully(InputStream in, byte[] b, int len) throws IOException {
        int off = 0;
        while (off < len) {
            int n = in.read(b, off, len - off);
            if (n <= 0) break;
            off += n;
        }
        return off;
    }
    private static long parseOctal(byte[] h, int off, int len) {
        long v = 0; boolean any = false;
        for (int i = off; i < off + len; i++) {
            byte c = h[i];
            if (c == 0 || c == ' ') continue;
            if (c < '0' || c > '7') break;
            v = v * 8 + (c - '0'); any = true;
        }
        return any ? v : 0;
    }

    private int goodVariant = -1;

    /** proot ke alag-alag flag combos - jo pehla chale wahi use karo */
    private java.util.List<String[]> variants() {
        String proot = prootPath();
        String rf = rootfs().getAbsolutePath();
        java.util.List<String[]> list = new java.util.ArrayList<>();
        list.add(new String[]{ proot, "-0", "-r", rf, "-b", "/dev", "-b", "/proc", "-b", "/sys", "-b", "/sdcard", "-w", "/root" });
        list.add(new String[]{ proot, "--link2symlink", "-0", "-r", rf, "-b", "/dev", "-b", "/proc", "-b", "/sys", "-b", "/sdcard", "-w", "/root" });
        list.add(new String[]{ proot, "-0", "-r", rf, "-b", "/dev", "-b", "/proc", "-w", "/root" });
        list.add(new String[]{ proot, "--link2symlink", "-r", rf, "-b", "/dev", "-b", "/proc", "-w", "/" });
        list.add(new String[]{ proot, "-r", rf, "-b", "/dev", "-b", "/proc", "-w", "/" });
        return list;
    }

    /** chhota test: proot chal raha hai ya nahi - exit code + pehli stderr line log karta hai */
    public synchronized int probe() {
        if (goodVariant >= 0) return goodVariant;
        java.util.List<String[]> vs = variants();
        for (int i = 0; i < vs.size(); i++) {
            String[] base = vs.get(i);
            String[] cmd = new String[base.length + 2];
            System.arraycopy(base, 0, cmd, 0, base.length);
            cmd[base.length] = "/bin/echo";
            cmd[base.length + 1] = "zama-ok";
            StringBuilder shown = new StringBuilder();
            for (String a : cmd) shown.append(a).append(' ');
            long t0 = System.currentTimeMillis();
            try {
                ProcessBuilder pb = new ProcessBuilder(cmd);
                pb.redirectErrorStream(true);
                pb.environment().put("PROOT_TMP_DIR", dir().getAbsolutePath());
                Process p = pb.start();
                BufferedReader r = new BufferedReader(new InputStreamReader(p.getInputStream()));
                StringBuilder sb = new StringBuilder();
                String line;
                while ((line = r.readLine()) != null && sb.length() < 400) sb.append(line).append(" | ");
                boolean done = p.waitFor(12, java.util.concurrent.TimeUnit.SECONDS);
                int code = done ? p.exitValue() : -1;
                if (!done) p.destroy();
                String first = sb.length() > 0 ? sb.toString() : "(koi output nahi)";
                log("proot test #" + (i + 1) + ": exit=" + code + " | out: " + first.trim() + " | " + (System.currentTimeMillis() - t0) + "ms | " + shown.toString().replace(rootfs().getAbsolutePath(), "<rootfs>"));
                if (code == 0 && sb.toString().contains("zama-ok")) { goodVariant = i; log("proot variant #" + (i + 1) + " chala - isi se shell khulega"); return i; }
            } catch (Exception e) {
                log("proot test #" + (i + 1) + " exception: " + e.getClass().getSimpleName() + ": " + e.getMessage());
            }
        }
        log("proot ke saare variants fail - is phone par proot block lagta hai");
        return -1;
    }

    /** persistent shell - proot ke andar */
    public synchronized void start() {
        if (proc != null) { out("[shell pehle se chalu hai]\n"); return; }
        if (!isInstalled()) { fail("Linux install nahi hai. Pehle Install dabao."); return; }
        try {
            String proot = prootPath();
            log("shell start: proot=" + proot + " rootfs=" + rootfs().getAbsolutePath());
            if (!new File(proot).exists()) { fail("proot binary nahi mili (" + proot + "). APK dobara install karo."); return; }
            int v = probe();
            if (v < 0) {
                js("window.__linuxBroken && window.__linuxBroken('Is phone par Linux layer nahi chal sakti (phone ne proot block kiya). Baaki desktop chalta rahega.')");
                fail("proot is phone par nahi chala - neeche Madad dabao aur log bhejo");
                return;
            }
            String[] vb = variants().get(v);
            String[] base = new String[vb.length + 6];
            System.arraycopy(vb, 0, base, 0, vb.length);
            base[vb.length] = "/usr/bin/env";
            base[vb.length + 1] = "-i";
            base[vb.length + 2] = "HOME=/root";
            base[vb.length + 3] = "TERM=xterm-256color";
            base[vb.length + 4] = "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin";
            base[vb.length + 5] = "/bin/sh";
            ProcessBuilder pb = new ProcessBuilder(base);
            pb.redirectErrorStream(true);
            pb.environment().put("PROOT_TMP_DIR", dir().getAbsolutePath());
            StringBuilder cmdline = new StringBuilder();
            for (String a : base) cmdline.append(a).append(' ');
            log("cmd: " + cmdline);
            proc = pb.start();
            stdin = proc.getOutputStream();
            out("Alpine Linux chalu (proot).\n");
            new Thread(new Runnable() {
                public void run() {
                    int lines = 0;
                    try {
                        BufferedReader r = new BufferedReader(new InputStreamReader(proc.getInputStream()));
                        String line;
                        while ((line = r.readLine()) != null) {
                            out(line + "\n");
                            if (lines < 10) { log("out: " + line); lines++; }
                        }
                    } catch (Exception e) { log("reader error: " + e.getMessage()); }
                    int code = -999;
                    try { code = proc.waitFor(); } catch (Exception e) { }
                    log("shell exit code=" + code);
                    out("\n[shell band ho gaya, exit " + code + "]\n");
                    js("window.__linuxExit && window.__linuxExit()");
                }
            }).start();
        } catch (Exception e) {
            StringBuilder st = new StringBuilder();
            for (int i = 0; i < Math.min(4, e.getStackTrace().length); i++) st.append("\n  at ").append(e.getStackTrace()[i]);
            log("shell start ERROR: " + e.getClass().getName() + ": " + e.getMessage() + st);
            fail("Shell start nahi hui: " + e.getClass().getSimpleName() + " - " + e.getMessage());
        }
    }

    public synchronized void write(String cmd) {
        if (proc == null || stdin == null) { start(); }
        try {
            if (stdin != null) { stdin.write((cmd + "\n").getBytes("UTF-8")); stdin.flush(); }
        } catch (Exception e) { out("[write error: " + e.getMessage() + "]\n"); }
    }

    public synchronized void stop() {
        try { if (stdin != null) stdin.write("exit\n".getBytes()); } catch (Exception e) { }
        try { if (proc != null) proc.destroy(); } catch (Exception e) { }
        proc = null; stdin = null;
    }

    public void reset() {
        log("reset: rootfs + tarball delete");
        stop();
        deleteTree(rootfs());
        File tb = tarball(); if (tb.exists()) tb.delete();
        js("window.__linuxReset && window.__linuxReset()");
    }

    private void deleteTree(File f) {
        if (f == null || !f.exists()) return;
        File[] kids = f.listFiles();
        if (kids != null) for (File k : kids) deleteTree(k);
        f.delete();
    }

    public String readRootfs(String sub) {
        try {
            File f = new File(rootfs(), sub == null ? "" : sub);
            if (!f.exists() || f.isDirectory()) return "";
            if (f.length() > 1024 * 1024) return "[bada file: " + f.length() + " bytes - terminal me cat karo]";
            FileInputStream in = new FileInputStream(f);
            byte[] b = new byte[(int) f.length()];
            int n = in.read(b);
            in.close();
            return n > 0 ? new String(b, 0, n, "UTF-8") : "";
        } catch (Exception e) { return "[read error: " + e.getMessage() + "]"; }
    }

    public String listRootfs(String sub) {
        File d = new File(rootfs(), sub == null ? "" : sub);
        StringBuilder sb = new StringBuilder();
        File[] kids = d.listFiles();
        if (kids == null) return "";
        java.util.Arrays.sort(kids);
        for (File k : kids) sb.append(k.getName()).append(k.isDirectory() ? "/" : "").append("\n");
        return sb.toString();
    }
}
