/* 心通通后台管理系统 · 线框图 · 共享跳转脚本（每日打卡 / 关系维修站模块） */
(function () {
  var tag = document.currentScript || (function () {
    var a = document.getElementsByTagName('script');
    return a[a.length - 1];
  })();
  var BASE = tag.src.replace(/[^\/]*$/, '');

  // 通用跳转表：键为按钮 / 操作 / 导航文字，值为相对 web 目录的页面
  var M = {
    '__me__': 'clockin/audio.html',
    '每日打卡': 'clockin/audio.html',
    '音频配置': 'clockin/audio.html',
    '打卡模板': 'clockin/share-tpl.html',
    '打卡分享记录': 'clockin/share-audit.html',
    '打卡记录': 'clockin/record.html',
    '积分活动配置': 'clockin/point-act.html',
    '新增打卡内容': 'clockin/audio-form.html',
    '新增默认文案': 'clockin/share-tpl-form.html',
    '分享配置': 'clockin/share.html',
    '补发': 'clockin/record-send.html',
    '补发积分': 'clockin/record-send.html',
    '关系维修站': 'repair/dir.html',
    '方向配置': 'repair/dir.html',
    '话题配置': 'repair/topic.html',
    '方案包配置': 'repair/plan.html',
    '返回索引': 'index.html'
  };

  // 页面级覆盖：window.WF_PAGE = { '查看': 'clockin/audio-form.html', ... }
  var P = window.WF_PAGE || {};
  for (var k in P) { M[k] = P[k]; }

  var TODO = ['查询', '重置', '搜索', '删除', '播放', '试听', '上传', '保存', '筛选', '排序',
    '导出', '下载', '批量', '停用', '启用', '关闭', '取消', '确定'];
  TODO.push('编辑', '查看', '选择日期');

  function label(el) {
    var c = el.cloneNode(true);
    var drop = c.querySelectorAll('.bdg');
    for (var i = 0; i < drop.length; i++) { drop[i].parentNode.removeChild(drop[i]); }
    return (c.textContent || '').replace(/[\s\u00a0]+/g, '').replace(/^[+＋]/, '');
  }

  // 下拉框（.sel[data-opts="全部,立减,折扣"]）：读取自身文本作为当前值
  function selText(el) {
    var s = '';
    for (var i = 0; i < el.childNodes.length; i++) {
      var n = el.childNodes[i];
      if (n.nodeType === 3 && /\S/.test(n.nodeValue)) { s += n.nodeValue; }
    }
    return s.replace(/[\s\u00a0]+/g, ' ').trim();
  }
  function setSelText(el, v) {
    var hit = false;
    for (var i = 0; i < el.childNodes.length; i++) {
      var n = el.childNodes[i];
      if (n.nodeType === 3 && /\S/.test(n.nodeValue)) {
        n.nodeValue = hit ? '' : ' ' + v + ' ';
        hit = true;
      }
    }
    if (!hit) { el.appendChild(document.createTextNode(' ' + v + ' ')); }
  }
  function closeSels(except) {
    var all = document.querySelectorAll('.sel.open');
    for (var i = 0; i < all.length; i++) { if (all[i] !== except) { all[i].classList.remove('open'); } }
  }

  function toast(name) {
    var d = document.getElementById('demo-toast');
    if (!d) {
      d = document.createElement('div');
      d.id = 'demo-toast';
      document.body.appendChild(d);
    }
    d.textContent = '演示环境：「' + (name || '该操作') + '」暂未绘制独立线框页';
    d.className = 'show';
    clearTimeout(timer);
    timer = setTimeout(function () { d.className = ''; }, 1800);
  }
  var timer = null;

  document.addEventListener('click', function (e) {
    // 1) 下拉：点选项回填，点输入区展开 / 收起
    var opt = e.target.closest('.sel .opts i');
    if (opt) {
      var box = opt.parentNode.parentNode;
      setSelText(box, opt.textContent.replace(/[\s\u00a0]+/g, ' ').trim());
      var items = box.querySelectorAll('.opts i');
      for (var oi = 0; oi < items.length; oi++) { items[oi].classList.remove('on'); }
      opt.classList.add('on');
      box.classList.remove('open');
      return;
    }
    var sel = e.target.closest('.sel[data-opts]');
    if (sel) {
      closeSels(sel);
      if (!sel.querySelector('.opts')) {
        var wrap = document.createElement('span');
        wrap.className = 'opts';
        var list = sel.getAttribute('data-opts').split(',');
        var cur = selText(sel);
        for (var li = 0; li < list.length; li++) {
          var it = document.createElement('i');
          it.textContent = list[li];
          if (list[li] === cur) { it.className = 'on'; }
          wrap.appendChild(it);
        }
        sel.appendChild(wrap);
      }
      sel.classList.toggle('open');
      return;
    }
    closeSels(null);

    var me = e.target.closest('.me');
    if (me && M['__me__']) { location.href = BASE + M['__me__']; return; }
    var el = e.target.closest('.btn, .op, .x, .nav, .rd, .pg');
    if (!el) { return; }
    if (el.classList.contains('no') || el.classList.contains('off')) { return; }
    var t = label(el);
    if (M[t]) { location.href = BASE + M[t]; return; }
    for (var i = 0; i < TODO.length; i++) {
      if (t.indexOf(TODO[i]) >= 0) { toast(t); return; }
    }
    toast(t);
  });
})();
