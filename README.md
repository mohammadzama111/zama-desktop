# Zama Desktop

Phone ke andar PC jaisa desktop - ek hi APK, internet ke bina bhi chalta hai.

- Desktop: icons, taskbar (Start + chalu apps + ghadi), start menu with search, windows (drag, resize, snap left/right, minimize/maximize/close), long-press menu.
- Apps: File manager (asli files), Terminal (Android ka asli `sh`), Text editor, Notes, Browser (system Chromium/WebView), Calculator, PDF (system viewer), Media player, Archive (asli zip/unzip), Screenshot.
- Hinglish command bar: "files dikhao", "terminal kholo", "note likho ...", ya koi bhi shell command.
- Keyboard toolbar: Esc, Tab, Ctrl, Alt, arrows.

## Build

```bash
export JAVA_HOME=/path/to/jdk17
export ANDROID_HOME=/path/to/android-sdk   # build-tools;34.0.0 + platforms;android-34
./build.sh zama-desktop.apk
```

Gradle nahi chahiye: aapt2 + javac + d8 + zipalign + apksigner. GitHub Actions workflow bhi hai.

## Sach (jhooth nahi)

- Ye Windows nahi hai. Ye Android ka apna Linux shell + native desktop UI hai.
- Linux layer (Debian proot) aur Wine (chhote Windows .exe) abhi nahi hai - Settings me "experiment" likha hai.
