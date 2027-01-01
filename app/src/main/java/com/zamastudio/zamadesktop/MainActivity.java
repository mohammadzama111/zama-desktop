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

        /* ---------------- v0.6: shared storage (asli /sdcard) ---------------- */
        private boolean storageOk() {
            if (Build.VERSION.SDK_INT >= 30) return Environment.isExternalStorageManager();
            return checkSelfPermission(android.Manifest.permission.READ_EXTERNAL_STORAGE) == android.content.pm.PackageManager.PERMISSION_GRANTED;
        }

        @JavascriptInterface
        public boolean storageGranted() { return storageOk(); }

        @JavascriptInterface
        public void requestStorage() {
            ui.post(() -> {
                try {
                    if (Build.VERSION.SDK_INT >= 30) {
                        Intent i = new Intent(android.provider.Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION);
                        i.setData(Uri.parse("package:" + getPackageName()));
                        startActivity(i);
                    } else {
                        requestPermissions(new String[]{android.Manifest.permission.READ_EXTERNAL_STORAGE,
                                android.Manifest.permission.WRITE_EXTERNAL_STORAGE}, 8);
                    }
                } catch (Exception ex) {
                    try { startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION)); }
                    catch (Exception ex2) { }
                }
            });
        }

        private File sharedRoot() {
            File f = Environment.getExternalStorageDirectory();
            return f == null ? new File("/sdcard") : f;
        }

        @JavascriptInterface
        public String sharedInfo() {
            JSONObject o = new JSONObject();
            try {
                File root = sharedRoot();
                o.put("granted", storageOk());
                o.put("root", root.getAbsolutePath());
                o.put("sdk", Build.VERSION.SDK_INT);
                JSONArray arr = new JSONArray();
                String[] names = {"Download", "DCIM", "Pictures", "WhatsApp", "Music", "Documents", "Movies", "Android"};
                for (String n : names) {
                    File d = new File(root, n);
                    JSONObject it = new JSONObject();
                    it.put("name", n);
                    it.put("path", d.getAbsolutePath());
                    it.put("exists", d.exists() && d.isDirectory());
                    arr.put(it);
                }
                o.put("dirs", arr);
                try {
                    android.os.StatFs st = new android.os.StatFs(root.getAbsolutePath());
                    o.put("free", st.getAvailableBytes());
                    o.put("total", st.getTotalBytes());
                } catch (Exception ignored) { }
            } catch (Exception ex) { }
            return o.toString();
        }

        @JavascriptInterface
        public String listShared(String path) {
            JSONObject out = new JSONObject();
            try {
                if (!storageOk()) { out.put("ok", false); out.put("error", "permission"); return out.toString(); }
                File d = (path == null || path.isEmpty()) ? sharedRoot() : new File(path);
                if (!d.exists()) { out.put("ok", false); out.put("error", "folder nahi mila"); return out.toString(); }
                if (!d.isDirectory()) { out.put("ok", false); out.put("error", "ye folder nahi hai"); return out.toString(); }
                JSONArray arr = new JSONArray();
                File[] files = d.listFiles();
                if (files != null) {
                    java.util.Arrays.sort(files, (File a, File b) -> {
                        if (a.isDirectory() != b.isDirectory()) return a.isDirectory() ? -1 : 1;
                        return a.getName().compareToIgnoreCase(b.getName());
                    });
                    for (File f : files) {
                        JSONObject it = new JSONObject();
                        it.put("name", f.getName());
                        it.put("dir", f.isDirectory());
                        it.put("size", f.isDirectory() ? 0 : f.length());
                        it.put("mtime", f.lastModified());
                        it.put("mime", f.isDirectory() ? "" : mimeOf(f.getName()));
                        arr.put(it);
                    }
                }
                out.put("ok", true);
                out.put("path", d.getAbsolutePath());
                out.put("entries", arr);
            } catch (Exception ex) {
                try { out.put("ok", false); out.put("error", String.valueOf(ex.getMessage())); } catch (Exception ignored) { }
            }
            return out.toString();
        }

        /** text file shared storage me save (Documents/ZamaDesktop/...) */
        @JavascriptInterface
        public String saveText(String relPath, String text) {
            try {
                File root = sharedRoot();
                File f = new File(root, relPath);
                if (f.getParentFile() != null) f.getParentFile().mkdirs();
                FileOutputStream out = new FileOutputStream(f);
                out.write(text.getBytes("UTF-8"));
                out.close();
                return f.getAbsolutePath();
            } catch (Exception ex) {
                try {
                    File f = new File(getExternalFilesDir(null), "saved.txt");
                    FileOutputStream out = new FileOutputStream(f);
                    out.write(text.getBytes("UTF-8"));
                    out.close();
                    return f.getAbsolutePath();
                } catch (Exception ex2) { return "save fail: " + ex2.getMessage(); }
            }
        }

        /* ---------------- v0.9: app log (Log window me dikhta hai) ---------------- */
        private final StringBuilder appLogBuf = new StringBuilder();

        @JavascriptInterface
        public void appLog(String line) {
            try {
                String ts = new java.text.SimpleDateFormat("HH:mm:ss", java.util.Locale.US).format(new java.util.Date());
                if (appLogBuf.length() > 20000) appLogBuf.delete(0, appLogBuf.length() - 16000);
                appLogBuf.append(ts).append("  ").append(line == null ? "" : line).append('\n');
            } catch (Exception ignored) { }
        }

        @JavascriptInterface
        public String appLogText() { return appLogBuf.toString(); }

        /* ---------------- v0.8: camera + alarm ---------------- */
        @JavascriptInterface
        public String takePhoto() {
            try {
                File dir = new File(sharedRoot(), "DCIM/ZamaDesktop");
                if (!dir.exists()) dir.mkdirs();
                File f = new File(dir, "zama-" + System.currentTimeMillis() + ".jpg");
                Uri u = Uri.parse("content://com.zamastudio.zamadesktop.files" + f.getAbsolutePath());
                Intent i = new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE);
                i.putExtra(android.provider.MediaStore.EXTRA_OUTPUT, u);
                i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                ui.post(() -> { try { startActivity(i); } catch (Exception ex) { } });
                return f.getAbsolutePath();
            } catch (Exception ex) { return "error: " + ex.getMessage(); }
        }

        @JavascriptInterface
        public boolean setAlarm(int hour, int minute) {
            try {
                Intent i = new Intent(android.provider.AlarmClock.ACTION_SET_ALARM);
                i.putExtra(android.provider.AlarmClock.EXTRA_HOUR, hour);
                i.putExtra(android.provider.AlarmClock.EXTRA_MINUTES, minute);
                i.putExtra(android.provider.AlarmClock.EXTRA_SKIP_UI, false);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i);
                return true;
            } catch (Exception ex) { return false; }
        }

        @JavascriptInterface
        public boolean openUrl(String url) {
            try {
                Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i);
                return true;
            } catch (Exception ex) { return false; }
        }

        /* ---------------- v0.6: installed apps ---------------- */
        private String iconB64(android.graphics.drawable.Drawable d) {
            try {
                int sz = 96;
                Bitmap bmp = Bitmap.createBitmap(sz, sz, Bitmap.Config.ARGB_8888);
                android.graphics.Canvas c = new android.graphics.Canvas(bmp);
                d.setBounds(0, 0, sz, sz);
                d.draw(c);
                java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
                bmp.compress(Bitmap.CompressFormat.PNG, 90, bo);
                return "data:image/png;base64," + android.util.Base64.encodeToString(bo.toByteArray(), android.util.Base64.NO_WRAP);
            } catch (Exception ex) { return ""; }
        }

        @JavascriptInterface
        public String listApps() {
            JSONArray arr = new JSONArray();
            try {
                final android.content.pm.PackageManager pm = getPackageManager();
                Intent main = new Intent(Intent.ACTION_MAIN, null);
                main.addCategory(Intent.CATEGORY_LAUNCHER);
                List<android.content.pm.ResolveInfo> list = pm.queryIntentActivities(main, 0);
                java.util.Collections.sort(list, new java.util.Comparator<android.content.pm.ResolveInfo>() {
                    public int compare(android.content.pm.ResolveInfo a, android.content.pm.ResolveInfo b) {
                        return a.loadLabel(pm).toString().compareToIgnoreCase(b.loadLabel(pm).toString());
                    }
                });
                for (android.content.pm.ResolveInfo ri : list) {
                    try {
                        JSONObject o = new JSONObject();
                        o.put("pkg", ri.activityInfo.packageName);
                        o.put("name", ri.loadLabel(pm).toString());
                        o.put("icon", iconB64(ri.loadIcon(pm)));
                        o.put("self", getPackageName().equals(ri.activityInfo.packageName));
                        arr.put(o);
                    } catch (Exception ignored) { }
                }
            } catch (Exception ex) { }
            return arr.toString();
        }

        @JavascriptInterface
        public boolean launchApp(String pkg) {
            try {
                Intent i = getPackageManager().getLaunchIntentForPackage(pkg);
                if (i == null) return false;
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i);
                return true;
            } catch (Exception ex) { return false; }
        }

        /* ---------------- v0.6: asli file kholna / share ---------------- */
        @JavascriptInterface
        public String shareFile(String path) {
            try {
                File f = new File(path);
                if (!f.exists()) return "file nahi mili";
                Uri u = Uri.parse("content://com.zamastudio.zamadesktop.files" + f.getAbsolutePath());
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType(mimeOf(f.getName()));
                i.putExtra(Intent.EXTRA_STREAM, u);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                Intent chooser = Intent.createChooser(i, "Share");
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(chooser);
                return "ok";
            } catch (Exception ex) { return "error: " + ex.getMessage(); }
        }

        /* ---------------- v0.6: rename / copy / move ---------------- */
        @JavascriptInterface
        public String renamePath(String path, String newName) {
            try {
                File f = new File(path);
                File to = new File(f.getParentFile(), newName);
                if (to.exists()) return "ye naam pehle se hai";
                return f.renameTo(to) ? "ok" : "rename fail (permission?)";
            } catch (Exception ex) { return "error: " + ex.getMessage(); }
        }

        private boolean copyRec(File src, File dst) {
            try {
                if (src.isDirectory()) {
                    if (!dst.exists() && !dst.mkdirs()) return false;
                    File[] kids = src.listFiles();
                    if (kids != null) for (File k : kids) if (!copyRec(k, new File(dst, k.getName()))) return false;
                    return true;
                }
                FileInputStream in = new FileInputStream(src);
                FileOutputStream out = new FileOutputStream(dst);
                byte[] buf = new byte[65536];
                int n;
                while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                in.close(); out.close();
                return true;
            } catch (Exception ex) { return false; }
        }

        @JavascriptInterface
        public String copyPath(String src, String dstDir) {
            try {
                File s = new File(src);
                File d = new File(dstDir, s.getName());
                if (d.exists()) return "wahan pehle se hai";
                return copyRec(s, d) ? "ok" : "copy fail";
            } catch (Exception ex) { return "error: " + ex.getMessage(); }
        }

        @JavascriptInterface
        public String movePath(String src, String dstDir) {
            try {
                File s = new File(src);
                File d = new File(dstDir, s.getName());
                if (d.exists()) return "wahan pehle se hai";
                if (s.renameTo(d)) return "ok";
                if (!copyRec(s, d)) return "move fail";
                deleteRec(s);
                return "ok";
            } catch (Exception ex) { return "error: " + ex.getMessage(); }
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
                return "ok";
            } catch (android.content.ActivityNotFoundException anf) {
                return "is file ke liye phone me koi app nahi hai";
            } catch (Exception e) { return "error: " + e.getMessage(); }
        }

        private String mimeOf(String name) {
            try {
                int d = name.lastIndexOf('.');
                if (d > 0) {
                    String ext = name.substring(d + 1).toLowerCase();
                    String m = android.webkit.MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
                    if (m != null) return m;
                }
            } catch (Exception ignored) { }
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
