/* 解忧书屋（电子书）· 渲染与交互（shelf 书架 / reader 翻页阅读器 / done 全书彩蛋 三页共用） */
(function () {
  var D = window.EB_DATA || {};
  var SEC = D.sections || [];
  var BOOKS = D.books || [];
  var PAGE = window.EB_PAGE || '';
  var STORE = 'xtt_ebook';

  var GLYPH = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    book: '<path d="M4 5.6c2.8-1 5.4-.6 8 1 2.6-1.6 5.2-2 8-1V18.6c-2.8-1-5.4-.6-8 1-2.6-1.6-5.2-2-8-1z"/><path d="M12 6.6V19.6"/>',
    quote: '<path d="M9.6 7.4C6.5 8.6 4.8 10.7 4.8 13.4V17h4.5v-4.3H7.1c.1-1.4 1-2.4 2.5-3zM18.8 7.4c-3.1 1.2-4.8 3.3-4.8 6V17h4.5v-4.3h-2.2c.1-1.4 1-2.4 2.5-3z" fill="currentColor" stroke="none"/>',
    list: '<path d="M9 7h11M9 12h11M9 17h11"/><circle cx="4.6" cy="7" r="1" fill="currentColor" stroke="none"/><circle cx="4.6" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="4.6" cy="17" r="1" fill="currentColor" stroke="none"/>',
    check: '<path d="M5 12.6l4.6 4.6L19 7.6"/>',
    chev: '<path d="M9 5l7 7-7 7"/>',
    lock: '<rect x="5.5" y="10.5" width="13" height="9" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    sparkle: '<path d="M10.6 3.6l1.8 5 5 1.8-5 1.8-1.8 5-1.8-5-5-1.8 5-1.8z" fill="currentColor" stroke="none"/><path d="M18.4 14.6l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" fill="currentColor" stroke="none"/>',
    play: '<path d="M9 6.6v10.8l9-5.4z" fill="currentColor" stroke="none"/>',
    pause: '<rect x="7" y="6" width="3.4" height="12" rx="1" fill="currentColor" stroke="none"/><rect x="13.6" y="6" width="3.4" height="12" rx="1" fill="currentColor" stroke="none"/>',
    replay: '<path d="M18.6 12a6.6 6.6 0 1 1-1.9-4.7"/><path d="M18.6 4.6v3.9h-3.9"/>',
    moon: '<path d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1z"/>',
    leaf: '<path d="M5 19C4 12 8 6 19 5c1 9-4 14-11 13"/><path d="M5 19c3-4 7-6 11-8"/>',
    heart: '<path d="M12 20.5C7.2 17 4 13.9 4 10.3 4 7.5 6.1 5.5 8.7 5.5 10 5.5 11.2 6.1 12 7.1 12.8 6.1 14 5.5 15.3 5.5 17.9 5.5 20 7.5 20 10.3 20 13.9 16.8 17 12 20.5Z"/>',
    x: '<path d="M6.2 6.2l11.6 11.6M17.8 6.2L6.2 17.8"/>'
  };

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function qs(n) { try { return new URLSearchParams(location.search).get(n) || ''; } catch (e) { return ''; } }
  function ico(n) { return '<svg class="rg" aria-hidden="true"><use href="#ebg-' + n + '"/></svg>'; }

  function mountGlyphs() {
    if ($('#ebGlyphs')) { return; }
    var s = '<svg id="ebGlyphs" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true"><defs>';
    for (var k in GLYPH) { s += '<symbol id="ebg-' + k + '" viewBox="0 0 24 24">' + GLYPH[k] + '</symbol>'; }
    document.body.insertAdjacentHTML('afterbegin', s + '</defs></svg>');
  }
  function fillIcons(scope) {
    $$('[data-ic]', scope || document).forEach(function (el) {
      if (el.getAttribute('data-ic-done')) { return; }
      el.insertAdjacentHTML('afterbegin', ico(el.getAttribute('data-ic')));
      el.setAttribute('data-ic-done', '1');
    });
  }

  function loadState() {
    try { return JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveState(patch) {
    var s = loadState();
    for (var k in patch) { s[k] = patch[k]; }
    try { localStorage.setItem(STORE, JSON.stringify(s)); } catch (e) {}
  }
  function readList() {
    var r = loadState().read;
    return r && r.length ? r.slice() : [];
  }
  function exList() {
    var r = loadState().ex;
    return r && r.length ? r.slice() : [];
  }
  function playMap() {
    var p = loadState().plays;
    return p && typeof p === 'object' ? p : {};
  }
  function playSel(sid) {
    var v = playMap()[sid];
    return typeof v === 'number' ? v : -1;
  }
  function byId(id) {
    for (var i = 0; i < SEC.length; i++) { if (SEC[i].id === id) { return SEC[i]; } }
    return null;
  }
  function hasEx(sid, text) {
    var ex = exList();
    for (var i = 0; i < ex.length; i++) { if (ex[i].s === sid && ex[i].t === text) { return true; } }
    return false;
  }
  function syncExCount() {
    var n = exList().length;
    $$('#eExNum').forEach(function (el) { el.textContent = n; });
  }
  function dateStr() {
    var d = new Date();
    return ('0' + (d.getMonth() + 1)).slice(-2) + ' · ' + ('0' + d.getDate()).slice(-2);
  }

  var toastTimer = null;
  function toast(msg) {
    var d = document.getElementById('toast');
    if (!d) { d = document.createElement('div'); d.id = 'toast'; document.body.appendChild(d); }
    d.textContent = msg;
    d.className = 'on';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { d.className = ''; }, 1800);
  }

  /* ---------- 抽屉（目录 / 摘录） ---------- */
  function openSheet(title, html) {
    $('#eSheetT').textContent = title;
    $('#eSheetList').innerHTML = html;
    $('#eMask').classList.add('on');
    $('#eSheet').classList.add('on');
  }
  function closeSheet() {
    var m = $('#eMask'), s = $('#eSheet');
    if (m) { m.classList.remove('on'); }
    if (s) { s.classList.remove('on'); }
  }
  function bindSheet() {
    var mask = $('#eMask'), x = $('#eSheetX');
    if (mask) { mask.addEventListener('click', closeSheet); }
    if (x) { x.addEventListener('click', closeSheet); }
  }
  function exSheetHtml() {
    var ex = exList();
    if (!ex.length) {
      return '<div class="eempty"><div class="eempty-ic">' + ico('quote') + '</div>' +
        '读到喜欢的句子，<br>长按正文就能收藏到这里。</div>';
    }
    return ex.map(function (it, i) {
      var sec = byId(it.s) || SEC[0];
      return '<button type="button" class="elrow ex" data-ex="' + i + '">' +
        '<span class="qm">“</span>' +
        '<span class="tx"><b>' + esc(it.t) + '</b><em>第 ' + sec.id + ' 节 · ' + esc(sec.title) + '</em></span>' +
        '</button>';
    }).join('');
  }

  /* ---------- 12 书架 ---------- */
  function coverHtml(b) {
    var deco = b.cls === 'cov-blue' ? 'moon' : (b.cls === 'cov-orange' ? 'heart' : 'leaf');
    var lock = b.kind === 'locked' ? '<span class="elock">' + ico('lock') + '</span>' : '';
    return '<div class="ecover ' + (b.cls || '') + '">' +
      '<div class="ck">' + esc(b.tag || '') + '</div>' +
      '<div class="edeco">' + ico(deco) + '</div>' +
      '<div class="cn">' + esc(b.name) + '</div>' +
      '<div class="cs">' + esc(b.sub || '') + '</div>' + lock +
      '</div>';
  }

  function initShelf() {
    var read = readList();
    var total = SEC.length;
    var done = read.length;
    var nextSec = SEC.filter(function (s) { return read.indexOf(s.id) < 0; })[0] || SEC[0];
    var pct = total ? Math.round(done / total * 100) : 0;

    // 我的书架（横滑 3 本）
    var row = $('#eShelf');
    row.innerHTML = BOOKS.map(function (b) {
      var stt = b.kind === 'main'
        ? (done >= total ? '已读完' : (done ? '在读 · ' + done + '/' + total + ' 节' : '未开始'))
        : (b.kind === 'locked' ? '读完解锁' : '新书预告');
      return '<button type="button" class="ebk ' + b.kind + '" data-bk="' + b.id + '">' +
        coverHtml(b) +
        '<span class="nm">' + esc(b.name) + '</span>' +
        '<span class="st">' + stt + '</span>' +
        '</button>';
    }).join('');
    row.addEventListener('click', function (e) {
      var btn = e.target.closest('.ebk');
      if (!btn) { return; }
      var id = btn.getAttribute('data-bk');
      if (id === 'toolbook') { location.href = 'reader.html?s=' + nextSec.id; return; }
      if (id === 'sleep') { toast('读完《关系解忧工具书》后解锁'); return; }
      toast('新书筹备中，敬请期待');
    });

    // 本周在读
    var mainBook = BOOKS[0] || { name: D.book.name, cls: 'cov-green', tag: D.book.tag, sub: D.book.sub };
    $('#eHero').innerHTML =
      '<div class="ehero">' +
        '<div class="ehero-cov">' + coverHtml(mainBook) + '</div>' +
        '<div class="einfo">' +
          '<div class="ek">' + ico('sparkle') + '本周在读</div>' +
          '<h2>' + esc(D.book.name) + '</h2>' +
          '<p>6 个日常场景，把关系里的结慢慢解开。</p>' +
          '<div class="eprog">' +
            '<div class="t"><span>阅读进度</span><span>已读 <b>' + done + '</b> / ' + total + ' 节</span></div>' +
            '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
          '</div>' +
          '<a class="ebtn" href="reader.html?s=' + nextSec.id + '">' +
            (done >= total ? '重新阅读' : (done ? '继续阅读' : '开始阅读')) +
            '<span class="ar">' + ico('chev') + '</span></a>' +
        '</div>' +
      '</div>';

    // 今日一页
    var T = D.today || { sec: 1, quote: '', sub: '' };
    var today = $('#eToday');
    today.innerHTML =
      '<div class="etoday">' +
        '<div class="ek"><span class="eqi">“</span>今日一页<span class="ed">' + dateStr() + '</span></div>' +
        '<div class="q">' + esc(T.quote) + '</div>' +
        '<div class="s">' + esc(T.sub) + '</div>' +
        '<div class="go">来自 第 ' + T.sec + ' 节 · 读这一页<span class="ar">' + ico('chev') + '</span></div>' +
      '</div>';
    today.addEventListener('click', function () { location.href = 'reader.html?s=' + T.sec; });

    syncExCount();
    var exBtn = $('#eExBtn');
    if (exBtn) {
      exBtn.addEventListener('click', function () {
        openSheet('我的摘录', exSheetHtml());
      });
    }
    var list = $('#eSheetList');
    if (list) {
      list.addEventListener('click', function (e) {
        var r = e.target.closest('.elrow.ex');
        if (!r) { return; }
        var it = exList()[Number(r.getAttribute('data-ex'))];
        if (it) { location.href = 'reader.html?s=' + it.s; }
      });
    }
    bindSheet();
    fillIcons();
  }

  /* ---------- 13 阅读器 ---------- */
  var FLAT = [];
  SEC.forEach(function (s) {
    s.pages.forEach(function (p, i) { FLAT.push({ s: s.id, pi: i, data: p }); });
  });

  var cur = 0, flipping = false;
  var ebook, eTitle, ePageno, eProg;
  var drag = { on: false, x: 0, y: 0, dx: 0, axis: '', moved: false, t: 0 };
  var pressTimer = null;

  function flatIndex(sid, pi) {
    for (var i = 0; i < FLAT.length; i++) {
      if (FLAT[i].s === sid && FLAT[i].pi === (pi || 0)) { return i; }
    }
    return 0;
  }
  function firstUnread() {
    var read = readList();
    var s = SEC.filter(function (x) { return read.indexOf(x.id) < 0; })[0];
    return s ? s.id : SEC[0].id;
  }
  function isSecLast(idx) {
    return idx === FLAT.length - 1 || FLAT[idx + 1].s !== FLAT[idx].s;
  }
  function playInner(sec) {
    var pl = sec.play;
    if (!pl || !pl.opts || !pl.opts.length) { return ''; }
    var sel = playSel(sec.id);
    return '<div class="eplay" data-play="' + sec.id + '">' +
      '<div class="eplay-hd">' + ico('sparkle') + '小互动 · 选一选</div>' +
      '<div class="eplay-q">' + esc(pl.q) + '</div>' +
      '<div class="eplay-opts">' +
      pl.opts.map(function (o, i) {
        return '<button type="button" class="eplay-opt' + (sel === i ? ' on' : '') + '" data-opt="' + i + '">' +
          esc(o.t) + '</button>';
      }).join('') +
      '</div>' +
      '<div class="eplay-fb' + (sel >= 0 ? ' on' : '') + '">' +
        (sel >= 0 ? ico('check') + '<span>' + esc(pl.opts[sel].fb) + '</span>' : '') +
      '</div>' +
      '</div>';
  }
  function pageInner(idx) {
    var f = FLAT[idx], sec = byId(f.s), p = f.data;
    var foot = '<div class="epfoot"><span>解忧书屋 · ' + esc(D.book.name) + '</span>' +
      '<span>' + (idx + 1) + ' / ' + FLAT.length + '</span></div>';
    var html = f.pi === 0
      ? '<div class="ek">第 ' + sec.id + ' 节</div><h2>' + esc(sec.title) + '</h2>'
      : '<div class="ek">第 ' + sec.id + ' 节 · ' + esc(sec.title) + '</div>';
    (p.ps || []).forEach(function (t) {
      html += '<p class="ep' + (hasEx(sec.id, t) ? ' marked' : '') + '">' + esc(t) + '</p>';
    });
    if (isSecLast(idx)) {
      html += playInner(sec);
      if (idx === FLAT.length - 1) {
        html += '<div class="eegg-cta"><button type="button" class="ebtn" data-egg="1">' +
          ico('play') + '全书读完 · 看彩蛋视频<span class="ar">' + ico('chev') + '</span></button></div>';
      }
    }
    return html + foot;
  }
  function drawTop() {
    var f = FLAT[cur], sec = byId(f.s);
    if (eTitle) { eTitle.textContent = '第 ' + sec.id + ' 节 · ' + sec.title; }
    if (ePageno) { ePageno.textContent = (cur + 1) + ' / ' + FLAT.length; }
    if (eProg) { eProg.style.width = ((cur + 1) / FLAT.length * 100).toFixed(1) + '%'; }
  }
  function paint() {
    if (!ebook) { return; }
    var pc = $('.epage.prev', ebook), cc = $('.epage.cur', ebook), nc = $('.epage.next', ebook);
    ebook.classList.add('noanim');
    cc.innerHTML = pageInner(cur);
    cc.className = 'epage cur';
    cc.style.transform = ''; cc.style.opacity = '';
    if (cur > 0) {
      pc.innerHTML = pageInner(cur - 1);
      pc.className = 'epage prev';
      pc.style.display = ''; pc.style.transform = ''; pc.style.opacity = '';
    } else {
      pc.innerHTML = ''; pc.style.display = 'none';
      pc.className = 'epage prev';
    }
    if (cur < FLAT.length - 1) {
      nc.innerHTML = pageInner(cur + 1);
      nc.className = 'epage next';
      nc.style.display = ''; nc.style.transform = ''; nc.style.opacity = '';
    } else {
      nc.innerHTML = ''; nc.style.display = 'none';
      nc.className = 'epage next';
    }
    ebook.classList.toggle('atStart', cur === 0);
    ebook.classList.toggle('atEnd', cur === FLAT.length - 1);
    void ebook.offsetWidth;
    ebook.classList.remove('noanim');
    drawTop();
    markRead();
    syncExCount();
  }
  var wobTimer = null;
  function wobble(msg) {
    if (msg) {
      var tip = $('#eFlipTip');
      if (tip) {
        tip.textContent = msg;
        tip.classList.add('on');
        clearTimeout(wobTimer);
        wobTimer = setTimeout(function () { tip.classList.remove('on'); }, 1200);
      }
    }
    ebook.classList.remove('shake');
    void ebook.offsetWidth;
    ebook.classList.add('shake');
    setTimeout(function () { ebook.classList.remove('shake'); }, 320);
  }
  function commitNext() {
    if (flipping) { return; }
    var c = $('.epage.cur', ebook), n = $('.epage.next', ebook);
    if (!n || !n.innerHTML) { resetLayers(); return; }
    c.style.transform = '';
    c.style.opacity = '';
    c.classList.add('out');
    n.classList.add('settle');
    requestAnimationFrame(function () {
      n.style.transform = '';
      n.style.opacity = '';
    });
    flipping = true;
    setTimeout(function () { cur++; flipping = false; paint(); }, 450);
  }
  function commitPrev() {
    if (flipping) { return; }
    var c = $('.epage.cur', ebook), p = $('.epage.prev', ebook);
    if (!p || !p.innerHTML) { resetLayers(); return; }
    p.classList.add('in');
    p.style.transform = '';
    c.classList.add('settle');
    c.style.transform = '';
    c.style.opacity = '';
    flipping = true;
    setTimeout(function () { cur--; flipping = false; paint(); }, 450);
  }
  function resetLayers() {
    ['.epage.cur', '.epage.next', '.epage.prev'].forEach(function (sel) {
      var el = $(sel, ebook);
      if (el) { el.style.transform = ''; el.style.opacity = ''; }
    });
  }
  function goEgg() {
    if (flipping) { return; }
    location.href = 'done.html';
  }
  function flipNext() {
    if (flipping) { return; }
    if (cur >= FLAT.length - 1) { goEgg(); return; }
    commitNext();
  }
  function flipPrev() {
    if (flipping) { return; }
    if (cur <= 0) { wobble('已经是第一页了'); return; }
    commitPrev();
  }
  function toggleEx(el) {
    var sec = byId(FLAT[cur].s);
    var text = el.textContent;
    var ex = exList();
    var idx = -1;
    ex.forEach(function (it, i) { if (it.s === sec.id && it.t === text) { idx = i; } });
    if (idx >= 0) {
      ex.splice(idx, 1);
      el.classList.remove('marked');
      markTip('已取消收藏');
    } else {
      ex.push({ s: sec.id, t: text });
      el.classList.add('marked');
      markTip('已收藏到摘录');
    }
    saveState({ ex: ex });
    syncExCount();
  }
  var markTimer = null;
  function markTip(msg) {
    var d = $('#eMark');
    if (!d) { return; }
    d.innerHTML = ico('check') + msg;
    d.classList.add('on');
    clearTimeout(markTimer);
    markTimer = setTimeout(function () { d.classList.remove('on'); }, 1500);
  }
  function markRead() {
    if (!isSecLast(cur)) { return; }
    var sid = FLAT[cur].s;
    var read = readList();
    if (read.indexOf(sid) < 0) {
      read.push(sid);
      saveState({ read: read });
    }
  }
  function choosePlay(btn) {
    var box = btn.closest('.eplay');
    if (!box) { return; }
    var sid = Number(box.getAttribute('data-play'));
    var sec = byId(sid);
    var idx = Number(btn.getAttribute('data-opt'));
    if (!sec || !sec.play || !sec.play.opts[idx]) { return; }
    var plays = playMap();
    plays[sid] = idx;
    saveState({ plays: plays });
    $$('.eplay-opt', box).forEach(function (b) { b.classList.toggle('on', b === btn); });
    var fb = $('.eplay-fb', box);
    if (fb) {
      fb.innerHTML = ico('check') + '<span>' + esc(sec.play.opts[idx].fb) + '</span>';
      fb.classList.add('on');
    }
  }
  function tocHtml() {
    var read = readList();
    var curSec = FLAT[cur].s;
    return SEC.map(function (s) {
      var isRead = read.indexOf(s.id) >= 0;
      var isCur = s.id === curSec;
      var st = isCur ? '在读' : (isRead ? '已读' : '');
      var cls = isCur ? ' cur' : (isRead ? ' done' : '');
      return '<button type="button" class="elrow" data-sec="' + s.id + '">' +
        '<span class="no">0' + s.id + '</span>' +
        '<span class="tx"><b>' + esc(s.title) + '</b><em>' + s.pages.length + ' 页 · 含 1 个小互动</em></span>' +
        (st ? '<span class="st' + cls + '">' + st + '</span>' : '') +
        '</button>';
    }).join('');
  }
  function jumpSec(sid) {
    var target = flatIndex(sid, 0);
    if (target === cur) { return; }
    cur = target;
    paint();
  }
  var FS = ['fs-s', 'fs-m', 'fs-l'];
  var FSNAME = ['小', '中', '大'];
  function applyFont(n) {
    n = Math.max(0, Math.min(2, Number(n) || 0));
    FS.forEach(function (c) { ebook.classList.remove(c); });
    ebook.classList.add(FS[n]);
  }
  function cycleFont() {
    var st = loadState();
    var n = (st.fs == null ? 1 : st.fs) + 1;
    if (n > 2) { n = 0; }
    saveState({ fs: n });
    applyFont(n);
    toast('字号：' + FSNAME[n]);
  }
  function bindFlip() {
    ebook.addEventListener('pointerdown', function (e) {
      if (flipping) { return; }
      if (e.target.closest('button, a')) { return; }
      drag.on = true; drag.x = e.clientX; drag.y = e.clientY; drag.dx = 0;
      drag.axis = ''; drag.moved = false; drag.t = Date.now();
      /* 长按正文句子 → 划线摘录；轻点仍为翻页 */
      clearTimeout(pressTimer);
      var ep = e.target.closest('.ep');
      if (ep) {
        pressTimer = setTimeout(function () {
          if (!drag.on || drag.moved || drag.axis) { return; }
          drag.moved = true;
          toggleEx(ep);
        }, 420);
      }
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag.on) { return; }
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.axis) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) { return; }
        drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        clearTimeout(pressTimer);
        if (drag.axis !== 'x') { return; }
        if ((dx > 0 && cur === 0) || (dx < 0 && cur === FLAT.length - 1)) { drag.axis = 'y'; return; }
        $('.epage.cur', ebook).classList.add('dragging');
        $('.epage.next', ebook).classList.add('dragging');
        $('.epage.prev', ebook).classList.add('dragging');
      }
      if (drag.axis !== 'x') { return; }
      if (e.cancelable) { e.preventDefault(); }
      drag.moved = true; drag.dx = dx;
      var w = ebook.clientWidth || 375;
      var c = $('.epage.cur', ebook), n = $('.epage.next', ebook), p = $('.epage.prev', ebook);
      if (dx < 0) {
        var pr = Math.min(1, -dx / w);
        c.style.transform = 'translateX(' + dx + 'px)';
        if (n && n.innerHTML) {
          n.style.transform = 'translateX(' + (16 * (1 - pr)).toFixed(1) + 'px) scale(' +
            (0.975 + 0.025 * pr).toFixed(4) + ')';
          n.style.opacity = (0.5 + 0.5 * pr).toFixed(3);
        }
      } else {
        var pr2 = Math.min(1, dx / w);
        if (p && p.innerHTML) {
          p.style.transform = 'translateX(' + (-102 + 102 * pr2).toFixed(1) + '%)';
        }
        c.style.transform = 'translateX(' + (16 * pr2).toFixed(1) + 'px) scale(' +
          (1 - 0.025 * pr2).toFixed(4) + ')';
        c.style.opacity = (1 - 0.5 * pr2).toFixed(3);
      }
    });
    window.addEventListener('pointerup', function () {
      if (!drag.on) { return; }
      drag.on = false;
      clearTimeout(pressTimer);
      if (drag.axis === 'x' && drag.moved) {
        var w = ebook.clientWidth || 375;
        var passed = Math.abs(drag.dx) > w * 0.22 ||
          (Math.abs(drag.dx) > 26 && (Date.now() - drag.t) < 280);
        ['.epage.cur', '.epage.next', '.epage.prev'].forEach(function (sel) {
          var el = $(sel, ebook);
          if (el) { el.classList.remove('dragging'); }
        });
        if (passed && drag.dx < 0) { commitNext(); }
        else if (passed && drag.dx > 0) { commitPrev(); }
        else { resetLayers(); }
      }
    });
    window.addEventListener('pointercancel', function () {
      if (!drag.on) { return; }
      drag.on = false;
      clearTimeout(pressTimer);
      ['.epage.cur', '.epage.next', '.epage.prev'].forEach(function (sel) {
        var el = $(sel, ebook);
        if (el) { el.classList.remove('dragging'); }
      });
      resetLayers();
    });
    ebook.addEventListener('click', function (e) {
      if (drag.moved) { drag.moved = false; return; }
      var opt = e.target.closest('.eplay-opt');
      if (opt) { choosePlay(opt); return; }
      if (e.target.closest('[data-egg]')) { goEgg(); return; }
      var r = ebook.getBoundingClientRect();
      var x = e.clientX - r.left;
      if (x > r.width * 0.5) { flipNext(); } else { flipPrev(); }
    });
  }
  function bindTools() {
    $('#eToc').addEventListener('click', function () {
      var list = $('#eSheetList');
      list.setAttribute('data-mode', 'toc');
      openSheet('目录', tocHtml());
      fillIcons(list);
    });
    $('#eEx').addEventListener('click', function () {
      var list = $('#eSheetList');
      list.setAttribute('data-mode', 'ex');
      openSheet('我的摘录', exSheetHtml());
      fillIcons(list);
    });
    $('#eFs').addEventListener('click', cycleFont);
    $('#eSheetList').addEventListener('click', function (e) {
      var row = e.target.closest('.elrow');
      if (!row) { return; }
      var mode = this.getAttribute('data-mode');
      var sid = 0;
      if (mode === 'toc') { sid = Number(row.getAttribute('data-sec')); }
      else {
        var it = exList()[Number(row.getAttribute('data-ex'))];
        sid = it ? it.s : 0;
      }
      if (!sid) { return; }
      closeSheet();
      jumpSec(sid);
    });
    bindSheet();
  }
  function initReader() {
    ebook = $('#eBook'); eTitle = $('#eTitle'); ePageno = $('#ePageno'); eProg = $('#eProg');
    var st = loadState();
    applyFont(st.fs == null ? 1 : st.fs);
    var sId = Number(qs('s')) || firstUnread();
    if (!byId(sId)) { sId = SEC[0].id; }
    cur = flatIndex(sId, 0);
    ebook.innerHTML = '<div class="epage prev"></div><div class="epage next"></div><div class="epage cur"></div>';
    fillIcons();
    paint();
    bindFlip();
    bindTools();
    var tip = $('#eFlipTip');
    if (tip) {
      tip.classList.add('on');
      setTimeout(function () { tip.classList.remove('on'); }, 2600);
    }
    window.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { flipNext(); }
      else if (e.key === 'ArrowLeft') { flipPrev(); }
    });
  }

  /* ---------- 14 全书彩蛋 · 视频 ---------- */
  function initEgg() {
    var egg = D.egg || {};
    var dur = Math.max(1, Number(egg.dur) || 48);
    function fmt(s) {
      s = Math.max(0, Math.floor(s));
      return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
    }
    var subEl = $('#eEggSub'), lineEl = $('#eEggLine'), byEl = $('#eEggBy'),
      tagEl = $('#eEggTag'), timeEl = $('#eVideoTime'), titleEl = $('#eEggTitle');
    if (titleEl) { titleEl.textContent = '彩蛋 · ' + (egg.title || '给读完这本书的你'); }
    if (subEl) { subEl.textContent = egg.sub || ''; }
    if (lineEl) { lineEl.textContent = egg.line || ''; }
    if (byEl) { byEl.textContent = egg.by || ''; }
    if (tagEl) { tagEl.textContent = (egg.tag || '全书彩蛋') + ' · ' + fmt(dur); }

    var video = $('#eVideo'), prog = $('#eVideoProg'), playBtn = $('#ePlayBtn'), tipEl = $('#eVideoTip');
    var t = 0, timer = null, playing = false;
    if (playBtn) { playBtn.innerHTML = ico('play'); }
    function draw() {
      if (prog) { prog.style.width = (t / dur * 100).toFixed(1) + '%'; }
      if (timeEl) { timeEl.textContent = fmt(t) + ' / ' + fmt(dur); }
    }
    function stop(finished) {
      playing = false;
      clearInterval(timer); timer = null;
      if (!video) { return; }
      video.classList.remove('playing');
      if (playBtn) { playBtn.innerHTML = ico(finished ? 'replay' : 'play'); }
      if (finished) {
        video.classList.add('done');
        if (tipEl) { tipEl.textContent = '已看完 · 这本书读完了'; }
        saveState({ egg: true });
      } else if (tipEl) {
        tipEl.textContent = t > 0 ? '已暂停 · 点击继续播放' : (egg.hint || '点击播放');
      }
    }
    function start() {
      if (!video) { return; }
      if (t >= dur) { t = 0; }
      playing = true;
      video.classList.remove('done');
      video.classList.add('playing');
      if (playBtn) { playBtn.innerHTML = ico('pause'); }
      if (tipEl) { tipEl.textContent = '播放中…'; }
      clearInterval(timer);
      timer = setInterval(function () {
        t++;
        if (t >= dur) { t = dur; draw(); stop(true); return; }
        draw();
      }, 1000);
    }
    draw();
    if (video) {
      if (loadState().egg) {
        video.classList.add('done');
        if (playBtn) { playBtn.innerHTML = ico('replay'); }
        if (tipEl) { tipEl.textContent = '已看完 · 这本书读完了'; }
      } else if (tipEl) {
        tipEl.textContent = egg.hint || '点击播放';
      }
      video.addEventListener('click', function () {
        if (playing) { stop(false); } else { start(); }
      });
    }
    var reread = $('#eReread');
    if (reread) { reread.addEventListener('click', function () { location.href = 'reader.html?s=' + SEC[0].id; }); }
    var backShelf = $('#eBackShelf');
    if (backShelf) { backShelf.addEventListener('click', function () { location.href = 'shelf.html'; }); }
    fillIcons();
  }

  function boot() {
    mountGlyphs();
    if (PAGE === 'shelf') { initShelf(); }
    else if (PAGE === 'reader') { initReader(); }
    else if (PAGE === 'done') { initEgg(); }
  }
  boot();
})();
