/* 关系解忧工具书（电子书）· 渲染与交互（12 关系解忧工具书 / 13 翻页阅读器 两页共用） */
(function () {
  var D = window.EB_DATA || {};
  var SEC = D.sections || [];
  var BOOKS = D.books || [];
  var TAGS = D.tags || [];
  var PAGE = window.EB_PAGE || '';
  var STORE = 'xtt_ebook';
  /* 当前阅读的书：正文只有工具书（kind: main）有；其它书正文上线后同样按 bid 分桶存取 */
  var MAIN_ID = (function () {
    for (var i = 0; i < BOOKS.length; i++) { if (BOOKS[i].kind === 'main') { return BOOKS[i].id; } }
    return BOOKS.length ? BOOKS[0].id : 'toolbook';
  })();
  var BID = MAIN_ID; /* 13 阅读器当前书 id（默认工具书；?bid= 可指定） */

  var GLYPH = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    book: '<path d="M4 5.6c2.8-1 5.4-.6 8 1 2.6-1.6 5.2-2 8-1V18.6c-2.8-1-5.4-.6-8 1-2.6-1.6-5.2-2-8-1z"/><path d="M12 6.6V19.6"/>',
    list: '<path d="M9 7h11M9 12h11M9 17h11"/><circle cx="4.6" cy="7" r="1" fill="currentColor" stroke="none"/><circle cx="4.6" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="4.6" cy="17" r="1" fill="currentColor" stroke="none"/>',
    check: '<path d="M5 12.6l4.6 4.6L19 7.6"/>',
    chev: '<path d="M9 5l7 7-7 7"/>',
    lock: '<rect x="5.5" y="10.5" width="13" height="9" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    sparkle: '<path d="M10.6 3.6l1.8 5 5 1.8-5 1.8-1.8 5-1.8-5-5-1.8 5-1.8z" fill="currentColor" stroke="none"/><path d="M18.4 14.6l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" fill="currentColor" stroke="none"/>',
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
  /* 主题标签名（按 books[].topic 取 tags[].name） */
  function topicName(id) {
    for (var i = 0; i < TAGS.length; i++) { if (TAGS[i].id === id) { return TAGS[i].name; } }
    return '';
  }
  /* 书卡信息区：归属主题标签 chip（无 topic / 未命中则不显）+ 共 N 节（按章节数自动算，不限书状态都显） */
  function topicHtml(b) {
    var n = topicName(b && b.topic);
    return '<div class="erow">' +
      (n ? '<span class="etopic">' + esc(n) + '</span>' : '') +
      '<span class="esec">共 <b>' + SEC.length + '</b> 节</span>' +
      '</div>';
  }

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
  /* 每本书的状态单独分桶：bk[书 id] = { read: 已读节[], plays: 小互动选择, pos: 上次所在页 { s, pi },
     everDone: 是否曾读完（旧数据由 read 满推断）, rr: 当前重读轮 { read: 本轮已读节[], pos: 本轮所在页 } | null }
     （兼容旧版顶层 read / plays：视为工具书的，下次保存时迁到 bk 分桶） */
  function bkStore(bid) {
    bid = bid || BID;
    var s = loadState();
    if (s.bk && s.bk[bid] && typeof s.bk[bid] === 'object') { return s.bk[bid]; }
    if (bid === MAIN_ID && (s.read || s.plays)) { return { read: s.read || [], plays: s.plays || {} }; }
    return {};
  }
  function saveBk(bid, patch) {
    bid = bid || BID;
    var s = loadState();
    if (!s.bk || typeof s.bk !== 'object') { s.bk = {}; }
    var o = s.bk[bid] || bkStore(bid);
    var next = {};
    for (var k in o) { next[k] = o[k]; }
    for (var k2 in patch) { next[k2] = patch[k2]; }
    s.bk[bid] = next;
    delete s.read; delete s.plays;
    try { localStorage.setItem(STORE, JSON.stringify(s)); } catch (e) {}
  }
  function readList(bid) {
    var r = bkStore(bid).read;
    return r && r.length ? r.slice() : [];
  }
  function saveRead(list) { saveBk(BID, { read: list }); }
  function playMap(bid) {
    var p = bkStore(bid).plays;
    return p && typeof p === 'object' ? p : {};
  }
  function playSel(sid) {
    var v = playMap()[sid];
    return typeof v === 'number' ? v : -1;
  }
  /* 上次阅读位置（页级）：{ s: 节号, pi: 页内页序 } */
  function getPos(bid) {
    var p = bkStore(bid).pos;
    return p && typeof p.s === 'number' ? { s: p.s, pi: Math.max(0, Number(p.pi) || 0) } : null;
  }
  function savePos(s, pi) { saveBk(BID, { pos: { s: s, pi: pi } }); }
  /* 曾读完（保留「已阅毕」徽章与进度）；老数据无 everDone 时按已读满节推断 */
  function isEverDone(bid) {
    var o = bkStore(bid);
    return !!o.everDone || readList(bid).length >= (SEC.length || 1);
  }
  /* 当前重读轮（rr 存在且未完成）；没有 / 已结束返回 null */
  function roundOf(bid) {
    var r = bkStore(bid).rr;
    if (!r || typeof r !== 'object' || !r.pos || typeof r.pos.s !== 'number') { return null; }
    return {
      read: r.read && r.read.length ? r.read.slice() : [],
      pos: { s: r.pos.s, pi: Math.max(0, Number(r.pos.pi) || 0) }
    };
  }
  function byId(id) {
    for (var i = 0; i < SEC.length; i++) { if (SEC[i].id === id) { return SEC[i]; } }
    return null;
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

  /* ---------- 抽屉（目录） ---------- */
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
  /* ---------- 12 全部书（全部 / 我的 tabs）· 数据与状态 ---------- */
  function isPaid(b) { return (Number(b.price) || 0) > 0; }
  /* 可售的付费书：单价 > 0 且不是「新书预告」占位 */
  function isSold(b) { return isPaid(b) && b.kind !== 'coming'; }
  function boughtList() {
    var r = loadState().bought;
    return r && r.length ? r.slice() : [];
  }
  function isBought(id) { return boughtList().indexOf(id) >= 0; }
  /* 我的书架只放「我能看的」：免费书 + 已购书；新书预告不可购、不默认拥有 */
  function onShelf(b) { return !isPaid(b) || isBought(b.id); }
  /* 状态徽标四态：免费 / 未购买(¥X) / 已购买 / 预告 */
  function priceHtml(b) {
    if (!isPaid(b)) { return '<span class="eprice free">免费</span>'; }
    if (b.kind === 'coming') { return '<span class="eprice soon">预告</span>'; }
    if (isBought(b.id)) { return '<span class="eprice owned">已购买</span>'; }
    return '<span class="eprice paid">¥' + (Number(b.price) || 0) + '</span>';
  }
  function coverHtml(b) {
    var deco = b.cls === 'cov-blue' ? 'moon' : (b.cls === 'cov-orange' ? 'heart' : (b.cls === 'cov-plum' ? 'sparkle' : 'leaf'));
    /* 未购买的付费书在封面右下角挂锁；购买后锁消失 */
    var lock = isSold(b) && !isBought(b.id) ? '<span class="elock">' + ico('lock') + '</span>' : '';
    return '<div class="ecover ' + (b.cls || '') + '">' +
      '<div class="edeco">' + ico(deco) + '</div>' +
      '<div class="cn">' + esc(b.name) + '</div>' +
      '<div class="cs">' + esc(b.sub || '') + '</div>' + priceHtml(b) + lock +
      '</div>';
  }
  /* 购买弹层（原型模拟支付） */
  var buyId = '';
  var buyRefresh = null;
  var mainHref = 'reader.html'; /* 工具书阅读入口（all 页按 pos / 已读情况算好后写入） */
  var btnMain = '开始阅读'; /* 工具书按钮文案（随阅读四态变化：开始 / 继续 / 重新阅读） */
  function bookById(id) {
    for (var i = 0; i < BOOKS.length; i++) { if (BOOKS[i].id === id) { return BOOKS[i]; } }
    return null;
  }
  /* 打开一本书：正文书进阅读器；已购筹备中 / 新书预告给提示；未购付费书弹购买 */
  function openBook(id, nextSec) {
    var b = bookById(id);
    if (!b) { return; }
    if (b.kind === 'main') { location.href = mainHref; return; }
    if (b.kind === 'coming') { toast('新书筹备中，敬请期待'); return; }
    /* 已购付费书：正文未上线，原型演示共用工具书正文（进 13 阅读器） */
    if (isBought(id)) { location.href = mainHref; return; }
    if (isSold(b)) { openBuy(b); return; }
    toast('新书筹备中，敬请期待');
  }
  function openBuy(b) {
    buyId = b.id;
    $('#eBuyName').textContent = '《' + b.name + '》';
    $('#eBuySub').textContent = b.sub || '';
    $('#eBuyPrice').textContent = '¥' + (Number(b.price) || 0);
    var go = $('#eBuyGo');
    if (go) { go.textContent = '立即支付 ¥' + (Number(b.price) || 0); }
    $('#eBuyMask').classList.add('on');
    $('#eBuy').classList.add('on');
  }
  function closeBuy() {
    var m = $('#eBuyMask'), p = $('#eBuy');
    if (m) { m.classList.remove('on'); }
    if (p) { p.classList.remove('on'); }
  }
  function confirmBuy() {
    var b = bookById(buyId);
    if (!b) { return; }
    var arr = boughtList();
    if (arr.indexOf(buyId) < 0) { arr.push(buyId); }
    saveState({ bought: arr });
    closeBuy();
    if (buyRefresh) { buyRefresh(); }
    toast('购买成功 · 已加入我的书架');
  }

  /* ---------- 12 全部书（主题标签筛选） ---------- */
  function initAll() {
    var host = $('#eAllList');
    var tags = $('#eTags');
    var read = readList();
    var done = read.length;
    var nextSec = SEC.filter(function (s) { return read.indexOf(s.id) < 0; })[0] || SEC[0];
    var everDone = isEverDone();
    var rr = roundOf();
    var pos = getPos();
    /* 工具书按钮四态：重温中/已阅毕/品读中/待启卷 → 继续阅读/重新阅读/继续阅读/开始阅读 */
    var resumeHref;
    if (rr) {
      resumeHref = 'reader.html?s=' + rr.pos.s + '&pi=' + rr.pos.pi;
      btnMain = '继续阅读';
    } else if (everDone) {
      resumeHref = 'reader.html?reread=1';
      btnMain = '重新阅读';
    } else if (done > 0 || pos) {
      resumeHref = pos ? ('reader.html?s=' + pos.s + '&pi=' + pos.pi) : ('reader.html?s=' + nextSec.id);
      btnMain = '继续阅读';
    } else {
      resumeHref = 'reader.html?s=' + nextSec.id;
      btnMain = '开始阅读';
    }
    mainHref = resumeHref;

    /* 顶部主题标签栏：第一个固定「全部」，后接 tags[]；点标签按 topic 筛选 */
    var curTag = '';
    function renderTags() {
      if (!tags) { return; }
      var html = '<button type="button" class="etag on" data-tag="">全部</button>';
      html += TAGS.map(function (t) {
        return '<button type="button" class="etag" data-tag="' + t.id + '">' + esc(t.name) + '</button>';
      }).join('');
      tags.innerHTML = html;
    }
    function actHtml(b) {
      /* 工具书按钮文案跟阅读状态一致：开始阅读 / 继续阅读 / 重新阅读 */
      if (b.kind === 'main') { return '<button type="button" class="ebtn sm" data-go="' + b.id + '">' + btnMain + '</button>'; }
      if (!isPaid(b)) { return '<button type="button" class="ebtn sm" data-go="' + b.id + '">开始阅读</button>'; }
      if (b.kind === 'coming') { return '<button type="button" class="ebtn sm off" data-go="' + b.id + '">敬请期待</button>'; }
      if (isBought(b.id)) { return '<button type="button" class="ebtn sm" data-go="' + b.id + '">开始阅读</button>'; }
      return '<button type="button" class="ebtn sm" data-buy="' + b.id + '">立即购买 ¥' + (Number(b.price) || 0) + '</button>';
    }
    function rowHtml(b) {
      return '<div class="ebrow" data-bid="' + b.id + '">' +
        coverHtml(b) +
        '<div class="ebrow-info">' +
          '<div class="nm">' + esc(b.name) + '</div>' +
          topicHtml(b) +
          (b.sub ? '<div class="meta">' + esc(b.sub) + '</div>' : '') +
          (b.desc ? '<div class="sub">' + esc(b.desc) + '</div>' : '') +
          '<div class="act">' + actHtml(b) + '</div>' +
        '</div>' +
        '</div>';
    }
    function renderAll() {
      /* 按选中标签的 topic 筛选；「全部」不筛；该主题暂无书时给空态提示 */
      var list = curTag ? BOOKS.filter(function (b) { return b.topic === curTag; }) : BOOKS;
      if (!list.length) {
        host.innerHTML = '<div class="eempty">该主题下还没有书籍，敬请期待</div>';
        return;
      }
      host.innerHTML = list.map(rowHtml).join('');
    }
    renderTags();
    renderAll();
    buyRefresh = renderAll;
    if (tags) {
      tags.addEventListener('click', function (e) {
        var t = e.target.closest('.etag');
        if (!t) { return; }
        var name = t.getAttribute('data-tag');
        if (name === curTag) { return; }
        curTag = name;
        $$('.etag', tags).forEach(function (el) { el.classList.toggle('on', el === t); });
        host.scrollTop = 0;
        renderAll();
      });
    }
    host.addEventListener('click', function (e) {
      var buy = e.target.closest('[data-buy]');
      if (buy) {
        var b = bookById(buy.getAttribute('data-buy'));
        if (b) { openBuy(b); }
        return;
      }
      var go = e.target.closest('[data-go]');
      if (go) { openBook(go.getAttribute('data-go'), nextSec); }
    });
    var buyMask = $('#eBuyMask'), buyCancel = $('#eBuyCancel'), buyGo = $('#eBuyGo');
    if (buyMask) { buyMask.addEventListener('click', closeBuy); }
    if (buyCancel) { buyCancel.addEventListener('click', closeBuy); }
    if (buyGo) { buyGo.addEventListener('click', confirmBuy); }
    fillIcons();
  }

  /* ---------- 12 我的（书架）：免费 + 已购；所有书统一书卡、都带阅读进度 ---------- */
  function initMine() {
    var host = $('#eMineList');
    if (!host) { return; }
    var read = readList();
    var done = read.length;
    var nextSec = SEC.filter(function (s) { return read.indexOf(s.id) < 0; })[0] || SEC[0];
    var everDone = isEverDone();
    var rr = roundOf();
    var pos = getPos();
    /* 工具书按钮四态（与 12「全部」同口径） */
    var resumeHref;
    if (rr) {
      resumeHref = 'reader.html?s=' + rr.pos.s + '&pi=' + rr.pos.pi;
      btnMain = '继续阅读';
    } else if (everDone) {
      resumeHref = 'reader.html?reread=1';
      btnMain = '重新阅读';
    } else if (done > 0 || pos) {
      resumeHref = pos ? ('reader.html?s=' + pos.s + '&pi=' + pos.pi) : ('reader.html?s=' + nextSec.id);
      btnMain = '继续阅读';
    } else {
      resumeHref = 'reader.html?s=' + nextSec.id;
      btnMain = '开始阅读';
    }
    mainHref = resumeHref;
    function actHtml(b) {
      if (b.kind === 'main') { return '<button type="button" class="ebtn sm" data-go="' + b.id + '">' + btnMain + '</button>'; }
      if (!isPaid(b)) { return '<button type="button" class="ebtn sm" data-go="' + b.id + '">开始阅读</button>'; }
      if (b.kind === 'coming') { return '<button type="button" class="ebtn sm off" data-go="' + b.id + '">敬请期待</button>'; }
      if (isBought(b.id)) { return '<button type="button" class="ebtn sm" data-go="' + b.id + '">开始阅读</button>'; }
      return '<button type="button" class="ebtn sm" data-buy="' + b.id + '">立即购买 ¥' + (Number(b.price) || 0) + '</button>';
    }
    /* 统一书卡：书封 + 书名 + 主题标签 + meta + 阅读进度 + 按钮（所有书同一样式、都带进度） */
    function progOf(bid) {
      var d = readList(bid).length;
      var t = SEC.length;
      return { done: d, total: t, pct: t ? Math.round(d / t * 100) : 0 };
    }
    function rowMine(b) {
      var pg = progOf(b.id);
      return '<div class="ebrow" data-bid="' + b.id + '">' +
        coverHtml(b) +
        '<div class="ebrow-info">' +
          '<div class="nm">' + esc(b.name) + '</div>' +
          topicHtml(b) +
          (b.sub ? '<div class="meta">' + esc(b.sub) + '</div>' : '') +
          (b.desc ? '<div class="sub">' + esc(b.desc) + '</div>' : '') +
          '<div class="eprog"><div class="t"><span>阅读进度</span><span>已读完 <b>' + pg.done + '</b> / ' + pg.total + ' 节</span></div>' +
            '<div class="bar"><i style="width:' + pg.pct + '%"></i></div></div>' +
          '<div class="act">' + actHtml(b) + '</div>' +
        '</div>' +
        '</div>';
    }
    function renderMine() {
      host.innerHTML = BOOKS.filter(onShelf).map(rowMine).join('');
    }
    renderMine();
    buyRefresh = renderMine;
    host.addEventListener('click', function (e) {
      var buy = e.target.closest('[data-buy]');
      if (buy) {
        var b = bookById(buy.getAttribute('data-buy'));
        if (b) { openBuy(b); }
        return;
      }
      var go = e.target.closest('[data-go]');
      if (go) { openBook(go.getAttribute('data-go'), nextSec); }
    });
    var buyMask = $('#eBuyMask'), buyCancel = $('#eBuyCancel'), buyGo = $('#eBuyGo');
    if (buyMask) { buyMask.addEventListener('click', closeBuy); }
    if (buyCancel) { buyCancel.addEventListener('click', closeBuy); }
    if (buyGo) { buyGo.addEventListener('click', confirmBuy); }
    fillIcons();
  }

  /* ---------- 13 阅读器 ---------- */
  var FLAT = [];
  SEC.forEach(function (s) {
    s.pages.forEach(function (p, i) { FLAT.push({ s: s.id, pi: i, data: p }); });
  });

  var cur = 0, flipping = false;
  var ebook, eTitle, ePageno, eProg, eStat;
  var drag = { on: false, x: 0, y: 0, dx: 0, axis: '', moved: false, t: 0 };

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
  /* 小互动弹层：节末页悬浮图标点击后在居中弹层内展示（仅该节配了 play 才有） */
  function hasPlay(sec) { return !!(sec && sec.play && sec.play.opts && sec.play.opts.length); }
  function openPlay(sid) {
    var sec = byId(Number(sid));
    if (!hasPlay(sec)) { return; }
    var body = $('#ePlayBody'), mask = $('#ePlayMask'), box = $('#ePlayM');
    if (!body || !mask || !box) { return; }
    body.innerHTML = playInner(sec);
    fillIcons(body);
    mask.classList.add('on');
    box.classList.add('on');
  }
  function closePlay() {
    var mask = $('#ePlayMask'), box = $('#ePlayM');
    if (mask) { mask.classList.remove('on'); }
    if (box) { box.classList.remove('on'); }
  }
  function pageInner(idx) {
    var f = FLAT[idx], sec = byId(f.s), p = f.data;
    var foot = '<div class="epfoot"><span>' + esc(D.book.name) + '</span>' +
      '<span>' + (idx + 1) + ' / ' + FLAT.length + '</span></div>';
    var html = f.pi === 0
      ? '<div class="ek">第 ' + sec.id + ' 节</div><h2>' + esc(sec.title) + '</h2>'
      : '<div class="ek">第 ' + sec.id + ' 节 · ' + esc(sec.title) + '</div>';
    (p.ps || []).forEach(function (t) {
      html += '<p class="ep">' + esc(t) + '</p>';
    });
    if (isSecLast(idx)) {
      /* 不占位悬浮小图标：后台给该节配了互动（section.play）才显示，没配则不显示 */
      if (hasPlay(sec)) {
        html += '<button type="button" class="eplay-fab" data-play-open="' + sec.id + '" aria-label="小互动">' +
          ico('sparkle') + '</button>';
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
    /* 重读轮进行中：记录本轮当前位置（页级），返回列表显示「重温中 N / 12 页」 */
    var rrNow = roundOf();
    if (rrNow) {
      rrNow.pos = { s: FLAT[cur].s, pi: FLAT[cur].pi };
      saveBk(BID, { rr: rrNow });
    }
    savePos(FLAT[cur].s, FLAT[cur].pi);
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
  function flipNext() {
    if (flipping) { return; }
    if ($('#ePlayM.on')) { return; }
    if (cur >= FLAT.length - 1) { wobble('已经是最后一页了'); return; }
    commitNext();
  }
  function flipPrev() {
    if (flipping) { return; }
    if ($('#ePlayM.on')) { return; }
    if (cur <= 0) { wobble('已经是第一页了'); return; }
    commitPrev();
  }
  /* ---------- 翻页（轻点 / 拖动；原「长按划选摘录」已整体下线） ---------- */
  function markRead() {
    if (!isSecLast(cur)) { return; }
    var sid = FLAT[cur].s;
    var rr = roundOf();
    if (rr) {
      if (rr.read.indexOf(sid) < 0) { rr.read.push(sid); }
      if (rr.read.length >= SEC.length) {
        /* 重读再次读完：本轮结束，rr 清空，everDone 保留，卡片回「已阅毕 / 重新阅读」 */
        saveBk(BID, { rr: null, everDone: true });
      } else {
        saveBk(BID, { rr: rr, everDone: true });
      }
      return;
    }
    var read = readList();
    var changed = false;
    if (read.indexOf(sid) < 0) { read.push(sid); changed = true; }
    var full = read.length >= SEC.length;
    if (changed || full) {
      saveBk(BID, full ? { read: read, everDone: true } : { read: read });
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
    saveBk(BID, { plays: plays });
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
        '<span class="tx"><b>' + esc(s.title) + '</b><em>' + s.pages.length + ' 页' +
          (hasPlay(s) ? ' · 含 1 个小互动' : '') + '</em></span>' +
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
  function bindFlip() {
    ebook.addEventListener('pointerdown', function (e) {
      if (flipping) { return; }
      if (e.target.closest('button, a')) { return; }
      drag.on = true; drag.x = e.clientX; drag.y = e.clientY; drag.dx = 0;
      drag.axis = ''; drag.moved = false; drag.t = Date.now();
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag.on) { return; }
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.axis) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) { return; }
        drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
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
      setTimeout(function () { drag.moved = false; }, 80);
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
      setTimeout(function () { drag.moved = false; }, 80);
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
      var fab = e.target.closest('[data-play-open]');
      if (fab) { openPlay(fab.getAttribute('data-play-open')); return; }
      var r = ebook.getBoundingClientRect();
      var x = e.clientX - r.left;
      if (x > r.width * 0.5) { flipNext(); } else { flipPrev(); }
    });
  }
  function bindTools() {
    $('#eToc').addEventListener('click', function () {
      var list = $('#eSheetList');
      openSheet('目录', tocHtml());
      fillIcons(list);
    });
    $('#eSheetList').addEventListener('click', function (e) {
      var row = e.target.closest('.elrow');
      if (!row) { return; }
      var sid = Number(row.getAttribute('data-sec'));
      if (!sid) { return; }
      closeSheet();
      jumpSec(sid);
    });
    bindSheet();
  }
  /* ---------- 阅读时长积分（每天累计读满 N 分钟得 1 积分，每天限 1 次） ---------- */
  var PT = D.point || { min: 10, gain: 1, demoMin: 1 };
  /* 原型演示用 demoMin（倒计时 1 分钟走满），否则按真实 min */
  function ptMin() { return Math.max(1, Number(PT.demoMin || PT.min) || 10); }
  function ptGoal() { return ptMin() * 60; }
  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function ptState() {
    var p = loadState().pt;
    if (!p || p.d !== todayKey()) {
      /* 跨天：昨天已发分（done）→ 清零，今天从 0 计时；昨天未发分 → 已读秒数顺延带入今天继续累计 */
      var carry = (p && !p.done) ? Math.min(ptGoal(), Math.max(0, Number(p.s) || 0)) : 0;
      return { d: todayKey(), s: carry, done: false };
    }
    return { d: p.d, s: Math.max(0, Number(p.s) || 0), done: !!p.done };
  }
  function drawPt(st) {
    if (!eStat) { return; }
    if (st.done) {
      eStat.classList.add('off');
      return;
    }
    eStat.classList.remove('off');
    var goal = ptGoal();
    var s = Math.min(goal, Math.max(0, Math.floor(st.s)));
    var left = goal - s;
    eStat.textContent = ('0' + Math.floor(left / 60)).slice(-2) + ':' + ('0' + (left % 60)).slice(-2) + '得积分';
  }
  var ptTimer = null;
  function stopPt() {
    if (ptTimer) { clearInterval(ptTimer); ptTimer = null; }
  }
  function openPt() {
    var m = $('#ePtM'), k = $('#ePtMask'), t = $('#ePtT');
    if (!m || !k) { return; }
    if (t) { t.textContent = '阅读满 ' + ptMin() + ' 分钟'; }
    k.classList.add('on');
    m.classList.add('on');
  }
  function closePt() {
    var m = $('#ePtM'), k = $('#ePtMask');
    if (m) { m.classList.remove('on'); }
    if (k) { k.classList.remove('on'); }
  }
  function ptTick() {
    var st = ptState();
    if (st.done) { drawPt(st); stopPt(); return; }
    st.s += 1;
    if (st.s >= ptGoal()) {
      st.s = ptGoal();
      st.done = true;
      saveState({ pt: st });
      drawPt(st);
      stopPt();
      openPt();
      return;
    }
    saveState({ pt: st });
    drawPt(st);
  }
  function startPt() {
    drawPt(ptState());
    stopPt();
    if (ptState().done || document.hidden) { return; }
    ptTimer = setInterval(ptTick, 1000);
  }

  function initReader() {
    ebook = $('#eBook'); eTitle = $('#eTitle'); ePageno = $('#ePageno'); eProg = $('#eProg'); eStat = $('#eStat');
    var bq = qs('bid');
    if (bq && bq === MAIN_ID) { BID = bq; }
    var sQ = Number(qs('s'));
    var piQ = qs('pi');
    if (qs('reread') === '1' && SEC.length) {
      /* 点「重新阅读」：开启新一轮重读（清空本轮重读进度；everDone 保留，卡片保持已阅毕） */
      saveBk(BID, { everDone: true, rr: { read: [], pos: { s: SEC[0].id, pi: 0 } } });
      cur = flatIndex(SEC[0].id, 0);
    } else if (sQ) {
      var sId = byId(sQ) ? sQ : firstUnread();
      var idxQ = flatIndex(sId, piQ === '' ? 0 : Math.max(0, Number(piQ) || 0));
      /* 页内页序超出该节页数时回落到该节第 1 页（flatIndex 未命中会返回 0） */
      if (!FLAT[idxQ] || FLAT[idxQ].s !== sId) { idxQ = flatIndex(sId, 0); }
      cur = idxQ;
    } else {
      /* 没带节号（直接打开阅读器 / 从书目页返回）：重温中按本轮 rr.pos 续，否则按上次停的那一页 */
      var rr0 = roundOf();
      var lastPos = rr0 ? rr0.pos : getPos();
      cur = (lastPos && byId(lastPos.s)) ? flatIndex(lastPos.s, lastPos.pi) : flatIndex(firstUnread(), 0);
    }
    ebook.innerHTML = '<div class="epage prev"></div><div class="epage next"></div><div class="epage cur"></div>';
    fillIcons();
    paint();
    startPt();
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { stopPt(); } else { startPt(); }
    });
    bindFlip();
    bindTools();
    /* 小互动弹层：点遮罩 / 右上关 / Esc 关闭；选项点击与正文内同一套 choosePlay */
    var pMask = $('#ePlayMask'), pX = $('#ePlayX'), pBody = $('#ePlayBody');
    if (pMask) { pMask.addEventListener('click', closePlay); }
    if (pX) { pX.addEventListener('click', closePlay); }
    if (pBody) {
      pBody.addEventListener('click', function (e) {
        var opt = e.target.closest('.eplay-opt');
        if (opt) { choosePlay(opt); }
      });
    }
    var ptMask = $('#ePtMask'), ptOk = $('#ePtOk');
    if (ptMask) { ptMask.addEventListener('click', closePt); }
    if (ptOk) { ptOk.addEventListener('click', closePt); }
    window.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { flipNext(); }
      else if (e.key === 'ArrowLeft') { flipPrev(); }
      else if (e.key === 'Escape') { closePt(); closePlay(); }
    });
  }

  function boot() {
    mountGlyphs();
    if (PAGE === 'all') { initAll(); }
    else if (PAGE === 'mine') { initMine(); }
    else if (PAGE === 'reader') { initReader(); }
  }
  boot();
})();
