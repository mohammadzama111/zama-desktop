package com.zamastudio.linuxprobe;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.graphics.Color;
import android.graphics.Typeface;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.system.Os;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.util.concurrent.TimeUnit;
import java.util.zip.GZIPInputStream;

/**
 * Linux Probe - ek chhota APK jo phone par sirf teen cheezein karta hai:
 *  1) andar bundled proot (armhf) ko nativeLibraryDir se chalata hai
 *  2) andar bundled Alpine armv7 (32-bit) rootfs ko extract karta hai
 *  3) proot ke andar "ls /" chala kar output screen par dikhata hai
 * Sab kuch offline - koi download nahi, koi server nahi.
 */
public class MainActivity extends Activity {

    private TextView logView, verdict;
    private final StringBuilder log = new StringBuilder();
    private final Handler ui = new Handler(Looper.getMainLooper());
    private boolean running = false;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.parseColor("#0a1018"));
        int pad = dp(10);
        root.setPadding(pad, pad, pad, pad);

        verdict = new TextView(this);
        verdict.setText("Test chal raha hai...");
        verdict.setTextColor(Color.parseColor("#9fc0ff"));
        verdict.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        verdict.setTypeface(Typeface.DEFAULT_BOLD);
        verdict.setPadding(0, 0, 0, dp(8));
        root.addView(verdict);

        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.addView(btn("Dobara chalao", new Runnable() { public void run() { start(); } }));
        bar.addView(btn("Copy log", new Runnable() { public void run() { copyLog(); } }));
        bar.addView(btn("Log save", new Runnable() { public void run() { saveLog(); } }));
        root.addView(bar);

        logView = new TextView(this);
        logView.setTextColor(Color.parseColor("#d8e6ff"));
        logView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11);
        logView.setTypeface(Typeface.MONOSPACE);
        logView.setTextIsSelectable(true);
        ScrollView sv = new ScrollView(this);
        HorizontalScrollView hs = new HorizontalScrollView(this);
        hs.addView(logView);
        sv.addView(hs);
        root.addView(sv, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f));

        setContentView(root);
        start();
    }

    private Button btn(String label, final Runnable r) {
        Button b = new Button(this);
        b.setText(label);
        b.setAllCaps(false);
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        b.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { r.run(); } });
        return b;
    }

    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    private void say(String line) {
        final String s = line;
        ui.post(new Runnable() {
            public void run() {
                log.append(s).append('\n');
                logView.setText(log.toString());
            }
        });
    }

    private String stamp() {
        return new java.text.SimpleDateFormat("HH:mm:ss.SSS", java.util.Locale.US).format(new java.util.Date());
    }

    private void step(String s) { say(stamp() + "  " + s); }

    private void start() {
        if (running) return;
        running = true;
        log.setLength(0);
        ui.post(new Runnable() { public void run() {
            verdict.setText("Test chal raha hai...");
            logView.setText("");
        }});
        new Thread(new Runnable() { public void run() {
            try { runProbe(); } catch (Throwable t) {
                step("FATAL " + t.getClass().getSimpleName() + ": " + t.getMessage());
                ui.post(new Runnable() { public void run() { verdict.setText("FAIL - " + t.getClass().getSimpleName()); } });
            } finally { running = false; }
        }}).start();
    }

    private void runProbe() {
        step("=== Linux Probe 1.0 ===");
        step("phone: " + Build.MANUFACTURER + " " + Build.MODEL + " | android " + Build.VERSION.RELEASE + " (sdk " + Build.VERSION.SDK_INT + ")");
        StringBuilder abis = new StringBuilder();
        for (String a : Build.SUPPORTED_ABIS) abis.append(a).append(' ');
        step("abis: " + abis.toString().trim());
        boolean is64 = Build.SUPPORTED_64_BIT_ABIS != null && Build.SUPPORTED_64_BIT_ABIS.length > 0;
        step("64-bit support: " + is64 + " | app ABI: " + (Build.SUPPORTED_ABIS.length > 0 ? Build.SUPPORTED_ABIS[0] : "-"));
        step("bundled proot: armhf (32-bit) + aarch64 (64-bit) dono");

        File proot = new File(getApplicationInfo().nativeLibraryDir, "libproot.so");
        step("proot path: " + proot.getAbsolutePath());
        if (!proot.exists()) {
            step("PROOT FILE NAHI MILA - APK me lib/<abi>/libproot.so nahi hai");
            done("FAIL - proot file missing");
            return;
        }
        proot.setExecutable(true);
        step("proot size: " + proot.length() + " bytes, executable=" + proot.canExecute());

        File rootfs = new File(getFilesDir(), "rootfs");
        if (!new File(rootfs, "bin/sh").exists()) {
            step("rootfs extract ho raha hai (alpine armv7, ~3 MB tar.gz)...");
            long t0 = System.currentTimeMillis();
            int n = extractAssets("alpine-armv7.tar.gz", rootfs);
            step("extract: " + n + " entries, " + (System.currentTimeMillis() - t0) + " ms -> " + rootfs.getAbsolutePath());
        } else {
            step("rootfs pehle se extracted: " + rootfs.getAbsolutePath());
        }
        File sh = new File(rootfs, "bin/sh");
        File bb = new File(rootfs, "bin/busybox");
        if (!sh.exists() && bb.exists()) {
            step("bin/sh symlink nahi bana - busybox se copy kar raha hoon (fallback)");
            try { copyFile(bb, sh); sh.setExecutable(true, false); } catch (Throwable t) { step("fallback fail: " + t); }
        }
        step("bin/sh exists: " + sh.exists() + " | bin/busybox: " + bb.exists());
        if (!sh.exists()) {
            done("FAIL - rootfs theek se extract nahi hua");
            return;
        }

        // 1) proot --version (proves: exec + static binary chal gaya)
        String v = runCmd(new String[]{proot.getAbsolutePath(), "--version"}, 8000);
        step("proot --version -> " + v);

        // 2) ptrace test - rootfs ke bina, sirf phone ka apna shell
        String ptrace = runCmd(new String[]{proot.getAbsolutePath(), "-0", "-r", "/", "/system/bin/sh", "-c", "echo PROOT-ALIVE; id"}, 12000);
        step("proot -r / (ptrace test) -> " + ptrace);

        // 2) proot ke andar ls / (variant 1: -0 ke saath)
        String rf = rootfs.getAbsolutePath();
        String[][] variants = new String[][]{
            { proot.getAbsolutePath(), "-0", "-r", rf, "-b", "/dev", "-b", "/proc", "-b", "/sys", "-w", "/" },
            { proot.getAbsolutePath(), "--link2symlink", "-0", "-r", rf, "-b", "/dev", "-b", "/proc", "-w", "/" },
            { proot.getAbsolutePath(), "-0", "-r", rf, "-b", "/dev", "-w", "/" },
            { proot.getAbsolutePath(), "-r", rf, "-b", "/dev", "-w", "/" }
        };
        for (int i = 0; i < variants.length; i++) {
            String[] base = variants[i];
            String[] cmd = new String[base.length + 3];
            System.arraycopy(base, 0, cmd, 0, base.length);
            cmd[base.length] = "/bin/sh";
            cmd[base.length + 1] = "-c";
            cmd[base.length + 2] = "echo PROBE-START; cat /etc/alpine-release; uname -a; ls /; echo PROBE-END";
            long t0 = System.currentTimeMillis();
            String out = runCmd(cmd, 20000);
            long ms = System.currentTimeMillis() - t0;
            step("--- variant " + (i + 1) + " (" + (i == 0 ? "-0 + dev/proc/sys" : i == 1 ? "--link2symlink -0" : i == 2 ? "-0 sirf /dev" : "bina -0") + ") " + ms + " ms");
            step(out);
            if (out.contains("PROBE-END") && out.contains("exit=0")) {
                done("PASS - proot chala, Linux ke andar ls / ka output upar hai");
                return;
            }
        }
        done("FAIL - proot ke chaaro variant fail (upar ka error text bhejo)");
    }

    private void done(String verdictText) {
        final String v = verdictText;
        step("=== RESULT: " + v + " ===");
        ui.post(new Runnable() { public void run() {
            verdict.setText(v);
            verdict.setTextColor(v.startsWith("PASS") ? Color.parseColor("#7ee2a8") : Color.parseColor("#ff9b9b"));
        }});
    }

    /** command chalao, stdout+stderr + exit code ek string me */
    private String runCmd(String[] cmd, int timeoutMs) {
        StringBuilder sb = new StringBuilder();
        try {
            ProcessBuilder pb = new ProcessBuilder(cmd);
            pb.redirectErrorStream(true);
            pb.environment().put("PROOT_TMP_DIR", getFilesDir().getAbsolutePath());
            pb.environment().put("PROOT_NO_SECCOMP", "1");
            Process p = pb.start();
            BufferedReader r = new BufferedReader(new InputStreamReader(p.getInputStream()));
            String line;
            int lines = 0;
            while ((line = r.readLine()) != null && lines < 40) { sb.append(line).append('\n'); lines++; }
            boolean fin = p.waitFor(timeoutMs, TimeUnit.MILLISECONDS);
            if (!fin) { p.destroy(); sb.append("(timeout ").append(timeoutMs).append("ms)\n"); }
            sb.append("exit=").append(fin ? p.exitValue() : -1);
        } catch (Throwable t) {
            sb.append("EXCEPTION ").append(t.getClass().getSimpleName()).append(": ").append(t.getMessage());
        }
        return sb.toString();
    }

    /* ---------- tar.gz extractor (symlink support ke saath) ---------- */
    private int extractAssets(String assetName, File destDir) {
        int count = 0;
        try {
            InputStream raw = getAssets().open(assetName);
            GZIPInputStream gz = new GZIPInputStream(raw, 65536);
            byte[] header = new byte[512];
            byte[] buf = new byte[65536];
            while (true) {
                int got = readFully(gz, header, 512);
                if (got < 512) break;
                boolean empty = true;
                for (byte b : header) if (b != 0) { empty = false; break; }
                if (empty) break;
                String name = cstr(header, 0, 100);
                String prefix = cstr(header, 345, 155);
                if (prefix.length() > 0) name = prefix + "/" + name;
                long size = octal(header, 124, 12);
                int mode = (int) octal(header, 100, 8);
                char type = (char) header[156];
                String link = cstr(header, 157, 100);
                name = name.replaceFirst("^\\./", "");
                if (name.length() == 0) { skip(gz, size); continue; }
                File out = new File(destDir, name);
                if (type == '5' || name.endsWith("/")) {
                    out.mkdirs();
                } else if (type == '2') {
                    try {
                        if (out.getParentFile() != null) out.getParentFile().mkdirs();
                        if (out.exists() || isSymlink(out)) out.delete();
                        Os.symlink(link, out.getAbsolutePath());
                    } catch (Throwable t) { /* symlink fail - chhod do */ }
                } else if (type == '1') {
                    File src = new File(destDir, link);
                    try { copyFile(src, out); } catch (Throwable t) { }
                } else if (type == '0' || type == 0) {
                    if (out.getParentFile() != null) out.getParentFile().mkdirs();
                    FileOutputStream fo = new FileOutputStream(out);
                    long left = size;
                    while (left > 0) {
                        int want = (int) Math.min(buf.length, left);
                        int r = gz.read(buf, 0, want);
                        if (r <= 0) break;
                        fo.write(buf, 0, r);
                        left -= r;
                    }
                    fo.close();
                    out.setExecutable((mode & 0111) != 0, false);
                    out.setReadable(true, false);
                    count++;
                } else {
                    skip(gz, size);
                }
                long pad = (512 - (size % 512)) % 512;
                if (pad > 0) skip(gz, pad);
            }
            gz.close();
        } catch (Throwable t) {
            step("extract error: " + t.getClass().getSimpleName() + ": " + t.getMessage());
        }
        return count;
    }

    private boolean isSymlink(File f) {
        try { return android.system.Os.lstat(f.getAbsolutePath()).st_mode != 0 && (android.system.OsConstants.S_IFMT & android.system.Os.lstat(f.getAbsolutePath()).st_mode) == android.system.OsConstants.S_IFLNK; }
        catch (Throwable t) { return false; }
    }

    private void copyFile(File src, File dst) throws Exception {
        InputStream in = new java.io.FileInputStream(src);
        if (dst.getParentFile() != null) dst.getParentFile().mkdirs();
        OutputStream out = new FileOutputStream(dst);
        byte[] b = new byte[65536];
        int n;
        while ((n = in.read(b)) > 0) out.write(b, 0, n);
        in.close(); out.close();
    }

    private int readFully(InputStream in, byte[] b, int len) throws Exception {
        int off = 0;
        while (off < len) {
            int r = in.read(b, off, len - off);
            if (r <= 0) break;
            off += r;
        }
        return off;
    }

    private void skip(InputStream in, long n) throws Exception {
        long left = n;
        while (left > 0) {
            long s = in.skip(left);
            if (s <= 0) { if (in.read() < 0) break; left--; } else left -= s;
        }
    }

    private String cstr(byte[] b, int off, int len) {
        int end = off;
        while (end < off + len && b[end] != 0) end++;
        return new String(b, off, end - off).trim();
    }

    private long octal(byte[] b, int off, int len) {
        String s = cstr(b, off, len).trim();
        if (s.length() == 0) return 0;
        try { return Long.parseLong(s, 8); } catch (Exception e) { return 0; }
    }

    /* ---------- copy / save ---------- */
    private void copyLog() {
        try {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            cm.setPrimaryClip(ClipData.newPlainText("linux-probe", log.toString()));
            ui.post(new Runnable() { public void run() { verdict.setText("Log copy ho gaya"); } });
        } catch (Throwable t) { }
    }

    private void saveLog() {
        String body = log.toString();
        File f;
        try {
            File dir = new File(Environment.getExternalStorageDirectory(), "ZamaProbe");
            if (!dir.exists()) dir.mkdirs();
            f = new File(dir, "probe.txt");
            FileOutputStream fo = new FileOutputStream(f);
            fo.write(body.getBytes("UTF-8"));
            fo.close();
        } catch (Throwable t) {
            try {
                f = new File(getExternalFilesDir(null), "probe.txt");
                FileOutputStream fo = new FileOutputStream(f);
                fo.write(body.getBytes("UTF-8"));
                fo.close();
            } catch (Throwable t2) { f = null; }
        }
        final String p = f == null ? "save fail" : f.getAbsolutePath();
        ui.post(new Runnable() { public void run() { verdict.setText(p.indexOf("/") == 0 ? ("Log save: " + p) : p); } });
    }
}
