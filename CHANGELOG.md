# Changelog

## 0.5
- proot probe: 5 flag-combos ek ek karke test hote hain (-0, --link2symlink, bina /sys, bina -0). Jo pehla chale wahi use hota hai.
- Log me line: "proot test #N: exit=... | out: ... | ms | command".
- proot block ho to Linux window saaf bolta hai "Is phone par Linux layer nahi chal sakti (phone ne proot block kiya). Baaki desktop chalta rahega." - koi crash nahi.
- Linux window me "Madad" button - log window khol deta hai.

## 0.4
- Files window: Phone / Linux toggle - rootfs ke andar jhaank sakte ho, text file read-only khulti hai.
- Linux: extract ke baad bin/sh fallback (symlink na bane to busybox se), resolv.conf likha (apk add ke liye).
- Settings me "Naya is version me".

## 0.3
- Log window: Copy / File me save / Refresh. Timestamped log: download HTTP code, bytes, ms, extract, proot command line, exit code, error stack.

## 0.2
- Linux window: Alpine rootfs (3.9 MB) download + extract + proot shell, Reset, saaf errors.

## 0.1
- Windows-jaisa desktop: taskbar, start menu + search, windows (drag/resize/snap), 10 apps, Game tools (12 engines), Hinglish command bar, keyboard toolbar.
