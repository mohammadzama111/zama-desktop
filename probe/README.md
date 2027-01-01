# Linux Probe (Zama) - v1.1

Chhota APK (4.7 MB) jo phone par teen sawaalon ka jawab deta hai, bina internet:

1. Kya is phone par `proot` chalta hai? (`proot --version` + `proot -r / /system/bin/sh` ptrace test)
2. Kya bundled armhf (32-bit) Alpine rootfs extract hota hai? (87 files, 96 dirs, 334 symlinks)
3. Kya proot ke andar `ls /` chalta hai? (chaar flag variants, ek ek karke)

Sab kuch offline: proot binary aur rootfs APK ke andar bundled hain (`assets/alpine-armv7.tar.gz`,
`lib/armeabi-v7a/libproot.so`, `lib/arm64-v8a/libproot.so`). Koi download nahi, koi server nahi.

Screen par: PASS/FAIL bada text + poora timestamped log. Buttons: Dobara chalao, Copy log, Log save
(`/sdcard/ZamaProbe/probe.txt`).

Build: `JAVA_HOME=... ANDROID_HOME=... ./build.sh` (aapt2 + javac + d8 + zipalign + apksigner, bina gradle).
