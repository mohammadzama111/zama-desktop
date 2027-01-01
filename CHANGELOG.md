# Changelog

## 0.9
- Fix: window ka content status bar ke neeche nahi jata (body min-height fix) - Clock, Files sab poore dikhte hain.
- Clock naya compact layout: ghadi, timer, stopwatch, alarm - 320px height me bhi poora, kuch nahi katta.
- Log window me ab Desktop log bhi: storage permission, /sdcard list, apps list, app launch, tour start/khatam, alarm intent - har line timestamp ke saath.

## 0.8
- Naye apps: Photos (DCIM/Pictures/Download se grid), Video Player (in-app + phone player), Music Player (mp3/m4a), Camera (phone camera se photo, /sdcard/DCIM/ZamaDesktop me), Clock (ghadi + timer + stopwatch + alarm), Weather (open-meteo, net ho to; net na ho to saaf message).
- Guide ka bada view theek: asli 2-line samjhauti, animation bada (62% width), aur Files tutorial me asli harkat - file ek folder se doosre me jati hai, naam badalta hai, delete me gayab hoti hai.
- Har naye app me "?" button se guide khulta hai.

## 0.7
- Guide window (Start menu, desktop icon aur har window ke "?" button se): 8 chhote animated tutorials - drag, snap, right-click, keyboard, app kholna/band, Files ops, Linux install, Log nikalna. Koi video file nahi, sab SVG+CSS animation (APK chhoti rehti hai).
- Pehli baar app kholne par 5-step tour: highlight + ek line Roman Hindi me + Skip button. Sirf ek baar dikhta hai.
- Settings me "Tour dobara dekho" button.

## 0.6
- Landscape: app sirf landscape me khulta hai aur phone ghumane par follow karta hai.
- Keyboard toolbar ab default chhupa hai - taskbar ke keyboard button se khulta hai, bahar tap karne par band.
- PC jaisa window dhaancha: menu bar (File/Edit/View/Help - asli items), toolbar (kaam karne wale buttons), status bar (file count, size, cursor line/col).
- Keyboard shortcuts: Ctrl+S save, Ctrl+F find, Ctrl+A select all, Ctrl+C/X/V, F2 rename, Del delete, Ctrl+W band.
- Har window me right-click / long-press menu.
- Files me asli phone storage: /sdcard, Download, DCIM, Pictures, WhatsApp, Music, Documents, Movies; permission ka saaf message + "Permission do" button.
- Files > Apps: phone ke installed apps (icon + naam), tap karke khulte hain.
- Asli file ops: rename, delete (confirm), copy, cut, paste, share sheet, file ko uske asli app me kholna.
- Settings me light/dark theme + 4 wallpaper, taskbar icons, window open animation.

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
