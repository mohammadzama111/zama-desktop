package com.zamastudio.zamadesktop;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import java.util.zip.ZipOutputStream;

public class MainActivity extends Activity {
    private WebView web;
    private LinuxManager linux;
    private final Handler ui = new Handler(Looper.getMainLooper());

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setAllowFileAccessFromFileURLs(true);
        s.setAllowUniversalAccessFromFileURLs(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setTextZoom(100);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient());
        linux = new LinuxManager(this, web);
        web.addJavascriptInterface(new Bridge(), "ZamaBridge");
        setContentView(web);
        web.loadUrl("file:///android_asset/desktop/index.html");
        askPermissions();
    }

    private void askPermissions() {
        if (Build.VERSION.SDK_INT >= 23) {
            List<String> need = new ArrayList<>();
            if (Build.VERSION.SDK_INT <= 32) need.add(android.Manifest.permission.READ_EXTERNAL_STORAGE);
            else {
                need.add(android.Manifest.permission.READ_MEDIA_IMAGES);
                need.add(android.Manifest.permission.READ_MEDIA_VIDEO);
                need.add(android.Manifest.permission.READ_MEDIA_AUDIO);
            }
            String[] arr = need.toArray(new String[0]);
            try { requestPermissions(arr, 7); } catch (Exception e) { }
        }
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(function(){var w=window.ZamaDesktop;if(!w)return 'no';" +
                "var wins=document.querySelectorAll('.win:not(.min)');" +
                "if(wins.length){var last=wins[wins.length-1];var c=last.querySelector('.title .close');if(c){c.click();return 'closed';}}" +
                "return 'exit';})()", value -> {
            if (value != null && value.contains("exit")) {
                ui.post(() -> MainActivity.super.onBackPressed());
            }
        });
    }

    /** JS bridge - desktop UI in sab functions ko call karti hai */
    public class Bridge {
        private String home() {
            File f = getExternalFilesDir(null);
            if (f == null) f = getFilesDir();
            if (!f.exists()) f.mkdirs();
            return f.getAbsolutePath();
        }

        @JavascriptInterface
        public String homeDir() { return home(); }

        @JavascriptInterface
        public String catalog() {
            try {
                InputStream in = getAssets().open("desktop/catalog.json");
                BufferedReader r = new BufferedReader(new InputStreamReader(in, "UTF-8"));
                StringBuilder sb = new StringBuilder();
                String line;
                while ((line = r.readLine()) != null) sb.append(line);
                r.close();
                return sb.toString();
            } catch (Exception e) { return ""; }
        }

        @JavascriptInterface
        public String sysInfo() {
            JSONObject o = new JSONObject();
            try {
                o.put("model", Build.MANUFACTURER + " " + Build.MODEL);
                o.put("android", Build.VERSION.RELEASE + " (API " + Build.VERSION.SDK_INT + ")");
                o.put("abi", Build.SUPPORTED_ABIS.length > 0 ? Build.SUPPORTED_ABIS[0] : "-");
                android.app.ActivityManager am = (android.app.ActivityManager) getSystemService(ACTIVITY_SERVICE);
                android.app.ActivityManager.MemoryInfo mi = new android.app.ActivityManager.MemoryInfo();
                am.getMemoryInfo(mi);
                o.put("ram", (mi.totalMem / (1024 * 1024)) + " MB");
            } catch (Exception e) { }
            return o.toString();
        }

        @JavascriptInterface
        public String listDir(String path) {
            JSONArray arr = new JSONArray();
            try {
                File d = new File(path);
                if (!d.exists()) d = new File(home());
                File[] files = d.listFiles();
                if (files == null) return "[]";
                for (File f : files) {
                    JSONObject o = new JSONObject();
                    o.put("name", f.getName());
                    o.put("dir", f.isDirectory());
                    o.put("size", f.length());
                    o.put("mtime", f.lastModified());
                    arr.put(o);
                }
            } catch (Exception e) { }
            return arr.toString();
        }

        @JavascriptInterface
        public String readFile(String path) {
            try {
                File f = new File(path);
                if (!f.exists() || f.isDirectory()) return "";
                if (f.length() > 2 * 1024 * 1024) return "[file bada hai: " + f.length() + " bytes]";
                FileInputStream in = new FileInputStream(f);
                byte[] buf = new byte[(int) f.length()];
                int n = in.read(buf);
                in.close();
                return n > 0 ? new String(buf, 0, n, "UTF-8") : "";
            } catch (Exception e) { return "[read error: " + e.getMessage() + "]"; }
        }

        @JavascriptInterface
        public boolean writeFile(String path, String text) {
            try {
                File f = new File(path);
                if (f.getParentFile() != null) f.getParentFile().mkdirs();
                FileOutputStream out = new FileOutputStream(f);
                out.write(text.getBytes("UTF-8"));
                out.close();
                return true;
            } catch (Exception e) { return false; }
        }

        @JavascriptInterface
        public boolean mkdir(String path) {
            try { return new File(path).mkdirs(); } catch (Exception e) { return false; }
        }

        @JavascriptInterface
        public boolean remove(String path) {
            try { return deleteRec(new File(path)); } catch (Exception e) { return false; }
        }

        private boolean deleteRec(File f) {
            if (f.isDirectory()) {
                File[] kids = f.listFiles();
                if (kids != null) for (File k : kids) deleteRec(k);
            }
            return f.delete();
        }

        @JavascriptInterface
        public String runShell(String cmd) {
            StringBuilder sb = new StringBuilder();
            try {
                ProcessBuilder pb = new ProcessBuilder("/system/bin/sh", "-c", cmd);
                pb.redirectErrorStream(true);
                final Process p = pb.start();
                InputStream in = p.getInputStream();
                byte[] buf = new byte[8192];
                long end = System.currentTimeMillis() + 15000;
                int total = 0;
                while (true) {
                    int avail = in.available();
                    if (avail > 0) {
                        int n = in.read(buf, 0, Math.min(avail, buf.length));
                        if (n > 0) { sb.append(new String(buf, 0, n, "UTF-8")); total += n; }
                        if (total > 60000) { sb.append("\n[...output cut]"); break; }
                    } else {
                        try { p.exitValue(); break; } catch (IllegalThreadStateException e) { }
                        if (System.currentTimeMillis() > end) { p.destroy(); sb.append("\n[timeout 15s]"); break; }
                        Thread.sleep(30);
                    }
                }
                p.waitFor(2, TimeUnit.SECONDS);
            } catch (Exception e) {
                return "error: " + e.getMessage();
            }
            return sb.toString();
        }

        @JavascriptInterface
        public boolean installApp(String id) {
            try {
                File dest = new File(getFilesDir(), "apps/" + id);
                if (!dest.exists()) dest.mkdirs();
                File marker = new File(dest, "installed.json");
                FileOutputStream out = new FileOutputStream(marker);
                out.write(("{\"id\":\"" + id + "\",\"at\":" + System.currentTimeMillis() + "}").getBytes("UTF-8"));
                out.close();
                return true;
            } catch (Exception e) { return false; }
        }

        @JavascriptInterface
        public boolean uninstallApp(String id) {
            try { return deleteRec(new File(getFilesDir(), "apps/" + id)); } catch (Exception e) { return false; }
        }

        @JavascriptInterface
        public boolean linuxInstalled() { return linux.isInstalled(); }

        @JavascriptInterface
        public String linuxInfo() {
            JSONObject o = new JSONObject();
            try {
                o.put("installed", linux.isInstalled());
                o.put("abi", Build.SUPPORTED_ABIS[0]);
                o.put("url", linux.rootfsUrl());
                o.put("sizeMb", linux.rootfsUrl().contains("aarch64") ? 3.9 : 3.7);
                o.put("proot", new File(linux.prootPath()).exists());
            } catch (Exception e) { }
            return o.toString();
        }

        @JavascriptInterface
        public void linuxInstall() { linux.install(); }

        @JavascriptInterface
        public void linuxStart() { linux.start(); }

        @JavascriptInterface
        public void linuxWrite(String cmd) { linux.write(cmd); }

        @JavascriptInterface
        public void linuxStop() { linux.stop(); }

        @JavascriptInterface
        public void linuxReset() { linux.reset(); }

        @JavascriptInterface
        public String linuxLog() { return linux.getLog(); }

        @JavascriptInterface
        public void linuxClearLog() { linux.clearLog(); }

        @JavascriptInterface
        public String saveLog() {
            String text = linux.getLog();
            String stamp = new java.text.SimpleDateFormat("yyyy-MM-dd HH:mm:ss", java.util.Locale.US).format(new java.util.Date());
            String body = "Zama Desktop log\n" + stamp + "\n" + infoLine() + "\n---\n" + text;
            try {
                File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOCUMENTS), "ZamaDesktop");
                if (!dir.exists()) dir.mkdirs();
                File f = new File(dir, "log.txt");
                FileOutputStream fo = new FileOutputStream(f);
                fo.write(body.getBytes("UTF-8"));
                fo.close();
                return f.getAbsolutePath();
            } catch (Exception e) {
                try {
                    File f = new File(getExternalFilesDir(null), "log.txt");
                    FileOutputStream fo = new FileOutputStream(f);
                    fo.write(body.getBytes("UTF-8"));
                    fo.close();
                    return f.getAbsolutePath();
                } catch (Exception e2) { return "error: " + e2.getMessage(); }
            }
        }

        private String infoLine() {
            return "model=" + Build.MANUFACTURER + " " + Build.MODEL + " android=" + Build.VERSION.RELEASE
                + " sdk=" + Build.VERSION.SDK_INT + " abi=" + (Build.SUPPORTED_ABIS.length > 0 ? Build.SUPPORTED_ABIS[0] : "-");
        }

        @JavascriptInterface
        public String linuxList(String sub) { return linux.listRootfs(sub); }

        @JavascriptInterface
        public String linuxRead(String sub) { return linux.readRootfs(sub); }

        @JavascriptInterface
        public boolean openBrowser(String u) {
            try {
                Intent i = new Intent(MainActivity.this, BrowserActivity.class);
                i.putExtra("url", u == null ? "" : u);
                startActivity(i);
                return true;
            } catch (Exception e) { return false; }
        }

        @JavascriptInterface
        public String screenshot() {
            try {
                View v = getWindow().getDecorView();
                Bitmap bmp = Bitmap.createBitmap(v.getWidth(), v.getHeight(), Bitmap.Config.ARGB_8888);
                v.draw(new android.graphics.Canvas(bmp));
                File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES), "ZamaDesktop");
                if (!dir.exists()) dir.mkdirs();
                File f = new File(dir, "zama-" + System.currentTimeMillis() + ".png");
                FileOutputStream out = new FileOutputStream(f);
                bmp.compress(Bitmap.CompressFormat.PNG, 100, out);
                out.close();
                return f.getAbsolutePath();
            } catch (Exception e) { return "error: " + e.getMessage(); }
        }

        @JavascriptInterface
        public String openFile(String path) {
            try {
                File f = new File(path);
                if (!f.exists()) return "file nahi mili";
                Uri u = Uri.parse("content://com.zamastudio.zamadesktop.files" + f.getAbsolutePath());
                Intent i = new Intent(Intent.ACTION_VIEW);
                i.setDataAndType(u, mimeOf(f.getName()));
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i);
                return "true";
            } catch (Exception e) { return "error: " + e.getMessage(); }
        }

        private String mimeOf(String name) {
            String n = name.toLowerCase();
            if (n.endsWith(".pdf")) return "application/pdf";
            if (n.endsWith(".mp4")) return "video/mp4";
            if (n.endsWith(".mkv")) return "video/x-matroska";
            if (n.endsWith(".mp3")) return "audio/mpeg";
            if (n.endsWith(".jpg") || n.endsWith(".jpeg")) return "image/jpeg";
            if (n.endsWith(".png")) return "image/png";
            if (n.endsWith(".txt") || n.endsWith(".md") || n.endsWith(".log")) return "text/plain";
            return "*/*";
        }

        @JavascriptInterface
        public String unzip(String path) {
            File zip = new File(path);
            if (!zip.exists()) return "zip nahi mili";
            File outDir = new File(zip.getParentFile(), zip.getName().replaceAll("\\.zip$", ""));
            if (!outDir.exists()) outDir.mkdirs();
            int n = 0;
            try {
                ZipInputStream zin = new ZipInputStream(new FileInputStream(zip));
                ZipEntry e;
                byte[] buf = new byte[8192];
                while ((e = zin.getNextEntry()) != null) {
                    File out = new File(outDir, e.getName());
                    if (e.isDirectory()) { out.mkdirs(); continue; }
                    if (out.getParentFile() != null) out.getParentFile().mkdirs();
                    FileOutputStream fos = new FileOutputStream(out);
                    int r;
                    while ((r = zin.read(buf)) > 0) fos.write(buf, 0, r);
                    fos.close();
                    n++;
                }
                zin.close();
            } catch (Exception ex) { return "unzip error: " + ex.getMessage(); }
            return n + " files -> " + outDir.getAbsolutePath();
        }

        @JavascriptInterface
        public String zip(String dirPath) {
            File dir = new File(dirPath);
            if (!dir.exists()) return "folder nahi mili";
            File out = new File(dir.getParentFile(), dir.getName() + ".zip");
            try {
                ZipOutputStream zos = new ZipOutputStream(new FileOutputStream(out));
                zipDir(dir, dir, zos);
                zos.close();
            } catch (Exception e) { return "zip error: " + e.getMessage(); }
            return out.getAbsolutePath();
        }

        private void zipDir(File root, File f, ZipOutputStream zos) throws IOException {
            File[] kids = f.listFiles();
            if (kids == null) return;
            for (File k : kids) {
                String rel = root.toURI().relativize(k.toURI()).getPath();
                if (k.isDirectory()) { zos.putNextEntry(new ZipEntry(rel)); zos.closeEntry(); zipDir(root, k, zos); }
                else {
                    zos.putNextEntry(new ZipEntry(rel));
                    FileInputStream in = new FileInputStream(k);
                    byte[] buf = new byte[8192];
                    int r;
                    while ((r = in.read(buf)) > 0) zos.write(buf, 0, r);
                    in.close();
                    zos.closeEntry();
                }
            }
        }
    }
}
