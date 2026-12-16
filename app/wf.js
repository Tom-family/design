/* 心通通用户端 · 线框图 · 共享跳转脚本（每日打卡模块） */
(function () {
  var tag = document.currentScript || (function () {
    var a = document.getElementsByTagName('script');
    return a[a.length - 1];
  })();
  var BASE = tag.src.replace(/[^\/]*$/, '');

  // 通用跳转表：键为按钮 / 操作 / 导航文字，值为相对 app 目录的页面
  var M = {
    '__me__': 'mine/mine.html',
    '首页': 'home/home.html',
    '我的': 'mine/mine.html',
    '每日打卡': 'clockin/clockin.html',
    '打卡规则': 'clockin/clockin-rule.html',
    '活动规则': 'clockin/clockin-rule.html',
    '去打卡': 'clockin/clockin-audio.html',
    '听音频并打卡': 'clockin/clockin-audio.html',
    '复听': 'clockin/clockin-audio.html',
    '返回打卡页': 'clockin/clockin.html',
    '返回我的': 'mine/mine.html',
    '完成': 'clockin/clockin.html',
    '返回索引': 'index.html'
  };

  // 页面级覆盖：window.WF_PAGE = { '确定': 'clockin/clockin.html', ... }
  var P = window.WF_PAGE || {};
  for (var k in P) { M[k] = P[k]; }

  // 命中这些词的按钮给「未绘制」提示，避免误跳
  var TODO = ['课程', '咨询', '消息', '保存', '分享', '切换', '暂停', '播放', '拖动',
    '客服', '编辑资料', '设置', '搜索', '筛选', '返回上一页'];
  TODO.push('保存到相册');

  function label(el) {
    var c = el.cloneNode(true);
    var drop = c.querySelectorAll('.bdg');
    for (var i = 0; i < drop.length; i++) { drop[i].parentNode.removeChild(drop[i]); }
    return (c.textContent || '').replace(/[\s\u00a0]+/g, '').replace(/^[+＋]/, '').replace(/[›>→]+$/, '');
  }

  var timer = null;
  function toast(name) {
    var d = document.getElementById('toast');
    if (!d) {
      d = document.createElement('div');
      d.id = 'toast';
      document.body.appendChild(d);
    }
    d.textContent = '线框演示：「' + (name || '该操作') + '」不在本模块绘制范围';
    d.className = 'on';
    clearTimeout(timer);
    timer = setTimeout(function () { d.className = ''; }, 1800);
  }

  document.addEventListener('click', function (e) {
    // 1) 显式 data-go 优先
    var go = e.target.closest('[data-go]');
    if (go) {
      var v = go.getAttribute('data-go');
      if (v) { location.href = BASE + v; return; }
    }
    // 2) 返回箭头（兜底回「我的」，不再回首页——打卡入口在「我的」）
    var back = e.target.closest('.navbar .back');
    if (back) { location.href = BASE + (back.getAttribute('data-back') || 'mine/mine.html'); return; }
    // 2.5) 日历格（今天未打卡 / 错过日期）不跳页时给提示
    var cal = e.target.closest('.cd.miss, .cd.today');
    if (cal) { toast(label(cal) || '当月日历'); return; }
    // 2.5) 线框内的本地交互：收藏星标、分段切换（不跳页）
    var fav = e.target.closest('.rrow .fav');
    if (fav) {
      if ((fav.textContent || '').indexOf('—') >= 0) { return; }
      var on = fav.classList.toggle('on');
      for (var fi = 0; fi < fav.childNodes.length; fi++) {
        var fn = fav.childNodes[fi];
        if (fn.nodeType === 3 && /\S/.test(fn.nodeValue)) { fn.nodeValue = on ? '★' : '☆'; }
      }
      return;
    }
    var seg = e.target.closest('.rseg .s');
    if (seg) {
      var sibs = seg.parentNode.children;
      for (var si = 0; si < sibs.length; si++) { sibs[si].classList.remove('on'); }
      seg.classList.add('on');
      return;
    }
    // 3) 文字跳转 / 未绘制提示
    var el = e.target.closest('.pbtn, .tabbar .t, .navbar .act, .navbar .actl, .audio .go, .gcard .b, .gcard .ft .b, ' +
      '.more, .sheet-h .x, .sheet .x, .mask, .prow, .rrow, .rrow .fav, .rseg .s, .pop .pbtn, .rulelink, .revrow .b');
    if (!el) { return; }
    // 置灰 / 不可点按钮：既不跳页也不提示
    if (el.classList.contains('hold') || el.classList.contains('off') || el.classList.contains('demo')) { return; }
    var t = label(el);
    if (M[t]) { location.href = BASE + M[t]; return; }
    for (var i = 0; i < TODO.length; i++) {
      if (t.indexOf(TODO[i]) >= 0) { toast(t); return; }
    }
    toast(t);
  });
})();
