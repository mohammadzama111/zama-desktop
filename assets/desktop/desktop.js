/* Zama Desktop - phone ke andar PC jaisa desktop (native shell ke upar) */
(function () {
  'use strict';
  var B = window.ZamaBridge || null;      // Android bridge (app me)
  var MOCK = !B;                            // browser me test ke liye

  /* ---------------- mock bridge (sirf test) ---------------- */
  var vfs = {
    '/sdcard': ['DCIM', 'Download', 'Pictures', 'notes.txt', 'readme.md'],
    '/sdcard/Download': ['sample.txt'],
    '/sdcard/DCIM': ['IMG_001.jpg'],
    '/sdcard/Pictures': []
  };
  var mockFiles = {
    '/sdcard/notes.txt': 'Zama Desktop test note.\nYahan apne notes likho.',
    '/sdcard/readme.md': '# Zama Desktop\n\nPhone ke andar PC.\n',
    '/sdcard/Download/sample.txt': 'sample file\n'
  };
  function mockList(p) {
    var names = vfs[p] || [];
    return names.map(function (n) {
      var full = (p === '/' ? '' : p) + '/' + n;
      var isDir = !!vfs[full];
      return { name: n, dir: isDir, size: isDir ? 0 : (mockFiles[full] || '').length, mtime: Date.now() };
    });
  }
  function mockShell(cmd) {
    var parts = cmd.trim().split(/\s+/), c = parts[0];
    if (c === 'ls') return Object.keys(vfs).join('\n') + '\n' + (vfs['/sdcard'] || []).join('  ');
    if (c === 'pwd') return '/sdcard';
    if (c === 'echo') return parts.slice(1).join(' ') + '\n';
    if (c === 'date') return new Date().toString() + '\n';
    if (c === 'whoami') return 'u0_a123\n';
    if (c === 'uname') return 'Linux localhost 5.10 aarch64 Toybox\n';
    if (c === 'cat') return (mockFiles[parts[1]] || 'cat: ' + parts[1] + ': No such file\n');
    if (c === 'help') return 'Mock shell (browser test). Phone par asli Android shell chalega.\n';
    return 'mock shell: ' + c + ': command not found (browser test mode)\n';
  }

  /* ---------------- bridge wrappers ---------------- */
  var FS = {
    home: function () { return B ? B.homeDir() : '/sdcard'; },
    list: function (p) {
      try { return B ? JSON.parse(B.listDir(p) || '[]') : mockList(p); } catch (e) { return []; }
    },
    read: function (p) { return B ? B.readFile(p) : (mockFiles[p] || ''); },
    write: function (p, t) { if (B) return B.writeFile(p, t); mockFiles[p] = t; return true; },
    mkdir: function (p) { if (B) return B.mkdir(p); vfs[p] = []; return true; },
    remove: function (p) { if (B) return B.remove(p); delete vfs[p]; delete mockFiles[p]; return true; },
    shell: function (cmd) { return B ? B.runShell(cmd) : mockShell(cmd); },
    install: function (id) {
      if (B && B.installApp) { try { return B.installApp(id) === true || B.installApp(id) === 'true'; } catch (e) { return false; } }
      return true; // browser test
    },
    info: function () { try { return B ? JSON.parse(B.sysInfo()) : { model: 'Browser test', android: '-', ram: '-', abi: '-' }; } catch (e) { return {}; } }
  };


  /* ---------------- icons (inline SVG - emoji font par depend nahi) ---------------- */
  var ICO = {
    files: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
    terminal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2.5" y="4" width="19" height="16" rx="2.5"/><path d="M6.5 9.5 9 12l-2.5 2.5M12 15h5"/></svg>',
    store: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 8h16l-1.2 12H5.2z"/><path d="M8.5 8V6a3.5 3.5 0 0 1 7 0v2"/></svg>',
    notes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M5 3.5h9l5 5V21H5z"/><path d="M14 3.5V9h5M8 13h8M8 17h5"/></svg>',
    editor: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M15 4l5 5-9.5 9.5L4 20l1.5-6.5z"/><path d="M13 6l5 5"/></svg>',
    browser: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.4 2.5 14.6 0 17M12 3.5c-2.5 2.4-2.5 14.6 0 17"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 4.6a2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 11a2 2 0 1 1 0 4z"/></svg>',
    linux: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M9 9a3 3 0 0 1 6 0v3c0 2 2 3 2 5a4 4 0 0 1-8 0c0-2 2-3 2-5z"/><path d="M10 9h4M8 20h8"/></svg>',
    video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2.5" y="5" width="14" height="14" rx="2.5"/><path d="M16.5 10.5 21 8v8l-4.5-2.5z"/></svg>',
    music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></svg>',
    photo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="4.5" width="18" height="15" rx="2.5"/><circle cx="8.5" cy="10" r="1.6"/><path d="M4 17l5-5 4 4 3-2 4 3"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 8h3l1.5-2h7L17 8h3a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 8z"/><circle cx="12" cy="13.5" r="3.4"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    weather: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="9" cy="9" r="3.2"/><path d="M9 2.5v1.6M9 14v1.6M2.5 9h1.6M14 9h1.6M4.6 4.6l1.1 1.1M12.3 12.3l1.1 1.1M4.6 13.4l1.1-1.1M12.3 5.7l1.1-1.1"/><path d="M8 20h9.5a2.5 2.5 0 0 0 0-5 3.5 3.5 0 0 0-6.7-1"/></svg>',
    guide: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 5.5h7a2 2 0 0 1 2 2V20a2 2 0 0 0-2-2H4z"/><path d="M20 5.5h-7a2 2 0 0 0-2 2V20a2 2 0 0 1 2-2h7z"/></svg>',
    help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="8.5"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/></svg>',
    folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
    file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M6 3.5h8l4 4V21H6z"/><path d="M14 3.5V8h4"/></svg>',
    calc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8 7h8M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01M8.5 15h.01M12 15h.01M15.5 15h.01M8.5 18.5h.01M12 18.5h.01M15.5 18.5h.01"/></svg>',
    pdf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M6 3.5h8l4 4V21H6z"/><path d="M14 3.5V8h4"/><path d="M9 16v-3h1.5a1.5 1.5 0 0 1 0 3H9"/></svg>',
    media: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2.5" y="4.5" width="19" height="15" rx="3"/><path d="M10 9.5l5 2.5-5 2.5z" fill="currentColor"/></svg>',
    archive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3.5" y="4" width="17" height="5" rx="1.5"/><path d="M5 9v10.5h14V9M10 13h4"/></svg>',
    snap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="6" width="18" height="13" rx="2.5"/><circle cx="12" cy="12.5" r="3.2"/><path d="M8.5 6l1.5-2h4l1.5 2"/></svg>',
    install: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 4v10"/><path d="M7.5 10 12 14.5 16.5 10"/><path d="M5 20h14"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12.5l4.5 4.5L19 7"/></svg>'
  };
  function ico(n) { return ICO[n] || ICO.file; }

  /* ---------------- helpers ---------------- */
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(msg) {
    var t = document.querySelector('.toast');
    if (!t) { t = el('div', 'toast'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on');
    clearTimeout(t._t); t._t = setTimeout(function () { t.classList.remove('on'); }, 2200);
  }
  function join(a, b) {
    if (!b) return a;
    if (b.charAt(0) === '/') return b;
    if (b === '..') { var p = a.split('/'); p.pop(); return p.join('/') || '/'; }
    return (a === '/' ? '' : a) + '/' + b;
  }
  function fmtSize(n) { return n > 1024 * 1024 ? (n / 1048576).toFixed(1) + ' MB' : n > 1024 ? Math.round(n / 1024) + ' KB' : n + ' B'; }

  /* ---------------- window manager ---------------- */
  var layer = document.getElementById('winlayer');
  var tasksBar = document.getElementById('tasks');
  var wins = [], z = 10, focused = null;

  var dropEl = null;
  function closeDrop() { if (dropEl) { dropEl.remove(); dropEl = null; } }
  function dropMenu(x, y, items) {
    closeDrop();
    var d = el('div', 'menudrop');
    (items || []).forEach(function (it) {
      if (!it || it.sep) { d.appendChild(el('div', 'sep')); return; }
      var row = el('div', 'mi' + (it.off ? ' off' : ''));
      row.innerHTML = '<span>' + esc(it.l) + '</span>' + (it.k ? '<span class="k">' + esc(it.k) + '</span>' : '');
      row.onclick = function (e) { e.stopPropagation(); closeDrop(); if (it.fn) it.fn(); };
      d.appendChild(row);
    });
    document.body.appendChild(d);
    var r = d.getBoundingClientRect();
    d.style.left = Math.max(6, Math.min(x, window.innerWidth - r.width - 6)) + 'px';
    d.style.top = Math.max(6, Math.min(y, window.innerHeight - r.height - 6)) + 'px';
    dropEl = d;
  }
  document.addEventListener('pointerdown', function (e) {
    if (dropEl && !(e.target.closest && e.target.closest('.menudrop'))) {
      closeDrop();
      document.querySelectorAll('.menubar .mb').forEach(function (x) { x.classList.remove('on'); });
    }
  });

  /* keyboard shortcuts - focused window ke app ko bhejo */
  document.addEventListener('keydown', function (e) {
    if (!focused || !focused.app) return;
    var app = focused.app;
    var tag = (e.target && e.target.tagName ? e.target.tagName : '').toLowerCase();
    var typing = tag === 'input' || tag === 'textarea';
    var k = (e.key || '').toLowerCase();
    if (app.onKey && app.onKey(e, { k: k, ctrl: e.ctrlKey || e.metaKey, shift: e.shiftKey, typing: typing }) === true) { e.preventDefault(); return; }
    var map = { s: 'onSave', f: 'onFind', a: 'onSelectAll', c: 'onCopy', x: 'onCut', v: 'onPaste', n: 'onNew' };
    if ((e.ctrlKey || e.metaKey) && map[k] && app[map[k]]) { e.preventDefault(); app[map[k]](); return; }
    if (!typing && k === 'f2' && app.onRename) { e.preventDefault(); app.onRename(); return; }
    if (!typing && (k === 'delete' || k === 'del') && app.onDelete) { e.preventDefault(); app.onDelete(); }
  });

  /* har window ko PC jaisa dhaancha: menu bar + status bar (agar app ne khud na diya ho) */
  function decorateWindow(rec, name) {
    var w = rec.el, body = rec.body;
    var fs = 13;
    function font(d) { fs = Math.max(10, Math.min(20, fs + d)); body.style.fontSize = fs + 'px'; }
    function copySel() {
      var a = document.activeElement;
      if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA')) { try { document.execCommand('copy'); toast('Copy ho gaya'); } catch (e) { toast('Copy nahi hua'); } return; }
      try {
        var r = document.createRange(); r.selectNodeContents(body);
        var sl = window.getSelection(); sl.removeAllRanges(); sl.addRange(r);
        var ok = document.execCommand('copy'); sl.removeAllRanges();
        toast(ok ? 'Window ka text copy ho gaya' : 'Copy nahi hua');
      } catch (e) { toast('Copy nahi hua'); }
    }
    function pasteIn() {
      var a = document.activeElement;
      if (!a || (a.tagName !== 'INPUT' && a.tagName !== 'TEXTAREA')) { toast('Pehle text box me tap karo'); return; }
      try {
        if (navigator.clipboard && navigator.clipboard.readText) {
          navigator.clipboard.readText().then(function (t) { a.value += t; }).catch(function () { toast('Clipboard nahi padha'); });
        } else toast('Paste nahi chala');
      } catch (e) { toast('Paste nahi chala'); }
    }
    if (!rec.menubar) {
      var mb = el('div', 'menubar');
      [['File', [
        { l: 'Naya window', fn: function () { openApp(name); } },
        { l: 'Screenshot (desktop)', fn: function () { openApp('snap'); } },
        { sep: true },
        { l: 'Band karo', k: 'Ctrl+W', fn: function () { closeWin(rec); } }
      ]],
      ['Edit', [
        { l: 'Copy', k: 'Ctrl+C', fn: copySel },
        { l: 'Paste', k: 'Ctrl+V', fn: pasteIn },
        { l: 'Select all', k: 'Ctrl+A', fn: function () { var a = document.activeElement; if (a && a.select) a.select(); else copySel(); } }
      ]],
      ['View', [
        { l: 'Font bada', fn: function () { font(1); } },
        { l: 'Font chhota', fn: function () { font(-1); } },
        { l: 'Poori screen', fn: function () { snapWindow(rec, 'max'); } },
        { l: 'Chhota karo', fn: function () { rec.min = true; rec.el.classList.add('min'); if (rec.tab) rec.tab.classList.remove('on'); } }
      ]],
      ['Help', [
        { l: 'Shortcuts', fn: function () { toast('Ctrl+S save · Ctrl+C copy · Ctrl+V paste · F2 rename · Del delete · Ctrl+W band'); } },
        { l: 'Madad', fn: function () { openApp('help'); } }
      ]]].forEach(function (m) {
        var b = el('div', 'mb', m[0]);
        b.onclick = function (e) {
          e.stopPropagation();
          mb.querySelectorAll('.mb').forEach(function (x) { x.classList.remove('on'); });
          b.classList.add('on');
          var r = b.getBoundingClientRect();
          dropMenu(r.left, r.bottom + 2, m[1]);
        };
        mb.appendChild(b);
      });
      w.insertBefore(mb, body);
      rec.menubar = mb;
    }
    if (!rec.statusbar) {
      var sb = el('div', 'statusbar');
      sb.innerHTML = '<span>' + esc(rec.title) + '</span><span class="sb2">Zama Desktop 0.6</span>';
      w.insertBefore(sb, w.querySelector('.resize'));
      rec.statusbar = sb;
      rec.setStatus = function (t) { sb.innerHTML = '<span>' + esc(t) + '</span><span class="sb2">0.6</span>'; };
    }
    if (!rec.app) rec.app = {};
    if (!rec.app.onKey) rec.app.onKey = function (e, m) { if (m.ctrl && m.k === 'w') { closeWin(rec); return true; } return false; };
    if (!rec.app.onCopy) rec.app.onCopy = copySel;
    if (!rec.app.onPaste) rec.app.onPaste = pasteIn;
    if (!rec.app.onSelectAll) rec.app.onSelectAll = function () { var a = document.activeElement; if (a && a.select) a.select(); else copySel(); };
  }

  function makeWindow(opts) {
    var w = el('div', 'win');
    var narrow = layer.clientWidth < 560;
    var width = Math.min(opts.w || 340, layer.clientWidth - (narrow ? 12 : 16));
    var height = Math.min(opts.h || 400, Math.round(layer.clientHeight * (narrow ? 0.82 : 0.86)), layer.clientHeight - 12);
    if (narrow) width = layer.clientWidth - 12;
    var step = (wins.length % 5) * 22;
    var left = Math.max(6, Math.min(layer.clientWidth - width - 6, 10 + step));
    var top = Math.max(6, Math.min(layer.clientHeight - height - 6, 12 + step));
    w.style.cssText = 'left:' + left + 'px;top:' + top + 'px;width:' + width + 'px;height:' + height + 'px;z-index:' + (++z);
    var bar = el('div', 'title');
    bar.innerHTML = '<span class="wicon">' + ico(opts.appKey || 'file') + '</span><span class="nm">' + esc(opts.title) + '</span>' +
      '<span class="wbtns"><button class="btn help" aria-label="guide" title="Is window ka guide">?</button>' +
      '<button class="btn min" aria-label="minimize">–</button>' +
      '<button class="btn max" aria-label="maximize">▢</button>' +
      '<button class="btn close" aria-label="close">✕</button></span>';
    var menubar = null, wintoolbar = null, statusbar = null;
    if (opts.menu && opts.menu.length) {
      menubar = el('div', 'menubar');
      opts.menu.forEach(function (m) {
        var b = el('div', 'mb', m.label);
        b.onclick = function (e) {
          e.stopPropagation();
          menubar.querySelectorAll('.mb').forEach(function (x) { x.classList.remove('on'); });
          b.classList.add('on');
          var r = b.getBoundingClientRect();
          dropMenu(r.left, r.bottom + 2, m.items);
        };
        menubar.appendChild(b);
      });
    }
    if (opts.toolbar && opts.toolbar.length) {
      wintoolbar = el('div', 'wintoolbar');
      opts.toolbar.forEach(function (t) {
        if (t.sep) { wintoolbar.appendChild(el('div', 'tsep')); return; }
        if (t.search) {
          var si = el('input', 'tsearch');
          si.type = 'search'; si.placeholder = t.search; si.id = t.id || '';
          if (t.oninput) si.oninput = function () { t.oninput(si.value); };
          wintoolbar.appendChild(si);
          return;
        }
        var bt = el('button', 'tbtn');
        bt.innerHTML = (t.icon ? '<span style="display:inline-flex;width:14px;height:14px">' + ico(t.icon) + '</span>' : '') +
          (t.label ? '<span>' + esc(t.label) + '</span>' : '');
        bt.title = t.title || t.label || '';
        bt.onclick = t.fn;
        wintoolbar.appendChild(bt);
      });
    }
    if (opts.status) { statusbar = el('div', 'statusbar'); statusbar.textContent = typeof opts.status === 'function' ? opts.status() : opts.status; }
    var body = el('div', 'body');
    var rz = el('div', 'resize');
    rz.innerHTML = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="rgba(255,255,255,.5)"><path d="M13 5 5 13M13 9l-4 4"/></svg>';
    w.appendChild(bar);
    if (menubar) w.appendChild(menubar);
    if (wintoolbar) w.appendChild(wintoolbar);
    w.appendChild(body);
    if (statusbar) w.appendChild(statusbar);
    w.appendChild(rz);
    layer.appendChild(w);

    var rec = { el: w, title: opts.title, body: body, app: opts.app, min: false,
      menubar: menubar, toolbar: wintoolbar, statusbar: statusbar,
      setStatus: function (t) { if (statusbar) statusbar.textContent = t; }, helpBtn: helpBtn };
    wins.push(rec);

    var tb = el('button');
    tb.innerHTML = '<span class="tbico">' + ico(opts.appKey || 'files') + '</span><span>' + esc(opts.title) + '</span>';
    tb.onclick = function () {
      if (rec.min) { rec.min = false; w.classList.remove('min'); }
      focus(rec);
    };
    tasksBar.appendChild(tb);
    rec.tab = tb;

    var helpBtn = bar.querySelector('.help');
    if (helpBtn) helpBtn.onclick = function (e) { e.stopPropagation(); openApp('guide', GUIDE_MAP[opts.appKey] || 'drag'); };
    bar.querySelector('.close').onclick = function (e) { e.stopPropagation(); closeWin(rec); };
    bar.querySelector('.min').onclick = function (e) { e.stopPropagation(); rec.min = true; w.classList.add('min'); tb.classList.remove('on'); };
    bar.querySelector('.max').onclick = function (e) {
      e.stopPropagation();
      if (rec.maxed) { w.style.left = rec.prev.left; w.style.top = rec.prev.top; w.style.width = rec.prev.width; w.style.height = rec.prev.height; rec.maxed = false; }
      else { rec.prev = { left: w.style.left, top: w.style.top, width: w.style.width, height: w.style.height };
        w.style.left = '0px'; w.style.top = '0px'; w.style.width = layer.clientWidth + 'px'; w.style.height = layer.clientHeight + 'px'; rec.maxed = true; }
    };
    w.addEventListener('pointerdown', function () { focus(rec); }, true);

    // drag by title (document-level so pointer capture bugs se bache)
    var drag = null;
    function onMove(e) {
      if (!drag) return;
      var nl = Math.max(-40, Math.min(layer.clientWidth - 60, drag.l + (e.clientX - drag.x)));
      var nt = Math.max(0, Math.min(layer.clientHeight - 44, drag.t + (e.clientY - drag.y)));
      w.style.left = nl + 'px'; w.style.top = nt + 'px';
      e.preventDefault();
    }
    function onUp(e) {
      if (drag && e) {
        var x = e.clientX, wdt = layer.clientWidth;
        if (x < 24) snapWindow(rec, 'left');
        else if (x > wdt - 24) snapWindow(rec, 'right');
        else if (e.clientY < 6) snapWindow(rec, 'max');
      }
      drag = null;
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
    }
    var lpTimer = null;
    bar.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      var sx = e.clientX, sy = e.clientY;
      lpTimer = setTimeout(function () {
        lpTimer = null;
        ctxMenu(sx, sy, [
          ['Left aadha', function () { snapWindow(rec, 'left'); }],
          ['Right aadha', function () { snapWindow(rec, 'right'); }],
          ['Poori screen', function () { snapWindow(rec, 'max'); }],
          ['Chhota karo', function () { rec.min = true; w.classList.add('min'); tb.classList.remove('on'); }],
          ['Band karo', function () { closeWin(rec); }]
        ]);
      }, 550);
      drag = { x: e.clientX, y: e.clientY, l: w.offsetLeft, t: w.offsetTop };
      document.addEventListener('pointermove', function () { clearTimeout(lpTimer); }, { once: true });
      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
    });

    // resize
    var rs = null;
    rz.addEventListener('pointerdown', function (e) { e.stopPropagation(); rs = { x: e.clientX, y: e.clientY, w: w.offsetWidth, h: w.offsetHeight }; rz.setPointerCapture(e.pointerId); });
    rz.addEventListener('pointermove', function (e) {
      if (!rs) return;
      w.style.width = Math.max(220, Math.min(layer.clientWidth - w.offsetLeft - 4, rs.w + (e.clientX - rs.x))) + 'px';
      w.style.height = Math.max(140, Math.min(layer.clientHeight - w.offsetTop - 4, rs.h + (e.clientY - rs.y))) + 'px';
    });
    rz.addEventListener('pointerup', function () { rs = null; });

    focus(rec);
    if (opts.max) snapWindow(rec, 'max');
    return rec;
  }
  function snapWindow(rec, where) {
    var w = rec.el, W = layer.clientWidth, H = layer.clientHeight;
    if (!rec.prev) rec.prev = { left: w.style.left, top: w.style.top, width: w.style.width, height: w.style.height };
    if (where === 'left') { w.style.left = '0px'; w.style.top = '0px'; w.style.width = Math.round(W / 2) + 'px'; w.style.height = H + 'px'; }
    else if (where === 'right') { w.style.left = Math.round(W / 2) + 'px'; w.style.top = '0px'; w.style.width = Math.round(W / 2) + 'px'; w.style.height = H + 'px'; }
    else { w.style.left = '0px'; w.style.top = '0px'; w.style.width = W + 'px'; w.style.height = H + 'px'; }
    rec.maxed = where === 'max';
  }
  function focus(rec) {
    if (focused === rec) return;
    focused = rec;
    rec.el.style.zIndex = ++z;
    wins.forEach(function (r) { r.tab.classList.toggle('on', r === rec && !r.min); });
    if (rec.app && rec.app.onFocus) rec.app.onFocus();
  }
  function closeWin(rec) {
    if (typeof showKb === 'function') showKb(false);
    if (rec.app && rec.app.onClose) rec.app.onClose();
    rec.el.remove(); rec.tab.remove();
    wins = wins.filter(function (r) { return r !== rec; });
    if (focused === rec) focused = null;
  }
  function openApp(name, arg) {
    // agar pehle se khuli hai to focus karo (ek hi instance)
    for (var i = 0; i < wins.length; i++) {
      if (wins[i].appName === name) {
        wins[i].min = false; wins[i].el.classList.remove('min'); focus(wins[i]);
        if (wins[i].app && wins[i].app.arg) wins[i].app.arg(arg);
        return wins[i];
      }
    }
    var rec = APPS[name].open(arg);
    rec.appName = name;
    var hb = rec.el.querySelector('.title .help');
    if (hb) { rec.helpBtn = hb; hb.onclick = function (e) { e.stopPropagation(); openApp('guide', GUIDE_MAP[name] || 'drag'); }; }
    decorateWindow(rec, name);
    var wi = rec.el.querySelector('.wicon'); if (wi) wi.innerHTML = ico(ICO[name] ? name : 'file');
    return rec;
  }

  /* ---------------- apps ---------------- */
  var APPS = {};

  /* ---------------- app log (phone par kya fail hua, Log window me dikhe) ---------------- */
  function fullLog() {
    var a = '';
    try { if (B && B.appLogText) a = String(B.appLogText() || ''); } catch (e) { }
    var b = '';
    try { if (B && B.linuxLog) b = String(B.linuxLog() || ''); } catch (e) { }
    if (!a && !b) return 'Browser test: phone par asli log milega.';
    return '=== Desktop log ===\n' + (a || '(khaali)') + '\n=== Linux log ===\n' + (b || '(khaali)');
  }
  function logLine(txt) {
    try { if (B && B.appLog) B.appLog(String(txt)); } catch (e) { }
  }

  /* ---------------- Files: Phone storage + Apps + Linux ---------------- */
  var CLIP = null; // {mode:'copy'|'cut', path, name}

  function sharedInfoObj() {
    if (B && B.sharedInfo) { try { return JSON.parse(B.sharedInfo() || '{}') || {}; } catch (e) { return { granted: false }; } }
    return { granted: true, root: '/sdcard', sdk: 34, free: 3200000000, total: 32000000000, dirs: [
      { name: 'Download', path: '/sdcard/Download', exists: true },
      { name: 'DCIM', path: '/sdcard/DCIM', exists: true },
      { name: 'Pictures', path: '/sdcard/Pictures', exists: true },
      { name: 'WhatsApp', path: '/sdcard/WhatsApp', exists: false },
      { name: 'Music', path: '/sdcard/Music', exists: true },
      { name: 'Documents', path: '/sdcard/Documents', exists: false },
      { name: 'Movies', path: '/sdcard/Movies', exists: false },
      { name: 'Android', path: '/sdcard/Android', exists: true }
    ] };
  }
  function sharedList(p) {
    if (B && B.listShared) {
      try { return JSON.parse(B.listShared(p) || '{}') || { ok: false, error: 'bridge' }; } catch (e) { return { ok: false, error: 'bridge error' }; }
    }
    return { ok: true, path: p, entries: mockList(p) };
  }
  function appsList() {
    if (B && B.listApps) { try { return JSON.parse(B.listApps() || '[]') || []; } catch (e) { return []; } }
    return [{ pkg: 'com.android.chrome', name: 'Chrome', icon: '' }, { pkg: 'com.android.settings', name: 'Settings', icon: '' }];
  }
  function isTextFile(name) {
    return /\.(txt|md|json|js|css|html|xml|csv|log|ini|conf|sh|py|java|c|cpp|yml|yaml)$/i.test(name || '');
  }
  function gb(n) { return n > 1e9 ? (n / 1e9).toFixed(1) + ' GB' : n > 1e6 ? Math.round(n / 1e6) + ' MB' : Math.round((n || 0) / 1024) + ' KB'; }

  APPS.files = {
    title: 'Files',
    open: function (startPath) {
      var mode = 'phone';
      var path = startPath || '';
      var lpath = '/';
      var sel = null;
      var filter = '';
      var lastStatus = '';
      var root = el('div', 'files');
      var rec = makeWindow({
        title: 'Files', w: 430, h: 430,
        menu: [
          { label: 'File', items: [
            { l: 'Naya folder', k: 'Ctrl+N', fn: function () { newFolder(); } },
            { l: 'Nayi file', fn: function () { newFile(); } },
            { sep: true },
            { l: 'Kholo', k: 'Enter', fn: function () { openSel(); } },
            { l: 'Share', fn: function () { shareSel(); } },
            { sep: true },
            { l: 'Band karo', k: 'Ctrl+W', fn: function () { closeWin(rec); } }
          ] },
          { label: 'Edit', items: [
            { l: 'Copy', k: 'Ctrl+C', fn: function () { doCopy('copy'); } },
            { l: 'Cut', k: 'Ctrl+X', fn: function () { doCopy('cut'); } },
            { l: 'Paste', k: 'Ctrl+V', fn: function () { doPaste(); } },
            { sep: true },
            { l: 'Naam badlo', k: 'F2', fn: function () { renameSel(); } },
            { l: 'Delete', k: 'Del', fn: function () { deleteSel(); } }
          ] },
          { label: 'View', items: [
            { l: 'Phone storage', fn: function () { mode = 'phone'; render(); } },
            { l: 'Installed apps', fn: function () { mode = 'apps'; render(); } },
            { l: 'Linux files', fn: function () { mode = 'linux'; render(); } },
            { sep: true },
            { l: 'Refresh', k: 'F5', fn: function () { render(); } }
          ] },
          { label: 'Help', items: [
            { l: 'Madad', fn: function () { openApp('help'); } },
            { l: 'Ye build (0.6)', fn: function () { toast('Zama Desktop 0.6 - Files: Phone/Apps/Linux, asli file ops'); } }
          ] }
        ],
        toolbar: [
          { icon: 'folder', title: 'Upar wala folder', label: 'Up', fn: function () { goUp(); } },
          { icon: 'check', title: 'Refresh', label: 'Refresh', fn: function () { render(); } },
          { sep: true },
          { icon: 'folder', title: 'Naya folder', label: 'Folder', fn: function () { newFolder(); } },
          { icon: 'file', title: 'Nayi file', label: 'File', fn: function () { newFile(); } },
          { icon: 'install', title: 'Paste', label: 'Paste', fn: function () { doPaste(); } },
          { icon: 'archive', title: 'Delete', label: 'Delete', fn: function () { deleteSel(); } },
          { sep: true },
          { search: 'Search is folder me...', oninput: function (v) { filter = v.trim().toLowerCase(); render(); } }
        ],
        status: 'Ready'
      });
      rec.body.appendChild(root);

      function tabs() {
        function t(id, label) {
          var on = mode === id;
          return '<span data-m="' + id + '" style="padding:4px 9px;border-radius:999px;cursor:pointer;border:1px solid ' +
            (on ? 'rgba(79,124,255,.7);background:rgba(79,124,255,.22)' : 'rgba(255,255,255,.12)') + '">' + label + '</span>';
        }
        return t('phone', 'Phone') + t('apps', 'Apps') + t('linux', 'Linux');
      }
      function bindTabs() {
        root.querySelectorAll('[data-m]').forEach(function (n) {
          n.onclick = function () { mode = n.getAttribute('data-m'); render(); };
        });
      }
      function setStat(t) { lastStatus = t; rec.setStatus(t); }

      function goUp() {
        if (mode === 'linux') {
          var p2 = lpath.split('/'); p2.pop(); lpath = p2.join('/') || '/'; render(); return;
        }
        if (mode === 'phone') {
          var si = sharedInfoObj();
          if (!path || path === si.root) { toast('Ye sabse upar ka folder hai'); return; }
          var parts = path.split('/'); parts.pop();
          path = parts.join('/') || si.root; sel = null; render();
        }
      }

      function rowFor(it, full) {
        var row = el('div', 'frow');
        row.setAttribute('data-name', it.name);
        if (sel === it.name) row.style.background = 'rgba(79,124,255,.28)';
        var ic = it.iconImg ? '<img src="' + it.iconImg + '" style="width:22px;height:22px;border-radius:5px">' : ico(it.dir ? 'folder' : (it.app ? 'install' : 'file'));
        row.innerHTML = '<div class="ic">' + ic + '</div>' +
          '<div class="nm">' + esc(it.name) + '</div>' +
          '<div class="mt">' + (it.dir || it.app ? '' : fmtSize(it.size || 0)) + '</div>';
        row.onclick = function () {
          if (mode === 'apps') { launchPkg(it); return; }
          if (it.dir) { if (mode === 'linux') { lpath = full; } else { path = full; } sel = null; render(); return; }
          openEntry(it, full);
        };
        row.oncontextmenu = function (e) { e.preventDefault(); sel = it.name; itemMenu(e.clientX, e.clientY, it, full); };
        var lp = null;
        row.addEventListener('pointerdown', function (e) { lp = setTimeout(function () { sel = it.name; itemMenu(e.clientX, e.clientY, it, full); }, 520); });
        row.addEventListener('pointerup', function () { clearTimeout(lp); });
        row.addEventListener('pointermove', function () { clearTimeout(lp); });
        return row;
      }

      function itemMenu(x, y, it, full) {
        var items = [];
        if (mode === 'apps') {
          items = [{ l: 'Kholo', fn: function () { launchPkg(it); } },
                   { l: 'Package naam', fn: function () { toast(it.pkg); } }];
        } else {
          items = [
            { l: 'Kholo', fn: function () { it.dir ? (mode === 'linux' ? lpath = full : path = full, render()) : openEntry(it, full); } },
            { l: 'Share', fn: function () { sharePath(full); } },
            { sep: true },
            { l: 'Copy', k: 'Ctrl+C', fn: function () { CLIP = { mode: 'copy', path: full, name: it.name }; toast('Copy: ' + it.name); } },
            { l: 'Cut', k: 'Ctrl+X', fn: function () { CLIP = { mode: 'cut', path: full, name: it.name }; toast('Cut: ' + it.name); } },
            { l: 'Paste yahan', off: !CLIP, fn: function () { doPaste(); } },
            { sep: true },
            { l: 'Naam badlo', k: 'F2', fn: function () { renamePath(full, it.name); } },
            { l: 'Delete', k: 'Del', fn: function () { deletePath(full, it.name); } },
            { l: 'Details', fn: function () { toast(it.name + ' · ' + (it.dir ? 'folder' : fmtSize(it.size || 0)) + ' · ' + (it.mime || '')); } }
          ];
        }
        dropMenu(x, y, items);
      }

      function openEntry(it, full) {
        if (isTextFile(it.name)) { openApp('editor', full); return; }
        if (B && B.openFile) {
          var r = String(B.openFile(full) || '');
          if (r !== 'ok') toast(r);
        } else { toast('Browser test: ' + it.name); }
      }
      function sharePath(full) {
        if (B && B.shareFile) { var r = String(B.shareFile(full) || ''); if (r !== 'ok') toast(r); }
        else toast('Share sirf app me chalta hai');
      }
      function launchPkg(it) {
        if (B && B.launchApp) {
          var ok = B.launchApp(it.pkg);
          logLine('launchApp(' + it.pkg + '): ' + (ok ? 'ok' : 'fail'));
          if (!ok) toast('Ye app khul nahi paya');
        }
        else toast('Browser test: ' + it.name);
      }

      function curDir() { return mode === 'linux' ? lpath : path; }

      function newFolder() {
        var n = prompt('Folder ka naam', 'Naya folder'); if (!n) return;
        var full = join(curDir(), n);
        var ok = (mode === 'linux') ? false : (B && B.mkdir ? B.mkdir(full) : (vfs[full] = [], true));
        toast(ok ? 'Folder ban gaya: ' + n : 'Folder nahi bana (permission?)');
        render();
      }
      function newFile() {
        var n = prompt('File ka naam', 'naya.txt'); if (!n) return;
        var full = join(curDir(), n);
        var ok = FS.write(full, '');
        toast(ok ? 'File ban gayi: ' + n : 'File nahi bani');
        render();
      }
      function doCopy(m) {
        if (!sel) { toast('Pehle file chuno (lamba dabao)'); return; }
        CLIP = { mode: m, path: join(curDir(), sel), name: sel };
        toast((m === 'cut' ? 'Cut' : 'Copy') + ': ' + sel);
      }
      function doPaste() {
        if (!CLIP) { toast('Clipboard khaali hai'); return; }
        var dst = curDir();
        if (mode === 'linux') { toast('Linux files me paste abhi nahi'); return; }
        var r;
        if (B && B.copyPath) r = String(CLIP.mode === 'cut' ? B.movePath(CLIP.path, dst) : B.copyPath(CLIP.path, dst));
        else r = 'ok';
        toast(r === 'ok' ? 'Ho gaya: ' + CLIP.name : r);
        if (r === 'ok' && CLIP.mode === 'cut') CLIP = null;
        render();
      }
      function renameSel() { if (sel) renamePath(join(curDir(), sel), sel); else toast('Pehle file chuno'); }
      function renamePath(full, name) {
        var n = prompt('Naya naam', name); if (!n || n === name) return;
        var r = (B && B.renamePath) ? String(B.renamePath(full, n)) : 'ok';
        toast(r === 'ok' ? 'Naam badal gaya' : r);
        render();
      }
      function deleteSel() { if (sel) deletePath(join(curDir(), sel), sel); else toast('Pehle file chuno'); }
      function deletePath(full, name) {
        if (!confirm(name + ' delete karna hai?')) return;
        var r = (B && B.remove) ? (B.remove(full) ? 'ok' : 'delete fail (permission?)') : 'ok';
        toast(r === 'ok' ? 'Delete ho gaya' : r);
        if (sel === name) sel = null;
        render();
      }
      function openSel() { if (sel) openEntry({ name: sel, dir: false }, join(curDir(), sel)); else toast('Pehle file chuno'); }
      function shareSel() { if (sel) sharePath(join(curDir(), sel)); else toast('Pehle file chuno'); }

      function renderPhone() {
        var si = sharedInfoObj();
        if (!path) path = si.root || '/sdcard';
        root.innerHTML = '<div class="crumb" style="gap:6px">' + tabs() + '<span style="opacity:.7;margin-left:4px">' + esc(path || si.root || '/sdcard') + '</span></div>';
        logLine('storage: granted=' + si.granted + ' root=' + (si.root || '-') + ' sdk=' + (si.sdk || '-'));
        if (!si.granted) {
          var box = el('div', 'frow');
          box.style.cssText = 'flex-direction:column;align-items:flex-start;gap:9px;padding:12px';
          box.innerHTML = '<div class="nm">Phone storage ka permission nahi mila</div>' +
            '<div class="mt" style="white-space:normal">Iske bina /sdcard, Download, DCIM, WhatsApp nahi dikhte. Button dabao, phir "Allow management of all files" chuno.</div>';
          var pb = el('button', '', 'Permission do');
          pb.style.cssText = 'padding:9px 14px;border-radius:9px;border:0;background:#4f7cff;color:#fff;font-weight:700';
          pb.onclick = function () { if (B && B.requestStorage) { B.requestStorage(); toast('Phone ki settings khulengi - allow karke wapas aao'); } else toast('Browser test - app me chalta hai'); };
          box.appendChild(pb);
          root.appendChild(box);
          bindTabs(); setStat('Permission nahi mili - storage nahi dikh raha');
          return;
        }
        var res = sharedList(path);
        logLine('listShared(' + path + '): ok=' + res.ok + (res.ok ? ' items=' + (res.entries || []).length : ' error=' + (res.error || '?')));
        if (!res.ok) {
          root.appendChild(el('div', 'frow', res.error === 'permission' ? 'Permission nahi mili' : ('Error: ' + (res.error || 'folder nahi khula'))));
          bindTabs(); setStat('Folder nahi khula'); return;
        }
        var items = (res.entries || []);
        if (filter) items = items.filter(function (i) { return i.name.toLowerCase().indexOf(filter) >= 0; });
        if (!items.length) root.appendChild(el('div', 'frow', filter ? 'Search me kuch nahi mila' : 'Ye folder khaali hai'));
        items.forEach(function (it) {
          var full = join(res.path || path, it.name);
          root.appendChild(rowFor(it, full));
        });
        bindTabs();
        var freeTxt = si.free ? gb(si.free) + ' free' : '';
        setStat(items.length + ' items' + (sel ? ' · chuna: ' + sel : '') + (freeTxt ? ' · ' + freeTxt : ''));
      }

      function renderApps() {
        var list = appsList();
        logLine('listApps: ' + (list ? list.length : 0) + ' apps');
        if (filter) list = list.filter(function (a) { return (a.name || '').toLowerCase().indexOf(filter) >= 0; });
        root.innerHTML = '<div class="crumb" style="gap:6px">' + tabs() + '<span style="opacity:.7;margin-left:4px">' + list.length + ' apps</span></div>';
        if (!list.length) root.appendChild(el('div', 'frow', B ? 'Apps ki list khaali (permission?)' : 'Browser test'));
        list.forEach(function (a) {
          var row = el('div', 'frow');
          row.innerHTML = '<div class="ic">' + (a.icon ? '<img src="' + a.icon + '" style="width:22px;height:22px;border-radius:5px">' : ico('install')) + '</div>' +
            '<div class="nm">' + esc(a.name) + '</div><div class="mt">' + (a.self ? 'Zama Desktop' : '') + '</div>';
          row.onclick = function () { launchPkg({ pkg: a.pkg, name: a.name }); };
          row.oncontextmenu = function (e) { e.preventDefault(); itemMenu(e.clientX, e.clientY, { pkg: a.pkg, name: a.name, app: true }, a.pkg); };
          var lp = null;
          row.addEventListener('pointerdown', function (e) { lp = setTimeout(function () { itemMenu(e.clientX, e.clientY, { pkg: a.pkg, name: a.name, app: true }, a.pkg); }, 520); });
          row.addEventListener('pointerup', function () { clearTimeout(lp); });
          row.addEventListener('pointermove', function () { clearTimeout(lp); });
          root.appendChild(row);
        });
        bindTabs();
        setStat(list.length + ' apps phone me - tap karke kholo');
      }

      function renderLinux() {
        var items = [];
        if (B && B.linuxList) {
          var raw = B.linuxList(lpath === '/' ? '' : lpath.replace(/^\//, ''));
          items = String(raw || '').split('\n').filter(Boolean).map(function (n) {
            var dir = n.slice(-1) === '/';
            return { name: dir ? n.slice(0, -1) : n, dir: dir, size: 0 };
          });
        }
        root.innerHTML = '<div class="crumb" style="gap:6px">' + tabs() + '<span style="opacity:.7;margin-left:4px">rootfs' + esc(lpath) + '</span></div>';
        if (!items.length) root.appendChild(el('div', 'frow', (B && B.linuxInstalled && B.linuxInstalled()) ? 'Khaali folder' : 'Linux install nahi hai - Linux window se Install karo'));
        items.forEach(function (it) {
          var full = (lpath === '/' ? '' : lpath) + '/' + it.name;
          root.appendChild(rowFor(it, full));
        });
        bindTabs();
        setStat(items.length + ' items · rootfs' + lpath + ' (read-only)');
      }

      function render() {
        if (mode === 'apps') { renderApps(); return; }
        if (mode === 'linux') { renderLinux(); return; }
        renderPhone();
      }

      rec.app = {
        onFocus: function () { },
        arg: function (p) { if (p) { path = p; mode = 'phone'; sel = null; render(); } },
        onKey: function (e, m) {
          if (m.k === 'f5') { render(); return true; }
          return false;
        },
        onNew: newFolder,
        onCopy: function () { doCopy('copy'); },
        onCut: function () { doCopy('cut'); },
        onPaste: doPaste,
        onRename: renameSel,
        onDelete: deleteSel,
        onSelectAll: function () { toast('Ctrl+A: ek waqt me ek file chun sakte hain'); },
        onSave: function () { toast('Files me save karne ki cheez nahi'); },
        onFind: function () {
          var si = root.querySelector('.tsearch'); if (si) si.focus();
        }
      };
      render();
      return rec;
    }
  };

  APPS.terminal = {
    title: 'Terminal',
    open: function (firstCmd) {
      var cwd = FS.home();
      var rec = makeWindow({
        title: 'Terminal', w: 420, h: 420,
        menu: [
          { label: 'File', items: [
            { l: 'Clear', k: 'Ctrl+L', fn: function () { clearOut(); } },
            { l: 'Log file me save', fn: function () { saveLogFile(); } },
            { sep: true },
            { l: 'Band karo', k: 'Ctrl+W', fn: function () { closeWin(rec); } }
          ] },
          { label: 'Edit', items: [
            { l: 'Copy (poora output)', k: 'Ctrl+C', fn: function () { copyOut(); } },
            { l: 'Paste', k: 'Ctrl+V', fn: function () { pasteIn(); } },
            { l: 'Select all', k: 'Ctrl+A', fn: function () { copyOut(); } }
          ] },
          { label: 'View', items: [
            { l: 'Font bada', fn: function () { font(1); } },
            { l: 'Font chhota', fn: function () { font(-1); } },
            { l: 'Clear', fn: function () { clearOut(); } }
          ] },
          { label: 'Help', items: [
            { l: 'Common commands', fn: function () { toast('ls, cd Download, cat notes.txt, df -h, pwd, echo hi'); } },
            { l: 'Madad', fn: function () { openApp('help'); } }
          ] }
        ],
        toolbar: [
          { icon: 'check', label: 'Clear', fn: function () { clearOut(); } },
          { icon: 'file', label: 'Copy', fn: function () { copyOut(); } },
          { icon: 'install', label: 'Paste', fn: function () { pasteIn(); } },
          { sep: true },
          { icon: 'folder', label: 'Log save', fn: function () { saveLogFile(); } }
        ],
        status: 'sh · ' + FS.home()
      });
      var wrap = el('div', 'term');
      wrap.innerHTML = '<div class="out" id="tout"></div><div class="in"><span>$</span><input id="tin" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="command likho (ls, cd, cat...)"></div>';
      rec.body.appendChild(wrap);
      var out = wrap.querySelector('#tout'), inp = wrap.querySelector('#tin');
      var fs = 12.5;
      function font(d) { fs = Math.max(10, Math.min(20, fs + d)); out.style.fontSize = fs + 'px'; inp.style.fontSize = fs + 'px'; }
      function write(text, cls) {
        var d = el('div', cls || ''); d.textContent = text;
        out.appendChild(d); out.scrollTop = out.scrollHeight;
      }
      function clearOut() { out.innerHTML = ''; write('cleared'); }
      function copyOut() {
        try {
          var r = document.createRange(); r.selectNodeContents(out);
          var sl = window.getSelection(); sl.removeAllRanges(); sl.addRange(r);
          var ok = document.execCommand('copy');
          sl.removeAllRanges();
          toast(ok ? 'Output copy ho gaya' : 'Copy nahi hua - text select karke copy karo');
        } catch (e) { toast('Copy nahi hua'); }
      }
      function pasteIn() {
        try {
          if (navigator.clipboard && navigator.clipboard.readText) {
            navigator.clipboard.readText().then(function (t) { inp.value += t; inp.focus(); }).catch(function () { toast('Clipboard padhne ki permission nahi mili'); });
          } else toast('Paste is phone par nahi chalta - type karo');
        } catch (e) { toast('Paste nahi hua'); }
      }
      function saveLogFile() {
        var txt = Array.prototype.map.call(out.children, function (d) { return d.textContent; }).join('\n');
        var r = (B && B.saveText) ? String(B.saveText('ZamaDesktop/terminal-log.txt', txt)) : 'ok';
        toast(r.indexOf('/') === 0 ? 'Save: ' + r : r);
      }
      write('Zama Desktop terminal - Android ka asli shell');
      write('Try: ls /sdcard   ·   cd Download   ·   cat notes.txt   ·   df -h');
      function run(cmd) {
        write('$ ' + cmd, 'cmd');
        var res = FS.shell('cd "' + cwd + '" && ' + cmd);
        if (res) write(res);
        var m = cmd.match(/^\s*cd\s+(.+)\s*$/);
        if (m) {
          var t = m[1].replace(/["']/g, '');
          cwd = t.charAt(0) === '/' ? t : join(cwd, t);
        }
        rec.setStatus('sh · ' + cwd + ' · last: ' + (res ? 'ok' : 'khaali output'));
      }
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { var v = inp.value.trim(); inp.value = ''; if (v) run(v); }
      });
      rec.app = {
        onFocus: function () { setTimeout(function () { inp.focus(); }, 50); },
        arg: function (c) { if (c) run(c); },
        type: function (t) { inp.value += t; inp.focus(); },
        run: run,
        onKey: function (e, m) {
          if (m.ctrl && m.k === 'l') { clearOut(); return true; }
          return false;
        },
        onSave: saveLogFile,
        onCopy: copyOut,
        onPaste: pasteIn,
        onSelectAll: copyOut,
        onFind: function () { toast('Terminal me Ctrl+F nahi - grep use karo'); }
      };
      if (firstCmd) run(firstCmd);
      return rec;
    }
  };

  APPS.editor = {
    title: 'Editor',
    open: function (file) {
      var linuxPath = (file && typeof file === 'object') ? file.linuxPath : null;
      var path = (file && typeof file === 'object') ? null : (file || (FS.home() + '/note-' + Date.now() + '.txt'));
      var dirty = false;
      var rec = makeWindow({
        title: 'Editor', w: 430, h: 420,
        menu: [
          { label: 'File', items: [
            { l: 'Nayi file', k: 'Ctrl+N', fn: function () { newFile(); } },
            { l: 'Save', k: 'Ctrl+S', fn: function () { doSave(); } },
            { l: 'Save as (naam badlo)', k: 'F2', fn: function () { saveAs(); } },
            { sep: true },
            { l: 'Band karo', k: 'Ctrl+W', fn: function () { closeWin(rec); } }
          ] },
          { label: 'Edit', items: [
            { l: 'Cut', k: 'Ctrl+X', fn: function () { document.execCommand('cut'); } },
            { l: 'Copy', k: 'Ctrl+C', fn: function () { document.execCommand('copy'); } },
            { l: 'Paste', k: 'Ctrl+V', fn: function () { doPaste(); } },
            { l: 'Select all', k: 'Ctrl+A', fn: function () { ta.focus(); ta.select(); } },
            { sep: true },
            { l: 'Find', k: 'Ctrl+F', fn: function () { doFind(); } }
          ] },
          { label: 'View', items: [
            { l: 'Font bada', fn: function () { font(1); } },
            { l: 'Font chhota', fn: function () { font(-1); } },
            { l: 'Word wrap on/off', fn: function () { wrapOn = !wrapOn; ta.style.whiteSpace = wrapOn ? 'pre-wrap' : 'pre'; ta.style.overflowX = wrapOn ? 'hidden' : 'auto'; } }
          ] },
          { label: 'Help', items: [
            { l: 'Shortcuts', fn: function () { toast('Ctrl+S save · Ctrl+F find · Ctrl+A select all · F2 rename'); } },
            { l: 'Madad', fn: function () { openApp('help'); } }
          ] }
        ],
        toolbar: [
          { icon: 'file', label: 'Save', fn: function () { doSave(); } },
          { icon: 'editor', label: 'Save as', fn: function () { saveAs(); } },
          { icon: 'help', label: 'Find', fn: function () { doFind(); } },
          { sep: true },
          { label: 'A-', title: 'Font chhota', fn: function () { font(-1); } },
          { label: 'A+', title: 'Font bada', fn: function () { font(1); } }
        ],
        status: 'Ready'
      });
      var wrap = el('div', 'notes');
      var head = el('div', 'crumb', linuxPath ? ('Linux: ' + linuxPath + ' (read-only)') : path);
      var ta = el('textarea');
      var bar = el('div');
      bar.style.cssText = 'display:flex;gap:8px';
      var save = el('button', 'btn', 'Save');
      save.style.cssText = 'flex:1;padding:10px;border-radius:10px;border:0;background:#4f7cff;color:#fff;font-weight:700';
      var wrapOn = true;
      var fs = 13;
      function font(d) { fs = Math.max(10, Math.min(22, fs + d)); ta.style.fontSize = fs + 'px'; }
      if (linuxPath) { head.textContent = 'Linux: ' + linuxPath + ' (read-only)'; ta.value = file.text || ''; ta.readOnly = true; }
      else if (file) { try { ta.value = FS.read(path); } catch (e) { ta.value = ''; } }
      function stat() {
        var pos = ta.selectionStart || 0;
        var upto = ta.value.slice(0, pos);
        var line = upto.split('\n').length;
        var col = pos - upto.lastIndexOf('\n');
        rec.setStatus('Ln ' + line + ', Col ' + col + '  ·  ' + ta.value.length + ' chars  ·  ' +
          (ta.readOnly ? 'read-only' : (dirty ? 'save nahi hua' : 'saved')));
      }
      function doSave() {
        if (linuxPath) { toast('Linux files read-only hain - terminal me likho'); return; }
        var ok = FS.write(path, ta.value);
        if (ok) dirty = false;
        head.textContent = path;
        toast(ok ? 'Save ho gaya: ' + path : 'Save nahi hua');
        stat();
      }
      function saveAs() {
        var n = prompt('File ka poora path', path); if (!n) return;
        path = n; linuxPath = null; ta.readOnly = false; doSave();
      }
      function newFile() {
        path = FS.home() + '/note-' + Date.now() + '.txt';
        ta.value = ''; ta.readOnly = false; dirty = false; head.textContent = path; stat();
      }
      function doPaste() {
        ta.focus();
        try {
          if (navigator.clipboard && navigator.clipboard.readText) {
            navigator.clipboard.readText().then(function (t) { insertAtCursor(t); }).catch(function () { toast('Clipboard nahi padha - Ctrl+V dabao'); });
          } else toast('Ctrl+V dabao');
        } catch (e) { toast('Ctrl+V dabao'); }
      }
      function insertAtCursor(t) {
        var a = ta.selectionStart, b = ta.selectionEnd;
        ta.value = ta.value.slice(0, a) + t + ta.value.slice(b);
        ta.selectionStart = ta.selectionEnd = a + t.length;
        dirty = true; stat();
      }
      function doFind() {
        var q = prompt('Kya dhoondna hai?', '');
        if (!q) return;
        var i = ta.value.toLowerCase().indexOf(q.toLowerCase());
        if (i < 0) { toast('Nahi mila: ' + q); return; }
        ta.focus(); ta.setSelectionRange(i, i + q.length);
        var lines = ta.value.slice(0, i).split('\n').length;
        ta.scrollTop = Math.max(0, (lines - 3) * 18);
        toast('Mila line ' + lines);
      }
      save.onclick = doSave;
      ta.addEventListener('input', function () { dirty = true; stat(); });
      ta.addEventListener('keyup', stat);
      ta.addEventListener('click', stat);
      bar.appendChild(save);
      wrap.appendChild(head); wrap.appendChild(ta); wrap.appendChild(bar);
      rec.body.appendChild(wrap);
      rec.app = {
        arg: function (f) { if (f) { path = f; linuxPath = null; head.textContent = f; ta.value = FS.read(f); dirty = false; stat(); } },
        onSave: doSave, onFind: doFind, onNew: newFile, onRename: saveAs,
        onSelectAll: function () { ta.focus(); ta.select(); },
        onCopy: function () { document.execCommand('copy'); },
        onCut: function () { document.execCommand('cut'); },
        onPaste: doPaste,
        onKey: function (e, m) {
          if (m.ctrl && m.k === 'w') { closeWin(rec); return true; }
          return false;
        }
      };
      stat();
      return rec;
    }
  };

  APPS.notes = {
    title: 'Notes',
    open: function (prefill) {
      var rec = makeWindow({ title: 'Notes', w: 320, h: 400 });
      var wrap = el('div', 'notes');
      var ta = el('textarea');
      ta.placeholder = 'Apne notes yahan likho...';
      ta.value = localStorage.getItem('zd:notes') || '';
      if (prefill) ta.value = prefill + '\n' + ta.value;
      var bar = el('div');
      bar.style.cssText = 'display:flex;gap:8px';
      var save = el('button', 'btn', 'Save');
      save.style.cssText = 'flex:1;padding:10px;border-radius:10px;border:0;background:#22c55e;color:#08210f;font-weight:700';
      save.onclick = function () { localStorage.setItem('zd:notes', ta.value); toast('Notes save'); };
      bar.appendChild(save);
      wrap.appendChild(ta); wrap.appendChild(bar);
      rec.body.appendChild(wrap);
      rec.app = { arg: function (t) { if (t) ta.value = t + '\n' + ta.value; } };
      return rec;
    }
  };

  APPS.browser = {
    title: 'Browser',
    open: function (url) {
      // Android par asli Chromium (system WebView) window khulti hai - iframe nahi
      if (B && B.openBrowser) {
        var rec = makeWindow({ title: 'Browser', w: 320, h: 300 });
        var wrap = el('div', 'files');
        var start = url || '';
        wrap.innerHTML = '<div class="crumb">Chromium browser (system engine)</div>' +
          '<div class="frow"><input id="burl2" style="flex:1;background:#0a1220;border:1px solid rgba(255,255,255,.12);border-radius:9px;padding:9px;color:#e8eef7" placeholder="website likho, jaise google.com" value="' + esc(start) + '"></div>';
        var b = el('button', 'btn', 'Kholo');
        b.style.cssText = 'margin:10px;padding:12px;border-radius:11px;border:0;background:#4f7cff;color:#fff;font-weight:700;width:calc(100% - 20px)';
        b.onclick = function () {
          var v = wrap.querySelector('#burl2').value.trim();
          if (!v) return;
          if (!/^https?:/.test(v)) v = 'https://' + v;
          B.openBrowser(v);
        };
        wrap.appendChild(b);
        rec.body.appendChild(wrap);
        if (start) setTimeout(function () { B.openBrowser(/^https?:/.test(start) ? start : 'https://' + start); }, 200);
        return rec;
      }
      // browser test / desktop: iframe
      var rec2 = makeWindow({ title: 'Browser', w: 340, h: 420 });
      var w2 = el('div', 'browser');
      w2.innerHTML = '<div class="bar"><input id="burl" placeholder="https://..."><button class="btn" id="bgo" style="padding:7px 12px;border-radius:9px;border:0;background:#4f7cff;color:#fff;font-weight:700">Go</button></div>';
      var fr = el('iframe'); fr.setAttribute('referrerpolicy', 'no-referrer');
      w2.appendChild(fr);
      rec2.body.appendChild(w2);
      var inp = w2.querySelector('#burl');
      function go(u) {
        if (!u) return;
        if (!/^https?:/.test(u)) u = 'https://' + u;
        inp.value = u; fr.src = u;
      }
      w2.querySelector('#bgo').onclick = function () { go(inp.value.trim()); };
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(inp.value.trim()); });
      rec2.app = { arg: function (u) { if (u) go(u); } };
      if (url) go(url); else go('https://zama-pc-web.onrender.com/');
      return rec2;
    }
  };

  var WALLS = [
    '',
    'radial-gradient(1200px 600px at 20% -10%, #1b3a6b 0%, transparent 60%),radial-gradient(900px 500px at 90% 10%, #3b1f5e 0%, transparent 55%),linear-gradient(160deg,#0a1220 0%,#0d1626 45%,#0a0f1a 100%)',
    'radial-gradient(1000px 600px at 80% -10%, #0f766e 0%, transparent 60%),linear-gradient(160deg,#04121a 0%,#0a1a22 50%,#050d12 100%)',
    'radial-gradient(900px 500px at 10% 10%, #7c2d12 0%, transparent 55%),linear-gradient(160deg,#150a06 0%,#1b0f0a 50%,#0d0705 100%)'
  ];
  function applyWallpaper(i) {
    var w = document.getElementById('wall');
    if (!w) return;
    var v = WALLS[i] || '';
    if (v) w.style.background = v; else w.style.removeProperty('background');
    localStorage.setItem('zd:wall', String(i || 0));
  }
  function nextWallpaper() {
    var i = (Number(localStorage.getItem('zd:wall') || 0) + 1) % WALLS.length;
    applyWallpaper(i);
    return i;
  }
  function applyTheme(light) {
    document.body.classList.toggle('light', !!light);
    localStorage.setItem('zd:theme', light ? 'light' : 'dark');
  }

  APPS.settings = {
    title: 'Settings',
    open: function () {
      var rec = makeWindow({ title: 'Settings', w: 320, h: 360 });
      var info = FS.info();
      var wrap = el('div', 'files');
      var isLight = localStorage.getItem('zd:theme') === 'light';
      wrap.innerHTML = '<div class="crumb">Look</div>' +
        '<div class="frow"><div class="nm">Theme</div><button id="thBtn" style="padding:6px 12px;border-radius:9px;border:0;background:#4f7cff;color:#fff;font-weight:700">' + (isLight ? 'Light' : 'Dark') + '</button></div>' +
        '<div class="frow"><div class="nm">Tour dobara dekho</div><button id="tourBtn" style="padding:6px 12px;border-radius:9px;border:1px solid rgba(128,128,128,.4);background:transparent;color:inherit;font-weight:700">Chalao</button></div>' +
        '<div class="frow"><div class="nm">Wallpaper</div><button id="wpBtn" style="padding:6px 12px;border-radius:9px;border:1px solid rgba(128,128,128,.4);background:transparent;color:inherit;font-weight:700">Badlo</button></div>' +
        '<div class="crumb" style="margin-top:12px">System</div>' +
        [['Model', info.model], ['Android', info.android], ['RAM', info.ram], ['ABI', info.abi], ['Home', FS.home()]]
          .map(function (r) { return '<div class="frow"><div class="nm">' + esc(r[0]) + '</div><div class="mt">' + esc(r[1] || '-') + '</div></div>'; }).join('') +
        '<div class="crumb" style="margin-top:12px">Naya is version me (0.7)</div>' +
        '<div class="frow"><div class="nm" style="white-space:normal">Guide window (8 animated tutorials), pehli baar 5-step tour, har window me "?" button, Settings se tour dobara.</div></div>' +
        '<div class="crumb" style="margin-top:12px">Linux layer</div>' +
        '<div class="frow"><div class="nm">Debian (proot)</div><div class="mt">jald aa raha hai</div></div>' +
        '<div class="frow"><div class="nm">Windows apps (chhote) - experiment</div><div class="mt">Wine, sirf chhote 32-bit programs. Bade apps nahi chalenge. Abhi nahi aaya.</div></div>';
      rec.body.appendChild(wrap);
      var thb = wrap.querySelector('#thBtn');
      if (thb) thb.onclick = function () {
        var on = !document.body.classList.contains('light');
        applyTheme(on);
        this.textContent = on ? 'Light' : 'Dark';
        toast('Theme: ' + (on ? 'Light' : 'Dark'));
      };
      var tbtn = wrap.querySelector('#tourBtn');
      if (tbtn) tbtn.onclick = function () { closeWin(rec); startTour(true); };
      var wpb = wrap.querySelector('#wpBtn');
      if (wpb) wpb.onclick = function () { nextWallpaper(); toast('Wallpaper badla'); };
      return rec;
    }
  };


  /* ---------------- Apps catalog (install-on-tap) ---------------- */
  var CATALOG_DEFAULT = [
    { id: 'files', name: 'File Manager', cat: 'Files', size: 'built-in', builtin: true, desc: 'Phone ki asli files - browse, rename, delete' },
    { id: 'terminal', name: 'Terminal', cat: 'Dev', size: 'built-in', builtin: true, desc: 'Android ka asli shell - ls, cd, cat, df' },
    { id: 'editor', name: 'Text Editor', cat: 'Office', size: 'built-in', builtin: true, desc: 'Text file kholo aur save karo' },
    { id: 'notes', name: 'Notes', cat: 'Office', size: 'built-in', builtin: true, desc: 'Quick notes, phone me save' },
    { id: 'browser', name: 'Browser', cat: 'Internet', size: 'built-in', builtin: true, desc: 'Web window' },
    { id: 'calc', name: 'Calculator', cat: 'Tools', size: '0.1 MB', desc: 'Basic + percent calculator' },
    { id: 'pdf', name: 'PDF Reader', cat: 'Office', size: '1.2 MB', desc: 'PDF kholo aur padho (offline)' },
    { id: 'media', name: 'Media Player', cat: 'Media', size: '0.2 MB', desc: 'Video/audio file chalao' },
    { id: 'archive', name: 'Archive', cat: 'Tools', size: '0.3 MB', desc: 'ZIP kholo aur banao' },
    { id: 'snap', name: 'Screenshot', cat: 'Tools', size: '0.1 MB', desc: 'Desktop ka screenshot /sdcard me save' },
    { id: 'photos', name: 'Photos', cat: 'Media', size: 'built-in', builtin: true, desc: 'Phone ki photos - DCIM, Pictures, Download se' },
    { id: 'video', name: 'Video Player', cat: 'Media', size: 'built-in', builtin: true, desc: 'Phone ki video file chalao' },
    { id: 'music', name: 'Music Player', cat: 'Media', size: 'built-in', builtin: true, desc: 'Phone ke gaane chalao (mp3, m4a)' },
    { id: 'camera', name: 'Camera', cat: 'Media', size: 'built-in', builtin: true, desc: 'Phone ka camera kholo, photo /sdcard/DCIM me' },
    { id: 'clock', name: 'Clock', cat: 'Tools', size: 'built-in', builtin: true, desc: 'Ghadi, timer, stopwatch, alarm' },
    { id: 'weather', name: 'Weather', cat: 'Internet', size: 'built-in', builtin: true, desc: 'Mausam - net ho to (offline me saaf message)' },
    { id: 'linux', name: 'Linux (Alpine)', cat: 'Dev', size: 'built-in + 3.9 MB download', builtin: true, desc: 'Asli Linux shell - proot, Alpine rootfs (ek baar download)' },
    {"id": "g-godot", "name": "Godot", "cat": "Game", "external": true, "size": "PC tool", "ram": "2 GB (sirf editor)", "phone": "nahi", "desc": "3D/2D engine. 3 GB phone par khulega par kaam nahi karega - editor akela 2 GB RAM maangta hai. Android editor arm64-only hai.", "link": "https://godotengine.org/download"},
    {"id": "g-gdevelop", "name": "GDevelop", "cat": "Game", "external": true, "size": "PC tool", "ram": "4 GB", "phone": "nahi", "desc": "No-code 2D/3D game maker. Desktop editor hai, phone par nahi chalta.", "link": "https://gdevelop.io/download"},
    {"id": "g-defold", "name": "Defold", "cat": "Game", "external": true, "size": "PC tool", "ram": "1 GB", "phone": "nahi", "desc": "Halka 2D/3D engine. Editor PC/Mac/Linux ke liye - phone par nahi.", "link": "https://defold.com/download/"},
    {"id": "g-solar2d", "name": "Solar2D", "cat": "Game", "external": true, "size": "PC tool", "ram": "1 GB", "phone": "nahi", "desc": "Corona ka fork, Lua 2D. Editor PC par.", "link": "https://solar2d.com/"},
    {"id": "g-libgdx", "name": "libGDX", "cat": "Game", "external": true, "size": "PC tool", "ram": "2 GB + JDK", "phone": "nahi", "desc": "Java game framework. JDK + Gradle PC par chahiye.", "link": "https://libgdx.com/"},
    {"id": "g-stride", "name": "Stride", "cat": "Game", "external": true, "size": "PC tool", "ram": "4 GB", "phone": "nahi", "desc": "C# 3D engine. Windows-only editor.", "link": "https://www.stride3d.net/"},
    {"id": "g-cocos", "name": "Cocos2d-x", "cat": "Game", "external": true, "size": "PC tool", "ram": "2 GB", "phone": "nahi", "desc": "C++ 2D engine. PC par build hota hai.", "link": "https://www.cocos.com/en/"},
    {"id": "g-torque2d", "name": "Torque2D", "cat": "Game", "external": true, "size": "PC tool", "ram": "1 GB", "phone": "nahi", "desc": "Purana 2D engine, Windows editor.", "link": "https://github.com/TorqueGameEngines/Torque2D"},
    {"id": "g-haxeflixel", "name": "HaxeFlixel", "cat": "Game", "external": true, "size": "PC tool", "ram": "512 MB", "phone": "nahi (abhi)", "desc": "Halka 2D framework. Linux layer aane ke baad phone par chal sakta hai - abhi nahi.", "link": "https://haxeflixel.com/"},
    {"id": "g-love", "name": "LOVE (love2d)", "cat": "Game", "external": true, "size": "PC tool", "ram": "256 MB", "phone": "nahi (abhi)", "desc": "Sabse halka 2D engine (Lua). Linux layer me chal jayega - abhi nahi.", "link": "https://love2d.org/"},
    {"id": "g-tic80", "name": "TIC-80", "cat": "Game", "external": true, "size": "Android APK", "ram": "64 MB", "phone": "haan", "desc": "Chhota retro fantasy console. Android build GitHub par hai - phone par chal jayega.", "link": "https://github.com/nesbox/TIC-80/releases"},
    {"id": "g-microstudio", "name": "microStudio", "cat": "Game", "external": true, "size": "Browser", "ram": "100 MB", "phone": "haan", "desc": "Browser me chalne wala game studio - phone par browser se khul jata hai.", "link": "https://microstudio.dev/"}
  ];
  var CATALOG = CATALOG_DEFAULT;
  if (B && B.catalog) {
    try { var cj = JSON.parse(B.catalog()); if (cj && cj.apps && cj.apps.length) CATALOG = cj.apps; } catch (e) { }
  }
  function installedSet() {
    try { return JSON.parse(localStorage.getItem('zd:installed') || '[]'); } catch (e) { return []; }
  }
  function setInstalled(a) { localStorage.setItem('zd:installed', JSON.stringify(a)); }

  APPS.store = {
    title: 'Apps',
    open: function (filterCat) {
      var rec = makeWindow({ title: 'Apps', w: 340, h: 430 });
      var root = el('div', 'files');
      rec.body.appendChild(root);
      var cat = filterCat || 'All';
      var cats = ['All', 'Files', 'Internet', 'Office', 'Media', 'Tools', 'Dev', 'Game'];
      function render() {
        var inst = installedSet();
        root.innerHTML = '<div class="crumb" style="gap:8px">' + cats.map(function (c) {
          return '<span data-c="' + c + '" style="padding:4px 9px;border-radius:999px;border:1px solid ' +
            (c === cat ? 'rgba(79,124,255,.7);background:rgba(79,124,255,.2)' : 'rgba(255,255,255,.12)') + '">' + c + '</span>';
        }).join('') + '</div>';
        CATALOG.filter(function (a) { return cat === 'All' || a.cat === cat; }).forEach(function (a) {
          var on = a.builtin || inst.indexOf(a.id) >= 0;
          var meta = [];
          if (a.ram) meta.push('RAM: ' + a.ram);
          if (a.phone) meta.push('phone par: ' + a.phone);
          var badge = '';
          if (a.phone === 'nahi') badge = '<span style="color:#f59e0b">bhaari</span> · ';
          else if (a.phone === 'haan') badge = '<span style="color:#22c55e">phone par chalega</span> · ';
          var row = el('div', 'frow');
          row.innerHTML = '<div class="ic">' + ico(a.id in ICO ? a.id : (on ? 'check' : 'install')) + '</div>' +
            '<div class="nm" style="white-space:normal"><b>' + esc(a.name) + '</b><div class="mt">' + badge +
            esc(a.desc) + (meta.length ? '<br>' + esc(meta.join(' · ')) : '') + '</div></div>' +
            '<button class="btn" style="padding:7px 12px;border-radius:9px;border:0;font-size:12px;font-weight:700;' +
            (a.external ? 'background:rgba(255,255,255,.1);color:#e8eef7' : (on ? 'background:rgba(255,255,255,.1);color:#a7b6cc' : 'background:#4f7cff;color:#fff')) + '">' +
            (a.external ? 'Site' : (on ? 'Kholo' : 'Install')) + '</button>';
          row.querySelector('button').onclick = function () {
            if (a.external) {
              if (B && B.openBrowser) B.openBrowser(a.link);
              else toast('Link: ' + a.link);
              return;
            }
            if (on) { openApp(a.id); return; }
            install(a);
          };
          root.appendChild(row);
        });
        root.querySelectorAll('[data-c]').forEach(function (n) {
          n.onclick = function () { cat = n.getAttribute('data-c'); render(); };
        });
      }
      function install(a) {
        toast(a.name + ' install ho raha hai...');
        var ok = FS.install(a.id);
        if (!ok) { toast('Install fail - dobara try karo'); return; }
        var inst = installedSet(); if (inst.indexOf(a.id) < 0) inst.push(a.id); setInstalled(inst);
        toast(a.name + ' install ho gaya');
        render();
        setTimeout(function () { openApp(a.id); }, 400);
      }
      render();
      return rec;
    }
  };


  /* ---------------- installable apps ---------------- */
  APPS.calc = {
    title: 'Calculator',
    open: function () {
      var rec = makeWindow({ title: 'Calculator', w: 260, h: 360 });
      var wrap = el('div', 'notes');
      wrap.style.padding = '10px';
      var disp = el('div');
      disp.style.cssText = 'background:#0a1220;border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:14px;text-align:right;font-size:26px;font-weight:700;min-height:58px;overflow:hidden';
      disp.textContent = '0';
      var expr = '';
      var grid = el('div');
      grid.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px';
      ['C','( )','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','0','.','⌫','='].forEach(function (k) {
        var b = el('button', '', k);
        b.style.cssText = 'padding:14px 0;border-radius:11px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.07);font-size:15px;font-weight:600';
        if (k === '=') b.style.background = '#4f7cff';
        b.onclick = function () {
          if (k === 'C') { expr = ''; disp.textContent = '0'; return; }
          if (k === '⌫') { expr = expr.slice(0, -1); disp.textContent = expr || '0'; return; }
          if (k === '=') {
            try {
              var e = expr.replace(/÷/g, '/').replace(/×/g, '*').replace(/−/g, '-').replace(/%/g, '/100');
              var v = Function('"use strict";return (' + e + ')')();
              disp.textContent = String(v); expr = String(v);
            } catch (err) { disp.textContent = 'Error'; expr = ''; }
            return;
          }
          if (k === '( )') { expr += expr.split('(').length > expr.split(')').length ? ')' : '('; disp.textContent = expr; return; }
          expr += k; disp.textContent = expr;
        };
        grid.appendChild(b);
      });
      wrap.appendChild(disp); wrap.appendChild(grid);
      rec.body.appendChild(wrap);
      return rec;
    }
  };

  APPS.snap = {
    title: 'Screenshot',
    open: function () {
      var rec = makeWindow({ title: 'Screenshot', w: 300, h: 220 });
      var wrap = el('div', 'files');
      wrap.innerHTML = '<div class="crumb">Desktop ka screenshot</div>' +
        '<div class="frow"><div class="nm" style="white-space:normal">Screenshot /sdcard/Pictures/ZamaDesktop me save hota hai.</div></div>';
      var b = el('button', 'btn', 'Screenshot lo');
      b.style.cssText = 'margin:10px;padding:12px;border-radius:11px;border:0;background:#4f7cff;color:#fff;font-weight:700;width:calc(100% - 20px)';
      b.onclick = function () {
        var pth = B && B.screenshot ? B.screenshot() : '';
        toast(pth ? 'Save: ' + pth : (B ? 'Screenshot fail' : 'Browser test: phone par asli screenshot'));
      };
      wrap.appendChild(b);
      rec.body.appendChild(wrap);
      return rec;
    }
  };

  APPS.pdf = {
    title: 'PDF Reader',
    open: function (path) {
      var rec = makeWindow({ title: 'PDF Reader', w: 330, h: 400 });
      var wrap = el('div', 'files');
      function render(p) {
        wrap.innerHTML = '<div class="crumb">PDF kholo</div>' +
          '<div class="frow"><input id="pdfPath" class="mt" style="flex:1;background:#0a1220;border:1px solid rgba(255,255,255,.12);border-radius:9px;padding:9px;color:#e8eef7" placeholder="/sdcard/Download/file.pdf" value="' + esc(p || '') + '"></div>';
        var b = el('button', 'btn', 'Kholo');
        b.style.cssText = 'margin:10px;padding:12px;border-radius:11px;border:0;background:#4f7cff;color:#fff;font-weight:700;width:calc(100% - 20px)';
        b.onclick = function () {
          var v = wrap.querySelector('#pdfPath').value.trim();
          if (!v) return;
          if (B && B.openFile) { var r = B.openFile(v); toast(r === true || r === 'true' ? 'PDF khul raha hai' : 'Nahi khula: ' + r); }
          else toast('Browser test: phone par PDF app khulega');
        };
        wrap.appendChild(b);
        wrap.appendChild(el('div', 'frow')).innerHTML = '<div class="nm" style="white-space:normal">Phone par ye file system ke PDF viewer me khulti hai (offline).</div>';
      }
      render(path);
      rec.app = { arg: function (p) { if (p) render(p); } };
      return rec;
    }
  };

  APPS.media = {
    title: 'Media Player',
    open: function (path) {
      var rec = makeWindow({ title: 'Media Player', w: 330, h: 320 });
      var wrap = el('div', 'files');
      wrap.innerHTML = '<div class="crumb">Video / audio file</div>' +
        '<div class="frow"><input id="mPath" style="flex:1;background:#0a1220;border:1px solid rgba(255,255,255,.12);border-radius:9px;padding:9px;color:#e8eef7" placeholder="/sdcard/Download/video.mp4" value="' + esc(path || '') + '"></div>';
      var b = el('button', 'btn', 'Chalao');
      b.style.cssText = 'margin:10px;padding:12px;border-radius:11px;border:0;background:#4f7cff;color:#fff;font-weight:700;width:calc(100% - 20px)';
      var holder = el('div');
      holder.style.padding = '0 10px 10px';
      b.onclick = function () {
        var v = wrap.querySelector('#mPath').value.trim(); if (!v) return;
        if (B && B.openFile) { var r = B.openFile(v); toast(r === true || r === 'true' ? 'Player khul raha hai' : 'Nahi khula: ' + r); return; }
        holder.innerHTML = '<video controls autoplay style="width:100%;border-radius:10px;background:#000" src="' + esc(v) + '"></video>';
      };
      wrap.appendChild(b); wrap.appendChild(holder);
      rec.body.appendChild(wrap);
      return rec;
    }
  };

  APPS.archive = {
    title: 'Archive',
    open: function (path) {
      var rec = makeWindow({ title: 'Archive', w: 330, h: 320 });
      var wrap = el('div', 'files');
      wrap.innerHTML = '<div class="crumb">ZIP kholo ya banao</div>' +
        '<div class="frow"><input id="zPath" style="flex:1;background:#0a1220;border:1px solid rgba(255,255,255,.12);border-radius:9px;padding:9px;color:#e8eef7" placeholder="/sdcard/Download/file.zip" value="' + esc(path || '') + '"></div>';
      var row = el('div');
      row.style.cssText = 'display:flex;gap:8px;padding:10px';
      var un = el('button', 'btn', 'Unzip');
      un.style.cssText = 'flex:1;padding:12px;border-radius:11px;border:0;background:#4f7cff;color:#fff;font-weight:700';
      un.onclick = function () {
        var v = wrap.querySelector('#zPath').value.trim(); if (!v) return;
        var out = B && B.unzip ? B.unzip(v) : 'browser test';
        toast(String(out).slice(0, 80));
      };
      var zz = el('button', 'btn', 'Zip banao');
      zz.style.cssText = 'flex:1;padding:12px;border-radius:11px;border:0;background:rgba(255,255,255,.1);color:#e8eef7;font-weight:700';
      zz.onclick = function () {
        var v = wrap.querySelector('#zPath').value.trim(); if (!v) return;
        var out = B && B.zip ? B.zip(v) : 'browser test';
        toast(String(out).slice(0, 80));
      };
      row.appendChild(un); row.appendChild(zz);
      wrap.appendChild(row);
      rec.body.appendChild(wrap);
      return rec;
    }
  };


  /* ---------------- Linux window (Alpine + proot) ---------------- */
  APPS.linux = {
    title: 'Linux',
    open: function () {
      var rec = makeWindow({ title: 'Linux (Alpine)', w: 340, h: 430 });
      var wrap = el('div', 'term');
      var info = B && B.linuxInfo ? JSON.parse(B.linuxInfo() || '{}') : { installed: false, sizeMb: 3.9, abi: 'browser-test', proot: false };
      var out = el('div', 'out');
      var inRow = el('div', 'in');
      var head = el('div', 'files');
      head.style.padding = '8px';

      function log(t, cls) { var d = el('div', cls || ''); d.textContent = t; out.appendChild(d); out.scrollTop = out.scrollHeight; }

      function renderInstall() {
        head.innerHTML = '<div class="crumb">Linux layer - Alpine (proot)</div>' +
          '<div class="frow"><div class="nm" style="white-space:normal">' +
          'Download: <b>' + esc(info.sizeMb || 3.9) + ' MB</b> (ek baar), phone me khulta hai, internet sirf download ke liye.<br>' +
          'ABI: ' + esc(info.abi || '-') + ' · proot: ' + (info.proot ? 'mila' : 'APK me nahi mila') +
          '</div></div>' +
          '<div style="padding:8px 4px"><div id="lprog" style="height:8px;border-radius:6px;background:rgba(255,255,255,.1);overflow:hidden">' +
          '<div id="lbar" style="height:100%;width:0%;background:#4f7cff;transition:width .3s"></div></div>' +
          '<div id="lnote" class="mt" style="margin-top:6px">Install dabao</div></div>';
        var b = el('button', 'btn', 'Install Linux');
        b.style.cssText = 'margin:4px 8px 8px;padding:12px;border-radius:11px;border:0;background:#4f7cff;color:#fff;font-weight:700;width:calc(100% - 16px)';
        b.onclick = function () {
          if (!B || !B.linuxInstall) { toast('Browser test: phone par download hoga'); return; }
          b.textContent = 'Download ho raha hai...'; b.disabled = true;
          B.linuxInstall();
        };
        var r = el('button', 'btn', 'Reset');
        r.style.cssText = 'margin:0 8px;padding:10px;border-radius:11px;border:1px solid rgba(255,255,255,.15);background:transparent;color:#cfd9e8;font-weight:600;width:calc(100% - 16px)';
        r.onclick = function () { if (B && B.linuxReset) { B.linuxReset(); info.installed = false; renderInstall(); toast('Reset ho gaya'); } };
        head.appendChild(b); head.appendChild(r);
      }

      function renderTerm() {
        head.innerHTML = '<div class="crumb">Alpine Linux - /root</div>';
        inRow.innerHTML = '<span>$</span><input id="linCmd" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="ls, apk add nano, cat /etc/os-release">';
        var inp = inRow.querySelector('#linCmd');
        inp.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            var v = inp.value; inp.value = '';
            log('$ ' + v, 'cmd');
            if (B && B.linuxWrite) B.linuxWrite(v);
          }
        });
        inRow.style.display = 'flex';
        if (B && B.linuxStart) B.linuxStart();
      }

      window.__linuxProgress = function (pct, note) {
        var bar = document.getElementById('lbar'), nt = document.getElementById('lnote');
        if (bar) bar.style.width = pct + '%';
        if (nt) nt.textContent = note || '';
      };
      window.__linuxOut = function (t) { log(String(t).replace(/\n$/, '')); };
      window.__linuxError = function (msg) {
        log('ERROR: ' + msg, 'err');
        var nt = document.getElementById('lnote');
        if (nt) nt.innerHTML = '<span style="color:#ff8b8b">' + esc(msg) + '</span> - "Dobara try" dabao';
        var b = document.querySelector('.win .btn');
        if (b) { b.disabled = false; b.textContent = 'Dobara try'; }
      };
      window.__linuxInstalled = function (n) { toast('Linux install ho gaya (' + n + ' files)'); info.installed = true; renderTerm(); };
      window.__linuxExit = function () { log('[shell band]'); inRow.style.display = 'none'; };
      window.__linuxReset = function () { log('[reset ho gaya]'); };
      window.__linuxBroken = function (msg) {
        log('BROKEN: ' + msg, 'err');
        head.innerHTML = '<div class="crumb">Linux layer</div>' +
          '<div class="frow"><div class="nm" style="white-space:normal">' + esc(msg) +
          '<br><br>Desktop ka baaki hissa waisa hi chalega. Log copy karke bhejo - usme proot test ka exact reason hai.</div></div>';
        inRow.style.display = 'none';
        toast('Linux is phone par nahi chali');
      };

      var helpBtn = el('button', 'btn', 'Madad');
      helpBtn.style.cssText = 'margin:0 8px 8px;padding:10px;border-radius:11px;border:1px solid rgba(255,255,255,.15);background:transparent;color:#cfd9e8;font-weight:600;width:calc(100% - 16px)';
      helpBtn.onclick = function () {
        openLogWindow();
        toast('Log copy karke bhejo - usme poora reason hai');
      };
      var logBtn = el('button', 'btn', 'Log');
      logBtn.style.cssText = 'margin:8px;padding:10px;border-radius:11px;border:1px solid rgba(255,255,255,.15);background:transparent;color:#cfd9e8;font-weight:600;width:calc(100% - 16px)';
      logBtn.onclick = function () { openLogWindow(); };
      wrap.appendChild(head);
      wrap.appendChild(out);
      wrap.appendChild(logBtn);
      wrap.appendChild(helpBtn);
      wrap.appendChild(inRow);
      inRow.style.display = 'none';
      rec.body.appendChild(wrap);
      if (info.installed) renderTerm(); else renderInstall();
      rec.app = { onClose: function () { if (B && B.linuxStop) B.linuxStop(); } };
      return rec;
    }
  };


  function openLogWindow() {
    var rec = makeWindow({ title: 'Log', w: 340, h: 420 });
    var wrap = el('div', 'notes');
    wrap.style.padding = '8px';
    var ta = el('textarea');
    ta.readOnly = true;
    ta.style.cssText = 'flex:1;font-family:ui-monospace,Menlo,monospace;font-size:11px;background:#05080f;color:#c9e6ff;border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:8px;white-space:pre';
    ta.value = (B && B.linuxLog) ? B.linuxLog() : 'Browser test: phone par log milega.';
    var row = el('div');
    row.style.cssText = 'display:flex;gap:8px;margin-top:8px';
    var copy = el('button', 'btn', 'Copy');
    copy.style.cssText = 'flex:1;padding:11px;border-radius:10px;border:0;background:#4f7cff;color:#fff;font-weight:700';
    copy.onclick = function () {
      ta.select();
      try { document.execCommand('copy'); toast('Copy ho gaya'); } catch (e) { toast('Copy nahi hua - select karke copy karo'); }
    };
    var save = el('button', 'btn', 'File me save');
    save.style.cssText = 'flex:1;padding:11px;border-radius:10px;border:1px solid rgba(255,255,255,.15);background:transparent;color:#cfd9e8;font-weight:700';
    save.onclick = function () {
      var p = (B && B.saveLog) ? B.saveLog() : '';
      toast(p && p.indexOf('error') !== 0 ? 'Save: ' + p : ('Save fail: ' + p));
    };
    var refresh = el('button', 'btn', 'Refresh');
    refresh.style.cssText = 'padding:11px 14px;border-radius:10px;border:1px solid rgba(255,255,255,.15);background:transparent;color:#cfd9e8;font-weight:700';
    refresh.onclick = function () { ta.value = (B && B.linuxLog) ? B.linuxLog() : ta.value; };
    row.appendChild(copy); row.appendChild(save); row.appendChild(refresh);
    wrap.appendChild(ta); wrap.appendChild(row);
    rec.body.appendChild(wrap);
    return rec;
  }

  APPS.log = { title: 'Log', open: function () { return openLogWindow(); } };

  APPS.help = {
    title: 'Madad',
    open: function () {
      var rec = makeWindow({ title: 'Madad', w: 330, h: 380 });
      var wrap = el('div', 'files');
      wrap.innerHTML = '<div class="crumb">Command bar - Hinglish</div>' +
        ['files dikhao', 'terminal kholo', 'notes kholo', 'browser kholo google.com', 'ls /sdcard', 'note likho kal school jana hai']
          .map(function (s) { return '<div class="frow"><div class="ic">›</div><div class="nm">' + esc(s) + '</div></div>'; }).join('') +
        '<div class="crumb" style="margin-top:12px">Kuch bhi shell command bhi chalega</div>' +
        '<div class="frow"><div class="nm" style="white-space:normal">Jo bhi samajh na aaye, wo seedha terminal me command ki tarah chalta hai - jaise <b>df -h</b> ya <b>ls -la /sdcard</b></div></div>';
      rec.body.appendChild(wrap);
      return rec;
    }
  };

  /* ---------------- desktop icons ---------------- */
  var DESK = [
    ['files', 'Files', '📁'], ['terminal', 'Terminal', '⌨️'], ['linux', 'Linux', '🐧'], ['store', 'Apps', '🛍️'],
    ['notes', 'Notes', '📝'], ['editor', 'Editor', '📄'], ['browser', 'Browser', '🌐'], ['settings', 'Settings', '⚙️'],
    ['guide', 'Guide', '❓'], ['photos', 'Photos', '🖼️'], ['video', 'Video', '🎬'],
    ['music', 'Music', '🎵'], ['camera', 'Camera', '📷'], ['clock', 'Clock', '⏰'], ['weather', 'Weather', '⛅']
  ];
  var iconsBox = document.getElementById('icons');
  DESK.forEach(function (d) {
    var b = el('button', 'dicon');
    b.innerHTML = '<span class="gl">' + ico(d[0]) + '</span><span>' + d[1] + '</span>';
    var lastTap = 0;
    b.onclick = function () {
      var now = Date.now();
      if (now - lastTap < 400 || !('ontouchstart' in window)) { openApp(d[0]); lastTap = 0; return; }
      lastTap = now; toast('Dobara tap karo: ' + d[1]);
    };
    iconsBox.appendChild(b);
  });

  /* ---------------- start menu ---------------- */
  var sm = document.getElementById('startmenu');
  function renderStart(filter) {
    var items = DESK.concat([['store', 'Apps store', 'store'], ['help', 'Madad', 'help'], ['guide', 'Guide (seekho)', 'guide']]);
    CATALOG.forEach(function (a) { if (a.builtin) return; items.push([a.id, a.name, a.id]); });
    var seen = {}, uniq = [];
    items.forEach(function (d) { if (!seen[d[0]]) { seen[d[0]] = 1; uniq.push(d); } });
    sm.innerHTML = '<div class="ssearch"><input id="smSearch" placeholder="Search apps..."></div>' +
      uniq.map(function (d) {
        return '<div class="it" data-app="' + d[0] + '" data-name="' + esc(d[1].toLowerCase()) + '"><span class="gl">' + ico(d[0]) + '</span><span>' + d[1] + '</span></div>';
      }).join('');
    var inp = sm.querySelector('#smSearch');
    inp.value = filter || '';
    inp.oninput = function () {
      var f = inp.value.trim().toLowerCase();
      sm.querySelectorAll('.it').forEach(function (n) {
        n.style.display = (!f || n.getAttribute('data-name').indexOf(f) >= 0) ? '' : 'none';
      });
    };
    sm.querySelectorAll('.it').forEach(function (it) {
      it.onclick = function () {
        var id = it.getAttribute('data-app');
        var inst = installedSet();
        var inStore = CATALOG.filter(function (a) { return a.id === id && !a.builtin; })[0];
        if (inStore && inst.indexOf(id) < 0) { openApp('store'); sm.classList.remove('on'); return; }
        openApp(id); sm.classList.remove('on');
      };
    });
  }
  renderStart('');
  document.getElementById('startBtn').onclick = function (e) { e.stopPropagation(); sm.classList.toggle('on'); };
  document.addEventListener('pointerdown', function (e) {
    if (!e.target.closest('#startmenu') && !e.target.closest('#startBtn')) sm.classList.remove('on');
    if (!e.target.closest('.ctx')) document.getElementById('ctx').classList.remove('on');
  });

  /* ---------------- context menu (right click / long press desktop) ---------------- */
  function ctxMenu(x, y, items) {
    var c = document.getElementById('ctx');
    c.innerHTML = items.map(function (it, i) { return '<div class="it" data-i="' + i + '">' + esc(it[0]) + '</div>'; }).join('');
    c.style.left = Math.min(x, window.innerWidth - 200) + 'px';
    c.style.top = Math.min(y, window.innerHeight - 60 - items.length * 40) + 'px';
    c.classList.add('on');
    c.querySelectorAll('.it').forEach(function (n) {
      n.onclick = function () { items[Number(n.getAttribute('data-i'))][1](); c.classList.remove('on'); };
    });
  }
  var deskLp = null;
  layer.addEventListener('pointerdown', function (e) {
    if (e.target !== layer) return;
    deskLp = setTimeout(function () {
      ctxMenu(e.clientX, e.clientY, [
        ['Naya folder', function () { var n = prompt('Folder ka naam', 'New folder'); if (n) { FS.mkdir(FS.home() + '/' + n); toast('Ban gaya'); } }],
        ['Terminal kholo', function () { openApp('terminal'); }],
        ['Files kholo', function () { openApp('files'); }],
        ['Madad', function () { openApp('help'); }]
      ]);
    }, 550);
  });
  layer.addEventListener('pointerup', function () { clearTimeout(deskLp); });
  layer.addEventListener('pointermove', function () { clearTimeout(deskLp); });

  /* ---------------- keyboard toolbar ---------------- */
  var KB = [
    ['Esc', '\u001b'], ['Tab', '\t'], ['Ctrl', 'CTRL'],
    ['←', 'ARROWLEFT'], ['↑', 'ARROWUP'], ['↓', 'ARROWDOWN'], ['→', 'ARROWRIGHT'],
    ['/', '/'], ['-', '-'], ['|', '|'], ['^C', '\u0003']
  ];
  var kbBox = document.getElementById('kbtoolbar');
  var kbToggle = document.getElementById('kbToggle');
  function showKb(on) {
    kbBox.classList.toggle('hide', !on);
    if (kbToggle) kbToggle.classList.toggle('on', on);
  }
  if (kbToggle) kbToggle.onclick = function (e) { e.stopPropagation(); showKb(kbBox.classList.contains('hide')); };
  layer.addEventListener('pointerdown', function (e) {
    if (kbBox.classList.contains('hide')) return;
    if (e.target.closest && e.target.closest('#kbtoolbar')) return;
    showKb(false);
  });
  var ctrlOn = false, altOn = false;
  KB.forEach(function (k) {
    var b = el('button', '', k[0]);
    b.onclick = function () {
      if (k[1] === 'CTRL') { ctrlOn = !ctrlOn; b.style.background = ctrlOn ? 'rgba(79,124,255,.5)' : ''; return; }
      var t = focused && focused.app && focused.app.type;
      if (t) {
        if (ctrlOn && k[0] === '^C') { focused.app.run('\u0003'); return; }
        focused.app.type(k[1]);
      } else toast('Pehle terminal kholo');
    };
    kbBox.appendChild(b);
  });

  /* ---------------- command bar (Hinglish) ---------------- */
  function parseIntent(raw) {
    var s = String(raw || '').trim();
    if (!s) return null;
    var t = s.toLowerCase();
    var has = function () { for (var i = 0; i < arguments.length; i++) if (t.indexOf(arguments[i]) >= 0) return true; return false; };

    // URL / website
    var url = s.match(/(https?:\/\/[^\s]+|[\w-]+\.(com|in|org|net|io|dev|app)(\/[^\s]*)?)/i);
    if (has('browser', 'website', 'site kholo', 'internet') && url) return { app: 'browser', arg: url[0] };
    if (url && has('kholo', 'open', 'jao')) return { app: 'browser', arg: url[0] };

    if (has('file', 'folder', 'फाइल') && has('kholo', 'dikhao', 'open', 'show', 'list')) return { app: 'files' };
    if (has('terminal', 'shell', 'command', 'टर्मिनल')) {
      var m = s.match(/(?:terminal|shell)\s+(?:me|mein)?\s*(?:chalao|run|karo)?\s*(.+)$/i);
      return { app: 'terminal', arg: (m && m[1] && !/^(kholo|open|dikhao|show)$/i.test(m[1].trim())) ? m[1].trim() : null };
    }
    if (has('note') && has('likho', 'likh', 'save', 'add')) {
      var n = s.replace(/^.*?(likho|likh do|likh|add|save)\s*/i, '').trim();
      return { app: 'notes', arg: n || null };
    }
    if (has('note')) return { app: 'notes' };
    if (has('editor', 'file kholo', 'edit')) {
      var f = s.match(/(\/[^\s]+)/);
      return { app: 'editor', arg: f ? f[1] : null };
    }
    if (has('browser', 'internet', 'website')) return { app: 'browser', arg: url ? url[0] : null };
    if (has('log', 'error', 'galti')) return { app: 'log' };
    if (has('linux', 'alpine', 'debian', 'proot')) return { app: 'linux' };
    if (has('apps', 'store', 'install', 'app kholo')) return { app: 'store' };
    if (has('setting', 'system info', 'info')) return { app: 'settings' };
    if (has('photo', 'gallery', 'tasveer')) return { app: 'photos' };
    if (has('video', 'film')) return { app: 'video' };
    if (has('music', 'gaana', 'song')) return { app: 'music' };
    if (has('camera', 'photo kheencho')) return { app: 'camera' };
    if (has('clock', 'timer', 'alarm', 'stopwatch', 'ghadi')) return { app: 'clock' };
    if (has('weather', 'mausam', 'garmi', 'barish')) return { app: 'weather' };
    if (has('guide', 'tutorial', 'seekho', 'sikhao')) return { app: 'guide' };
    if (has('madad', 'help', 'kya kar sakta')) return { app: 'help' };
    if (has('band karo', 'close karo', 'window band')) return { close: true };

    // warna: shell command hi maan lo
    return { app: 'terminal', arg: s, shell: true };
  }
  function runCommand(raw) {
    var p = parseIntent(raw);
    if (!p) return;
    if (p.close) { if (focused) closeWin(focused); else toast('Koi window khuli nahi'); return; }
    openApp(p.app, p.arg);
  }
  var cmdInput = document.getElementById('cmdInput');
  document.getElementById('cmdGo').onclick = function () {
    var v = cmdInput.value.trim(); if (!v) return;
    cmdInput.value = ''; runCommand(v);
  };
  cmdInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { var v = cmdInput.value.trim(); if (!v) return; cmdInput.value = ''; runCommand(v); }
  });

  /* ---------------- v0.8: Photos / Video / Music / Camera / Clock / Weather ---------------- */
  function mediaList(exts, dirs) {
    var out = [];
    (dirs || ['/sdcard/DCIM', '/sdcard/Pictures', '/sdcard/Download', '/sdcard/Movies', '/sdcard/Music']).forEach(function (d) {
      var r = sharedList(d);
      if (!r || !r.ok) return;
      (r.entries || []).forEach(function (e) {
        if (e.dir) return;
        var n = (e.name || '').toLowerCase();
        for (var i = 0; i < exts.length; i++) {
          if (n.slice(-exts[i].length) === exts[i]) { e.path = join(d, e.name); out.push(e); return; }
        }
      });
    });
    return out;
  }
  function furl(p) { return 'file://' + p; }
  function emptyNote(wrap, txt) {
    wrap.innerHTML = '<div style="opacity:.78;font-size:12px;line-height:1.5;padding:6px">' + esc(txt) + '</div>';
  }

  APPS.photos = {
    title: 'Photos',
    open: function () {
      var rec = makeWindow({
        title: 'Photos', w: 430, h: 430, max: true,
        menu: [
          { label: 'File', items: [{ l: 'Refresh', fn: function () { render(); } }, { l: 'Band karo', fn: function () { closeWin(rec); } }] },
          { label: 'View', items: [{ l: 'Chhote', fn: function () { cell = 96; render(); } }, { l: 'Bade', fn: function () { cell = 150; render(); } }] },
          { label: 'Help', items: [{ l: 'Iska guide', fn: function () { openApp('guide', 'files'); } }, { l: 'Madad', fn: function () { openApp('help'); } }] }
        ],
        toolbar: [
          { icon: 'photo', label: 'Refresh', fn: function () { render(); } },
          { icon: 'folder', label: 'Files', fn: function () { openApp('files'); } },
          { icon: 'camera', label: 'Camera', fn: function () { openApp('camera'); } }
        ],
        status: 'Photos'
      });
      var cell = 96;
      var wrap = el('div');
      wrap.style.cssText = 'padding:8px;display:grid;gap:7px';
      rec.body.appendChild(wrap);
      function render() {
        var items = mediaList(['.jpg', '.jpeg', '.png', '.webp', '.heic', '.gif']);
        wrap.style.gridTemplateColumns = 'repeat(auto-fill,minmax(' + cell + 'px,1fr))';
        wrap.innerHTML = '';
        if (!items.length) {
          wrap.style.display = 'block';
          emptyNote(wrap, 'Koi photo nahi mili. DCIM / Pictures / Download khaali hain, ya storage permission nahi mili. Files window kholo aur "Permission do" dabao.');
          rec.setStatus('0 photos');
          return;
        }
        wrap.style.display = 'grid';
        items.slice(0, 150).forEach(function (it) {
          var c = el('div');
          c.style.cssText = 'position:relative;aspect-ratio:1;border-radius:9px;overflow:hidden;background:rgba(255,255,255,.07);cursor:pointer';
          var img = document.createElement('img');
          img.src = furl(it.path);
          img.style.cssText = 'width:100%;height:100%;object-fit:cover';
          img.onerror = function () {
            this.remove();
            c.innerHTML = '<div style="display:grid;place-items:center;height:100%;opacity:.45;padding:6px;font-size:9px;text-align:center">' + esc(it.name) + '</div>';
          };
          c.appendChild(img);
          c.onclick = function () {
            var r = (B && B.openFile) ? String(B.openFile(it.path)) : 'browser';
            if (r !== 'ok' && r !== 'browser') toast(r);
          };
          wrap.appendChild(c);
        });
        rec.setStatus(items.length + ' photos - tap karo to phone ki gallery me khulegi');
      }
      rec.app = { arg: function () { render(); }, onKey: function () { return false; } };
      render();
      return rec;
    }
  };

  APPS.video = {
    title: 'Video',
    open: function () {
      var rec = makeWindow({
        title: 'Video', w: 430, h: 430, max: true,
        menu: [
          { label: 'File', items: [{ l: 'Refresh', fn: function () { render(); } }, { l: 'Band karo', fn: function () { closeWin(rec); } }] },
          { label: 'View', items: [{ l: 'Poori screen', fn: function () { snapWindow(rec, 'max'); } }] },
          { label: 'Help', items: [{ l: 'Madad', fn: function () { openApp('help'); } }] }
        ],
        toolbar: [
          { icon: 'video', label: 'Refresh', fn: function () { render(); } },
          { icon: 'folder', label: 'Files', fn: function () { openApp('files'); } }
        ],
        status: 'Video'
      });
      var wrap = el('div');
      wrap.style.cssText = 'padding:8px;display:flex;flex-direction:column;gap:8px';
      rec.body.appendChild(wrap);
      function play(it) {
        var v = wrap.querySelector('video');
        if (!v) {
          v = document.createElement('video');
          v.controls = true; v.style.cssText = 'width:100%;border-radius:10px;background:#000;max-height:190px';
          wrap.insertBefore(v, wrap.firstChild);
        }
        v.src = furl(it.path);
        var p = v.play();
        if (p && p.catch) p.catch(function () { toast('In-app play nahi chala - "Phone player" dabao'); });
        rec.setStatus('Chal raha: ' + it.name);
        var ob = wrap.querySelector('#vOpen');
        if (ob) ob.onclick = function () { var r = (B && B.openFile) ? String(B.openFile(it.path)) : 'browser'; if (r !== 'ok' && r !== 'browser') toast(r); };
      }
      function render() {
        var items = mediaList(['.mp4', '.mkv', '.webm', '.avi', '.3gp', '.mov']);
        wrap.innerHTML = '<button id="vOpen" class="tbtn" style="align-self:flex-start;padding:7px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.16);background:transparent;color:inherit;font-size:11.5px">Phone ke player me kholo</button>';
        if (!items.length) {
          var d = el('div');
          emptyNote(d, 'Koi video nahi mili (Movies / Download / DCIM). Files window se video file kholo to bhi yahin chalti hai.');
          wrap.appendChild(d);
          rec.setStatus('0 videos');
          return;
        }
        items.slice(0, 60).forEach(function (it) {
          var row = el('div', 'frow');
          row.innerHTML = '<div class="ic">' + ico('video') + '</div><div class="nm">' + esc(it.name) + '</div><div class="mt">' + fmtSize(it.size || 0) + '</div>';
          row.onclick = function () { play(it); };
          wrap.appendChild(row);
        });
        rec.setStatus(items.length + ' videos - tap karke chalao');
      }
      rec.app = { arg: function () { render(); }, onKey: function () { return false; } };
      render();
      return rec;
    }
  };

  APPS.music = {
    title: 'Music',
    open: function () {
      var rec = makeWindow({
        title: 'Music', w: 400, h: 420,
        menu: [
          { label: 'File', items: [{ l: 'Refresh', fn: function () { render(); } }, { l: 'Band karo', fn: function () { closeWin(rec); } }] },
          { label: 'Help', items: [{ l: 'Madad', fn: function () { openApp('help'); } }] }
        ],
        toolbar: [{ icon: 'music', label: 'Refresh', fn: function () { render(); } }, { icon: 'folder', label: 'Files', fn: function () { openApp('files'); } }],
        status: 'Music'
      });
      var wrap = el('div');
      wrap.style.cssText = 'padding:8px;display:flex;flex-direction:column;gap:8px';
      rec.body.appendChild(wrap);
      function render() {
        var items = mediaList(['.mp3', '.m4a', '.ogg', '.wav', '.opus'], ['/sdcard/Music', '/sdcard/Download', '/sdcard/DCIM', '/sdcard/Pictures']);
        wrap.innerHTML = '';
        var au = document.createElement('audio');
        au.controls = true; au.style.cssText = 'width:100%';
        wrap.appendChild(au);
        if (!items.length) {
          var d = el('div');
          emptyNote(d, 'Koi gaana nahi mila (Music / Download me mp3 rakho). Phone ke music app se bhi chala sakte ho.');
          wrap.appendChild(d);
          rec.setStatus('0 gaane');
          return;
        }
        items.slice(0, 80).forEach(function (it) {
          var row = el('div', 'frow');
          row.innerHTML = '<div class="ic">' + ico('music') + '</div><div class="nm">' + esc(it.name) + '</div><div class="mt">' + fmtSize(it.size || 0) + '</div>';
          row.onclick = function () {
            au.src = furl(it.path);
            var p = au.play();
            if (p && p.catch) p.catch(function () { toast('In-app play nahi chala'); });
            rec.setStatus('Chal raha: ' + it.name);
          };
          wrap.appendChild(row);
        });
        rec.setStatus(items.length + ' gaane - tap karke chalao');
      }
      rec.app = { arg: function () { render(); }, onKey: function () { return false; } };
      render();
      return rec;
    }
  };

  APPS.camera = {
    title: 'Camera',
    open: function () {
      var rec = makeWindow({
        title: 'Camera', w: 360, h: 360,
        menu: [
          { label: 'File', items: [{ l: 'Photo kheencho', fn: function () { shoot(); } }, { l: 'Band karo', fn: function () { closeWin(rec); } }] },
          { label: 'Help', items: [{ l: 'Madad', fn: function () { openApp('help'); } }] }
        ],
        toolbar: [{ icon: 'camera', label: 'Photo kheencho', fn: function () { shoot(); } }, { icon: 'photo', label: 'Photos', fn: function () { openApp('photos'); } }],
        status: 'Camera'
      });
      var wrap = el('div');
      wrap.style.cssText = 'padding:12px;display:flex;flex-direction:column;gap:10px';
      wrap.innerHTML = '<div style="opacity:.8;font-size:12px;line-height:1.5">Photo phone ke camera app se khinchti hai aur <b>/sdcard/DCIM/ZamaDesktop</b> me save hoti hai. Camera app khulne par shutter dabana hoga.</div>' +
        '<button id="shootBtn" style="padding:13px;border-radius:11px;border:0;background:linear-gradient(135deg,#4f7cff,#6d5cf6);color:#fff;font-weight:700;font-size:13px">Photo kheencho</button>' +
        '<div id="camOut" style="font-size:11.5px;opacity:.75;word-break:break-all">Abhi koi photo nahi</div>';
      rec.body.appendChild(wrap);
      function shoot() {
        if (!(B && B.takePhoto)) { toast('Camera sirf app me chalta hai'); return; }
        var p = String(B.takePhoto() || '');
        var out = wrap.querySelector('#camOut');
        if (p.indexOf('error') === 0) { out.textContent = 'Camera nahi khula: ' + p; toast('Camera nahi khula'); return; }
        out.innerHTML = 'Save hoga: ' + esc(p) + '<br><br><button id="openShot" style="padding:8px 11px;border-radius:8px;border:1px solid rgba(255,255,255,.18);background:transparent;color:inherit">Photo kholo</button>';
        var ob = out.querySelector('#openShot');
        if (ob) ob.onclick = function () { var r = String(B.openFile(p) || ''); if (r !== 'ok') toast(r); };
        rec.setStatus('Camera khula - shutter dabao');
      }
      wrap.querySelector('#shootBtn').onclick = shoot;
      rec.app = { onKey: function () { return false; } };
      return rec;
    }
  };

  APPS.clock = {
    title: 'Clock',
    open: function () {
      var rec = makeWindow({
        title: 'Clock', w: 360, h: 320,
        menu: [
          { label: 'File', items: [{ l: 'Band karo', fn: function () { closeWin(rec); } }] },
          { label: 'View', items: [{ l: 'Timer 5 min', fn: function () { startTimer(300); } }, { l: 'Stopwatch reset', fn: function () { swMs = 0; swRun = false; paint(); } }] },
          { label: 'Help', items: [{ l: 'Iska guide', fn: function () { openApp('guide', 'drag'); } }, { l: 'Madad', fn: function () { openApp('help'); } }] }
        ],
        status: 'Ghadi - timer, stopwatch, alarm'
      });
      var wrap = el('div', 'clockwrap');
      wrap.innerHTML =
        '<div class="clockbig" id="bigClock">--:--:--</div>' +
        '<div class="clockrow"><input id="tmMin" type="number" min="1" max="180" value="5" title="minutes">' +
        '<button class="b1" id="tmStart">Timer</button><button class="b2" id="tmStop">Roko</button>' +
        '<span class="val" id="tmShow">00:00</span></div>' +
        '<div class="clockrow"><button class="b3" id="swBtn">Stopwatch</button><button class="b2" id="swRst">Reset</button>' +
        '<span class="val" id="swShow">0.0 s</span></div>' +
        '<div class="clockrow"><input id="alH" type="number" min="0" max="23" value="7" title="hour">' +
        '<input id="alM" type="number" min="0" max="59" value="30" title="minute">' +
        '<button class="b4" id="alBtn">Alarm lagao</button></div>';
      rec.body.appendChild(wrap);
      var timerLeft = 0, timerOn = false, swMs = 0, swRun = false, swLast = 0;
      function beep() {
        try {
          var AC = window.AudioContext || window.webkitAudioContext;
          var ac = new AC(); var o = ac.createOscillator(); var g = ac.createGain();
          o.frequency.value = 880; o.connect(g); g.connect(ac.destination); g.gain.value = 0.08;
          o.start(); setTimeout(function () { o.stop(); ac.close(); }, 700);
        } catch (e) { }
      }
      function startTimer(sec) {
        timerLeft = sec || Math.max(60, (Number(wrap.querySelector('#tmMin').value) || 5) * 60);
        timerOn = true; rec.setStatus('Timer chal raha hai'); logLine('clock: timer start ' + timerLeft + 's');
      }
      function paint() {
        wrap.querySelector('#bigClock').textContent = new Date().toLocaleTimeString();
        var m = Math.floor(timerLeft / 60), s2 = timerLeft % 60;
        wrap.querySelector('#tmShow').textContent = (m < 10 ? '0' : '') + m + ':' + (s2 < 10 ? '0' : '') + s2;
        wrap.querySelector('#swShow').textContent = (swMs / 1000).toFixed(1) + ' s';
      }
      wrap.querySelector('#tmStart').onclick = function () { startTimer(); };
      wrap.querySelector('#tmStop').onclick = function () { timerOn = false; rec.setStatus('Timer roka'); };
      wrap.querySelector('#swBtn').onclick = function () {
        swRun = !swRun; swLast = Date.now(); this.textContent = swRun ? 'Roko' : 'Stopwatch';
      };
      wrap.querySelector('#swRst').onclick = function () { swMs = 0; swRun = false; wrap.querySelector('#swBtn').textContent = 'Stopwatch'; paint(); };
      function setAlarm() {
        var h = Number(wrap.querySelector('#alH').value), mi = Number(wrap.querySelector('#alM').value);
        if (!(B && B.setAlarm)) { toast('Alarm sirf app me chalta hai'); return; }
        var ok = B.setAlarm(h, mi);
        logLine('clock: alarm ' + h + ':' + mi + ' -> ' + (ok ? 'intent ok' : 'intent fail'));
        toast(ok ? ('Alarm ' + h + ':' + (mi < 10 ? '0' : '') + mi + ' set') : 'Alarm app nahi mila');
      }
      wrap.querySelector('#alBtn').onclick = setAlarm;
      var iv = setInterval(function () {
        if (timerOn && timerLeft > 0) { timerLeft--; if (timerLeft === 0) { timerOn = false; beep(); toast('Timer poora hua'); logLine('clock: timer done'); } }
        if (swRun) { var n = Date.now(); swMs += n - swLast; swLast = n; }
        paint();
      }, 1000);
      rec.app = { onClose: function () { clearInterval(iv); }, onKey: function () { return false; } };
      paint();
      return rec;
    }
  };

  APPS.weather = {
    title: 'Weather',
    open: function (city) {
      var rec = makeWindow({
        title: 'Weather', w: 380, h: 400,
        menu: [
          { label: 'File', items: [{ l: 'Refresh', fn: function () { load(input.value || 'Akbarpur'); } }, { l: 'Band karo', fn: function () { closeWin(rec); } }] },
          { label: 'Help', items: [{ l: 'Madad', fn: function () { openApp('help'); } }] }
        ],
        toolbar: [{ icon: 'weather', label: 'Refresh', fn: function () { load(input.value || 'Akbarpur'); } }],
        status: 'Weather - net chahiye'
      });
      var wrap = el('div');
      wrap.style.cssText = 'padding:12px;display:flex;flex-direction:column;gap:10px;font-size:12.5px';
      wrap.innerHTML = '<div style="display:flex;gap:8px"><input id="wCity" placeholder="Sheher ka naam (Akbarpur)" style="flex:1;background:rgba(0,0,0,.25);border:1px solid rgba(255,255,255,.14);border-radius:9px;padding:9px;color:inherit" value="' + esc(city || 'Akbarpur') + '">' +
        '<button id="wGo" style="padding:9px 13px;border-radius:9px;border:0;background:#4f7cff;color:#fff;font-weight:700">Dekho</button></div>' +
        '<div id="wOut" style="opacity:.8">Sheher likho aur "Dekho" dabao. Net chahiye (open-meteo.com).</div>';
      rec.body.appendChild(wrap);
      var input = wrap.querySelector('#wCity'), out = wrap.querySelector('#wOut');
      var CODES = { 0: 'Saaf aasman', 1: 'Lagbhag saaf', 2: 'Thodi badal', 3: 'Badal', 45: 'Kohra', 48: 'Kohra', 51: 'Halki boond', 53: 'Boond', 55: 'Tez boond', 61: 'Halki barish', 63: 'Barish', 65: 'Tez barish', 71: 'Halki barf', 73: 'Barf', 75: 'Tez barf', 80: 'Barish ke chhinte', 81: 'Barish', 82: 'Tez barish', 95: 'Toofan', 96: 'Ole ke saath toofan', 99: 'Bada toofan' };
      function load(name) {
        out.textContent = 'Dekh raha hoon...';
        rec.setStatus('Weather load ho raha hai');
        var done = false;
        var guard = setTimeout(function () {
          if (done) return;
          done = true;
          out.innerHTML = 'Jawab nahi aaya (net nahi ya block). WiFi/data on karke "Dekho" dobara dabao.';
          rec.setStatus('Net nahi - jawab nahi aaya');
        }, 9000);
        fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&name=' + encodeURIComponent(name))
          .then(function (r) { return r.json(); })
          .then(function (g) {
            if (!g.results || !g.results.length) { out.textContent = 'Ye sheher nahi mila: ' + name; rec.setStatus('Sheher nahi mila'); return; }
            var c = g.results[0];
            return fetch('https://api.open-meteo.com/v1/forecast?latitude=' + c.latitude + '&longitude=' + c.longitude +
              '&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min&forecast_days=3&timezone=auto')
              .then(function (r) { return r.json(); })
              .then(function (w) {
                var cur = w.current || {}, dd = w.daily || {};
                var cond = CODES[cur.weather_code] || ('code ' + cur.weather_code);
                out.innerHTML = '<div style="font-size:30px;font-weight:800">' + Math.round(cur.temperature_2m) + '&deg;C</div>' +
                  '<div style="margin-top:2px">' + esc(c.name) + (c.admin1 ? ', ' + esc(c.admin1) : '') + ' - ' + esc(cond) + '</div>' +
                  '<div style="margin-top:8px;opacity:.85">Hawa ' + Math.round(cur.wind_speed_10m) + ' km/h - nami ' + Math.round(cur.relative_humidity_2m) + '%</div>' +
                  ((dd.time || []).length ? '<div style="margin-top:10px;opacity:.85">' + dd.time.map(function (t, i) {
                    return esc(t.slice(5)) + ': ' + Math.round(dd.temperature_2m_min[i]) + '&deg; / ' + Math.round(dd.temperature_2m_max[i]) + '&deg;';
                  }).join('<br>') + '</div>' : '');
                done = true; clearTimeout(guard);
                rec.setStatus(c.name + ' - ' + Math.round(cur.temperature_2m) + 'C, ' + cond);
              });
          })
          .catch(function () {
            done = true; clearTimeout(guard);
            out.innerHTML = 'Net nahi hai ya request block hui. WiFi/mobile data on karke "Dekho" dobara dabao.<br><br><span style="opacity:.7">(bina net mausam nahi aa sakta)</span>';
            rec.setStatus('Net nahi - weather nahi aaya');
          });
      }
      wrap.querySelector('#wGo').onclick = function () { load(input.value.trim() || 'Akbarpur'); };
      rec.app = { arg: function (c) { if (c) { input.value = c; load(c); } }, onKey: function () { return false; } };
      load(city || 'Akbarpur');
      return rec;
    }
  };

  /* ---------------- Guide: animated tutorials (v0.7) ---------------- */
  var GUIDE_MAP = { files: 'files', editor: 'editor', terminal: 'terminal', linux: 'linux', log: 'log', store: 'apps',
    settings: 'settings', help: 'drag', photos: 'files', video: 'files', music: 'files', camera: 'files', clock: 'drag', weather: 'drag' };

  function sc(inner) { return '<svg viewBox="0 0 200 110" class="scene" preserveAspectRatio="xMidYMid meet">' + inner + '</svg>'; }
  var TOURS = [
    { id: 'drag', t: 'Window ko drag karo', d: 'Title bar (upar ki patti) pakad ke ungli chalao - window wahan chali jayegi. Chhodne par naya jagah set ho jata hai.',
      svg: sc('<rect x="24" y="18" width="112" height="60" rx="6" class="sc-win g-anim" style="animation-name:gDrag"/>' +
        '<rect x="24" y="18" width="112" height="15" rx="6" class="sc-bar g-anim" style="animation-name:gDrag"/>' +
        '<circle cx="30" cy="25" r="3.2" class="sc-fill g-anim" style="animation-name:gDrag"/>' +
        '<circle cx="62" cy="62" r="9" fill="#dbe7ff" opacity=".85" class="g-anim" style="animation-name:gDrag"/>') },
    { id: 'snap', t: 'Snap: aadha / poora screen', d: 'Window ko left kinare tak le jao to aadha left, right kinare tak le jao to aadha right, upar le jao to poori screen.',
      svg: sc('<rect x="14" y="20" width="86" height="64" rx="5" fill="none" stroke="#3b5070" stroke-dasharray="4 3"/>' +
        '<rect x="100" y="20" width="86" height="64" rx="5" fill="none" stroke="#3b5070" stroke-dasharray="4 3"/>' +
        '<rect x="52" y="30" width="96" height="46" rx="6" class="sc-win g-anim" style="animation-name:gSnap"/>' +
        '<rect x="52" y="30" width="96" height="12" rx="6" class="sc-bar g-anim" style="animation-name:gSnap"/>') },
    { id: 'menu', t: 'Right-click / lamba dabao', d: 'Kisi cheez par ungli 0.5 second dabaye rakho (ya mouse se right-click) - uski menu khulti hai: rename, delete, copy.',
      svg: sc('<rect x="18" y="22" width="120" height="66" rx="7" class="sc-win"/>' +
        '<rect x="18" y="22" width="120" height="15" rx="7" class="sc-bar"/>' +
        '<rect x="60" y="44" width="96" height="52" rx="7" fill="#0d1726" stroke="#4f7cff" class="g-anim" style="animation-name:gMenu"/>' +
        '<rect x="68" y="53" width="62" height="6" rx="3" class="sc-fg g-anim" style="animation-name:gMenu"/>' +
        '<rect x="68" y="65" width="50" height="6" rx="3" class="sc-mut g-anim" style="animation-name:gMenu"/>' +
        '<rect x="68" y="77" width="56" height="6" rx="3" class="sc-mut g-anim" style="animation-name:gMenu"/>' +
        '<circle cx="46" cy="70" r="8" fill="#dbe7ff" opacity=".8" class="g-anim" style="animation-name:gTap"/>') },
    { id: 'keyboard', t: 'Keyboard sirf zarurat par', d: 'Taskbar ke ⌨ button se keyboard khulta hai, bahar tap karne par chhup jata hai. Terminal me type karne ke liye yahi use karo.',
      svg: sc('<rect x="20" y="14" width="160" height="52" rx="7" class="sc-win"/>' +
        '<rect x="20" y="14" width="160" height="13" rx="7" class="sc-bar"/>' +
        '<rect x="30" y="34" width="140" height="5" rx="2.5" class="sc-mut"/>' +
        '<rect x="30" y="45" width="90" height="5" rx="2.5" class="sc-mut"/>' +
        '<g class="g-anim" style="animation-name:gKeys">' +
        '<rect x="18" y="72" width="26" height="20" rx="4" class="sc-key"/><rect x="48" y="72" width="26" height="20" rx="4" class="sc-key"/>' +
        '<rect x="78" y="72" width="26" height="20" rx="4" class="sc-key"/><rect x="108" y="72" width="26" height="20" rx="4" class="sc-key"/>' +
        '<rect x="138" y="72" width="44" height="20" rx="4" class="sc-fill"/></g>') },
    { id: 'apps', t: 'App kholna aur band karna', d: 'Desktop icon par ek tap - window khul jati hai. Band karne ke liye upar right ✕. Taskbar me khuli window ka button bhi dikhta hai.',
      svg: sc('<rect x="18" y="26" width="34" height="34" rx="8" class="sc-key"/><rect x="26" y="38" width="18" height="10" rx="2" class="sc-fill"/>' +
        '<rect x="70" y="16" width="112" height="70" rx="7" class="sc-win g-anim" style="animation-name:gWinPop"/>' +
        '<rect x="70" y="16" width="112" height="14" rx="7" class="sc-bar g-anim" style="animation-name:gWinPop"/>' +
        '<circle cx="171" cy="23" r="5" fill="#ff8f8f" class="g-anim" style="animation-name:gWinPop"/>' +
        '<circle cx="34" cy="52" r="8" fill="#dbe7ff" opacity=".85" class="g-anim" style="animation-name:gTap"/>') },
    { id: 'files', t: 'Files: copy, rename, delete', d: 'File par lamba dabao: Copy (file doosre folder me chali jati hai), Naam badlo (F2 - naam wahin badal jata hai), Delete (file gayab). Phone tab me asli /sdcard dikhta hai.',
      svg: sc('<rect x="10" y="18" width="46" height="34" rx="5" fill="none" stroke="#3b5070"/><rect x="10" y="18" width="46" height="9" rx="4" class="sc-bar"/>' +
        '<rect x="144" y="18" width="46" height="34" rx="5" fill="none" stroke="#3b5070"/><rect x="144" y="18" width="46" height="9" rx="4" class="sc-bar"/>' +
        '<rect x="16" y="34" width="20" height="12" rx="2.5" class="sc-win"/>' +
        '<rect x="16" y="34" width="20" height="12" rx="2.5" class="sc-fill g-move"/>' +
        '<text x="10" y="64" font-size="7" fill="#8fa6c4">Download</text><text x="146" y="64" font-size="7" fill="#8fa6c4">Documents</text>' +
        '<rect x="26" y="76" width="34" height="14" rx="3" class="sc-win"/>' +
        '<text x="30" y="86" font-size="7" fill="#cfe0ff" class="g-name-old">photo.jpg</text>' +
        '<text x="30" y="86" font-size="7" fill="#9fe6b0" class="g-name-new">trip-2027.jpg</text>' +
        '<rect x="120" y="76" width="34" height="14" rx="3" class="sc-win"/>' +
        '<text x="124" y="86" font-size="7" fill="#cfe0ff" class="g-del">purani.txt</text>' +
        '<circle cx="152" cy="83" r="9" fill="#dbe7ff" opacity=".8" class="g-anim" style="animation-name:gTap"/>') },
    { id: 'linux', t: 'Linux install karna', d: 'Linux window kholo, "Install" dabao - Alpine (3.9 MB) download hoga, phir asli shell chalega: ls, cd, apk add nano.',
      svg: sc('<rect x="14" y="16" width="172" height="80" rx="8" class="sc-win"/>' +
        '<rect x="14" y="16" width="172" height="16" rx="8" class="sc-bar"/>' +
        '<rect x="24" y="44" width="152" height="10" rx="5" class="sc-key"/>' +
        '<rect x="24" y="44" width="96" height="10" rx="5" class="sc-fill g-anim" style="animation-name:gProg"/>' +
        '<g class="g-anim" style="animation-name:gFade"><rect x="24" y="64" width="70" height="6" rx="3" class="sc-fg"/>' +
        '<rect x="24" y="76" width="120" height="6" rx="3" class="sc-mut"/><rect x="24" y="86" width="96" height="6" rx="3" class="sc-mut"/></g>') },
    { id: 'log', t: 'Log nikalna (Madad)', d: 'Kuch bhi fail ho to Log window kholo - har line timestamp ke saath. "Copy" ya "Log save" dabao, phir log bhej do.',
      svg: sc('<rect x="14" y="14" width="172" height="84" rx="8" class="sc-win"/>' +
        '<rect x="14" y="14" width="172" height="16" rx="8" class="sc-bar"/>' +
        '<rect x="24" y="38" width="130" height="5" rx="2.5" class="sc-mut"/><rect x="24" y="50" width="150" height="5" rx="2.5" class="sc-mut"/>' +
        '<rect x="24" y="62" width="110" height="5" rx="2.5" class="sc-mut"/><rect x="24" y="74" width="140" height="5" rx="2.5" class="sc-mut"/>' +
        '<rect x="126" y="82" width="52" height="12" rx="6" class="sc-fill g-anim" style="animation-name:gBlink"/>') }
  ];

  APPS.guide = {
    title: 'Guide',
    open: function (focusId) {
      var rec = makeWindow({
        title: 'Guide', w: 430, h: 430, max: true,
        menu: [
          { label: 'File', items: [
            { l: 'Tour dobara chalao', fn: function () { startTour(true); } },
            { sep: true },
            { l: 'Band karo', fn: function () { closeWin(rec); } }
          ] },
          { label: 'View', items: [
            { l: 'Sab tutorials', fn: function () { list(); } },
            { l: 'Font bada', fn: function () { wrap.style.fontSize = '15px'; } },
            { l: 'Font chhota', fn: function () { wrap.style.fontSize = '12px'; } }
          ] },
          { label: 'Help', items: [
            { l: 'Madad', fn: function () { openApp('help'); } }
          ] }
        ],
        toolbar: [
          { icon: 'help', label: 'Tour', fn: function () { startTour(true); } },
          { icon: 'check', label: 'Sab dekho', fn: function () { list(); } }
        ],
        status: TOURS.length + ' tutorials - chhote animation'
      });
      var wrap = el('div', 'guide');
      rec.body.appendChild(wrap);

      function list() {
        wrap.className = 'guide';
        wrap.innerHTML = TOURS.map(function (t) {
          return '<div class="guiderow" data-id="' + t.id + '">' + t.svg +
            '<div class="tx"><div class="t">' + esc(t.t) + '</div><div class="d">' + esc(t.d) + '</div></div></div>';
        }).join('');
        wrap.querySelectorAll('.guiderow').forEach(function (c) {
          c.onclick = function () { big(c.getAttribute('data-id')); };
        });
        rec.setStatus(TOURS.length + ' tutorials - card par tap karke bada dekho');
      }
      function big(id) {
        var t = TOURS.filter(function (x) { return x.id === id; })[0];
        if (!t) { list(); return; }
        wrap.className = 'guidebig';
        wrap.innerHTML = '<button class="tbtn" id="gBack" style="padding:6px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.16);background:transparent;color:inherit;font-size:11.5px">‹ Sab tutorials</button>' +
          '<div class="t">' + esc(t.t) + '</div><div class="d">' + esc(t.d) + '</div>' + t.svg;
        wrap.querySelector('#gBack').onclick = list;
        rec.setStatus('Guide - ' + TOURS.length + ' tutorials');
      }
      rec.app = { arg: function (id) { if (id) big(id); else list(); } };
      if (focusId) big(focusId); else list();
      return rec;
    }
  };

  /* ---------------- first-run tour ---------------- */
  var TOUR_STEPS = [
    { sel: '#icons', t: 'Apps yahan se khulte hain', d: 'Desktop icon par ek tap karo - PC jaisi window khul jayegi. Taskbar me neeche uska button bhi aayega.' },
    { sel: '#startBtn', t: 'Start menu', d: 'Start dabao - sab apps ek jagah, upar search box. Guide bhi wahin se khulta hai.' },
    { sel: '#kbToggle', t: 'Keyboard button', d: 'Terminal me type karne ke liye ⌨ dabao. Bahar tap karne par keyboard khud chhup jata hai.' },
    { sel: '#winlayer', t: 'Lamba dabao = right-click', d: 'Desktop par 0.5 second dabaye rakho - naya folder, terminal, files ka menu khulta hai. Har window me bhi.' },
    { sel: '#cmdbar', t: 'Hinglish command bar', d: '"files dikhao", "terminal kholo" ya "ls -la" likho - seedha kaam ho jata hai. Na likhna ho to sab tap se bhi hota hai.' }
  ];
  var tourEl = null, tourIdx = 0;
  function startTour(force) {
    if (!force && localStorage.getItem('zd:tour') === 'done') return;
    closeDrop();
    if (tourEl) tourEl.remove();
    tourEl = el('div', 'tour on');
    tourEl.innerHTML = '<div class="spot" id="tspot"></div><div class="card">' +
      '<div class="st" id="tst">Step 1</div><div class="tt" id="ttt"></div><div class="dd" id="tdd"></div>' +
      '<div class="dots" id="tdots"></div>' +
      '<div class="row"><button id="tskip">Skip</button><button class="pri" id="tnext">Aage ›</button></div></div>';
    document.body.appendChild(tourEl);
    tourIdx = 0;
    tourEl.querySelector('#tskip').onclick = function () { endTour(); };
    tourEl.querySelector('#tnext').onclick = function () {
      tourIdx++;
      if (tourIdx >= TOUR_STEPS.length) { endTour(); return; }
      showStep();
    };
    logLine('tour: start (step 1/' + TOUR_STEPS.length + ')');
    showStep();
  }
  function showStep() {
    var st = TOUR_STEPS[tourIdx];
    var target = document.querySelector(st.sel);
    var spot = tourEl.querySelector('#tspot');
    if (target) {
      var r = target.getBoundingClientRect();
      spot.style.left = Math.max(2, r.left - 6) + 'px';
      spot.style.top = Math.max(2, r.top - 6) + 'px';
      spot.style.width = Math.max(30, r.width + 12) + 'px';
      spot.style.height = Math.max(24, r.height + 12) + 'px';
      spot.style.display = 'block';
    } else { spot.style.display = 'none'; }
    tourEl.querySelector('#tst').textContent = 'Step ' + (tourIdx + 1) + ' / ' + TOUR_STEPS.length;
    tourEl.querySelector('#ttt').textContent = st.t;
    tourEl.querySelector('#tdd').textContent = st.d;
    tourEl.querySelector('#tdots').innerHTML = TOUR_STEPS.map(function (_, i) { return '<i class="' + (i === tourIdx ? 'on' : '') + '"></i>'; }).join('');
    tourEl.querySelector('#tnext').textContent = tourIdx === TOUR_STEPS.length - 1 ? 'Samajh gaya ✓' : 'Aage ›';
  }
  function endTour() {
    if (tourEl) { tourEl.remove(); tourEl = null; }
    localStorage.setItem('zd:tour', 'done');
    logLine('tour: khatam (dobara nahi dikhega)');
  }

  /* ---------------- clock ---------------- */
  function tick() {
    var d = new Date();
    document.getElementById('clock').textContent =
      d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '  ' + d.toLocaleDateString([], { day: '2-digit', month: 'short' });
  }
  tick(); setInterval(tick, 15000);

  /* ---------------- boot ---------------- */
  applyTheme(localStorage.getItem('zd:theme') === 'light');
  setTimeout(function () { if (!tourEl) startTour(false); }, 1600);
  applyWallpaper(Number(localStorage.getItem('zd:wall') || 0));
  window.ZamaDesktop = { openApp: openApp, runCommand: runCommand, toast: toast, wins: wins };
  if (MOCK) { setTimeout(function () { openApp('files'); }, 300); }
})();
