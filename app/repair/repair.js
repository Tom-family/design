/* 关系维修站 · 渲染与交互（step1 选择方向 / step2 选择话题 / result 定制方案 三页共用） */
(function () {
  var DIRS = window.RP_DIRS || [];
  var SHARED = window.RP_SHARED || {};
  var COURSES = window.RP_COURSES || [];
  var G = window.RP_GLYPH || {};
  var ROOM = window.RP_ROOM || '';
  var PAGE = window.RP_PAGE || '';
  var STORE = 'xtt_repair';
  /* 首页：App 首页（13，含关系维修站入口）。完成定制 / 关闭退出都回首页 */    
  var HOME_URL = '../home/home.html';
  /* 首访弹出模式：仅 ?first=1 进入（每个用户首次进入 App 且 done !== true 才拉起） */
  var FIRST = qs('first') === '1';
  function withFirst(url) {
    return FIRST ? url + (url.indexOf('?') >= 0 ? '&' : '?') + 'first=1' : url;
  }

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function nl(s) { return esc(s).replace(/\n/g, '<br>'); }
  function ico(n, cls) {
    return '<svg class="rg' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#rpg-' + n + '"/></svg>';
  }
  function qs(n) {
    try { return new URLSearchParams(location.search).get(n) || ''; } catch (e) { return ''; }
  }
  function loadState() {
    try { return JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveState(patch) {
    var s = loadState();
    for (var k in patch) { s[k] = patch[k]; }
    try { localStorage.setItem(STORE, JSON.stringify(s)); } catch (e) {}
  }
  function findDir(id) {
    for (var i = 0; i < DIRS.length; i++) { if (DIRS[i].id === id) { return DIRS[i]; } }
    return DIRS[0];
  }
  function findTopic(d, id) {
    for (var i = 0; i < d.topics.length; i++) { if (d.topics[i].id === id) { return d.topics[i]; } }
    return null;
  }
  function findCourse(id) {
    for (var i = 0; i < COURSES.length; i++) { if (COURSES[i].id === id) { return COURSES[i]; } }
    return null;
  }
  function mountGlyphs() {
    if ($('#rpGlyphs')) { return; }
    var s = '<svg id="rpGlyphs" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true"><defs>';
    for (var k in G) { s += '<symbol id="rpg-' + k + '" viewBox="0 0 24 24">' + G[k] + '</symbol>'; }
    document.body.insertAdjacentHTML('afterbegin', s + '</defs></svg>');
  }
  function fillIcons() {
    $$('[data-ic]').forEach(function (el) {
      el.innerHTML = ico(el.getAttribute('data-ic'));
      el.style.display = 'inline-flex';
      el.style.alignItems = 'center';
    });
  }
  var toastTimer = null;
  function toast(msg) {
    var d = document.getElementById('toast');
    if (!d) { d = document.createElement('div'); d.id = 'toast'; document.body.appendChild(d); }
    d.textContent = msg;
    d.className = 'on';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { d.className = ''; }, 1900);
  }

  /* ---------- 09 · 01/02 选择方向 ---------- */
  function initStep1() {
    var st = loadState();
    var chosen = qs('rel') || st.rel || '';
    var valid = DIRS.some(function (d) { return d.id === chosen; });
    if (!valid) { chosen = ''; }

    /* 首访弹出：每个用户首次进入 App 时自动拉起；系统返回等同跳过（记 done=true 并回首页） */
    var leaveFirst = function () {
      saveState({ done: true });
      location.href = HOME_URL;
    };
    if (FIRST) {
      try {
        history.pushState({ rpFirst: 1 }, '', location.href);
        window.addEventListener('popstate', leaveFirst);
      } catch (e) {}
    }

    var box = $('#rDirs');
    var html = '';
    DIRS.forEach(function (d, i) {
      var on = d.id === chosen ? ' on' : '';
      var ic = '<span class="rdic" style="background:' + d.bg + ';color:' + d.c + '">' + ico(d.icon) + '</span>';
      var delay = '--d:' + (70 + i * 45) + 'ms';
      if (d.wide) {
        html += '<button type="button" class="rdir wide' + on + '" data-id="' + d.id + '" style="' + delay + '">' + ic +
          '<span class="rdir-tx"><h3>' + esc(d.name) + '</h3><p>' + esc(d.d1) + '</p></span>' +
          '<span class="rradio"></span></button>';
      } else {
        html += '<button type="button" class="rdir' + on + '" data-id="' + d.id + '" style="' + delay + '">' + ic +
          '<span class="rradio"></span><h3>' + esc(d.name) + '</h3><p>' + esc(d.d1) + '<br>' + esc(d.d2) + '</p></button>';
      }
    });
    box.innerHTML = html;
    var art = $('#rArt');
    if (art && ROOM && !art.querySelector('.rroom')) { art.insertAdjacentHTML('beforeend', ROOM); }

    var btn = $('#rNext');
    function refresh() {
      btn.classList.toggle('off', !chosen);
      btn.setAttribute('aria-disabled', chosen ? 'false' : 'true');
    }
    refresh();

    box.addEventListener('click', function (e) {
      var c = e.target.closest('.rdir');
      if (!c) { return; }
      var id = c.getAttribute('data-id');
      chosen = chosen === id ? '' : id;
      $$('.rdir', box).forEach(function (el) {
        el.classList.toggle('on', el.getAttribute('data-id') === chosen);
      });
      var prev = loadState();
      if (chosen) {
        var same = prev.rel === chosen;
        saveState({ rel: chosen, picked: same && prev.picked ? prev.picked : [], main: same && prev.main ? prev.main : '' });
      } else {
        saveState({ rel: '', picked: [], main: '' });
      }
      refresh();
    });

    btn.addEventListener('click', function () {
      if (!chosen) { return; }
      location.href = withFirst('step2.html?rel=' + encodeURIComponent(chosen));
    });

    /* 底部「跳过」：点击回首页；首访态同时记 done=true，之后进入 App 不再自动弹出 */
    var skip = $('#rSkip');
    if (skip) {
      skip.addEventListener('click', function () {
        if (FIRST) { leaveFirst(); } else { location.href = HOME_URL; }
      });
    }
  }

  /* ---------- 10 · 02/02 选择话题 ---------- */
  /* 从后台话题池随机取 6 个；少于 6 个取全部；已选话题保留在结果里 */
  function sampleTopics(d, keep) {
    var pool = (d.topics || []).slice();
    var must = [];
    pool = pool.filter(function (t) {
      if (keep && keep.indexOf(t.id) >= 0) { must.push(t); return false; }
      return true;
    });
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    return must.concat(pool).slice(0, 6);
  }

  function initStep2() {
    var st = loadState();
    var d = findDir(qs('rel') || st.rel || 'social');
    /* 默认不预选：仅 URL 带 picked 或本方向已有选择记录时回显（单选，最多 1 项） */
    var picked = [];
    var urlPicked = qs('picked');
    if (urlPicked) {
      picked = urlPicked.split(',');
    } else if (st.rel === d.id && st.picked && st.picked.length) {
      picked = st.picked.slice();
    }
    picked = picked.filter(function (id, i, arr) {
      return !!findTopic(d, id) && arr.indexOf(id) === i;
    }).slice(0, 1);
    var topics = sampleTopics(d, picked);
    picked = picked.filter(function (id) {
      return topics.some(function (t) { return t.id === id; });
    });
    var main = picked[0] || '';

    $('#rRelTag').innerHTML = ico(d.icon) + '<span>' + esc(d.name) + '</span>';
    $('#rAskTitle').innerHTML = nl(d.ask);
    var mini = $('#rArtMini');
    if (mini && ROOM) { mini.innerHTML = ROOM; }

    var box = $('#rTopics');
    var btn = $('#rNext');
    var foot = $('#rFootNote');
    function renderTopics() {
      box.innerHTML = topics.map(function (t, i) {
        var on = picked.indexOf(t.id) >= 0;
        return '<button type="button" class="rtopic' + (on ? ' on' : '') + '" data-id="' + t.id +
          '" style="--d:' + (60 + i * 40) + 'ms" role="radio" aria-checked="' + (on ? 'true' : 'false') + '">' +
          '<span class="rtx"><h3>' + esc(t.title) + (i === 0 ? '<b class="bdg">4</b>' : '') +
          '</h3><p>' + esc(t.desc) + '</p></span><span class="rcb"></span></button>';
      }).join('');
    }
    function sync() {
      $$('.rtopic', box).forEach(function (el) {
        var on = picked.indexOf(el.getAttribute('data-id')) >= 0;
        el.classList.toggle('on', on);
        el.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      btn.classList.toggle('off', picked.length === 0);
      btn.setAttribute('aria-disabled', picked.length ? 'false' : 'true');
      if (foot) {
        foot.innerHTML = (picked.length
          ? '已选 1 项，之后也可以调整'
          : '先选出目前最在意的一项') + '<b class="bdg">7</b>';
      }
    }
    renderTopics();
    sync();

    box.addEventListener('click', function (e) {
      var el = e.target.closest('.rtopic');
      if (!el) { return; }
      var id = el.getAttribute('data-id');
      if (picked[0] === id) { return; }   /* 已选中后再点不可取消，只可改选其他项 */
      picked = [id]; main = id;
      saveState({ rel: d.id, picked: picked, main: main });
      sync();
    });

    btn.addEventListener('click', function () {
      if (!picked.length) { return; }
      saveState({ rel: d.id, picked: picked, main: main || picked[0] });
      location.href = withFirst('result.html?rel=' + d.id);
    });

    var sw = $('#rSwap');
    if (sw) {
      sw.addEventListener('click', function () { location.href = withFirst('step1.html?rel=' + d.id); });
    }
    var cu = $('#rCustom');
    if (cu) {
      cu.addEventListener('click', function () {
        saveState({ rel: d.id, picked: [], main: '' });
        location.href = withFirst('result.html?rel=' + encodeURIComponent(d.id));
      });
    }

    /* 刷新标签：重新随机取 6 个（尽量与当前不同），清空已选话题 */
    var rf = $('#rRefresh');
    if (rf) {
      var refreshBusy = false;
      rf.addEventListener('click', function () {
        if (refreshBusy) { return; }
        refreshBusy = true;
        rf.classList.add('busy');
        box.classList.add('swapping');
        setTimeout(function () {
          var oldKey = topics.map(function (t) { return t.id; }).join(',');
          var next = sampleTopics(d, []);
          for (var k = 0; k < 12; k++) {
            var key = next.map(function (t) { return t.id; }).join(',');
            if (key !== oldKey) { break; }
            next = sampleTopics(d, []);
          }
          topics = next;
          picked = []; main = '';
          saveState({ rel: d.id, picked: [], main: '' });
          renderTopics();
          sync();
          box.classList.remove('swapping');
          rf.classList.remove('busy');
          refreshBusy = false;
          toast((d.topics || []).length <= 6 ? '这个话题池已经全部展示啦' : '已为你换了一批话题');
        }, 320);
      });
    }
  }

  /* ---------- 11 · 定制方案（结果页） ---------- */
  function thumbSvg(tone) {
    if (tone === 'violet') {
      return '<svg viewBox="0 0 160 96" preserveAspectRatio="xMidYMid slice">' +
        '<circle cx="52" cy="42" r="15" fill="#b3a0d2"/>' +
        '<path d="M26 90c3-15 13-24 26-24s23 9 26 24z" fill="#a18ac8"/>' +
        '<circle cx="99" cy="46" r="16" fill="#c5b6de"/>' +
        '<path d="M71 93c3-16 14-25 28-25s25 9 28 25z" fill="#b6a5d6"/>' +
        '<path d="M131 33c-8-5.4-13-10-13-15.4 0-3.6 2.8-6.4 6.4-6.4 2.8 0 4.7 1.3 6.6 3.4 1.9-2.1 3.8-3.4 6.6-3.4 3.6 0 6.4 2.8 6.4 6.4 0 5.4-5 10-13 15.4z" ' +
        'fill="none" stroke="#a895c9" stroke-width="2.2" stroke-linejoin="round"/></svg>';
    }
    return '<svg viewBox="0 0 160 96" preserveAspectRatio="xMidYMid slice">' +
      '<rect x="30" y="16" width="62" height="72" rx="10" fill="#fbf7ef" stroke="#cdbba0" stroke-width="2" transform="rotate(-7 61 52)"/>' +
      '<rect x="74" y="10" width="56" height="78" rx="10" fill="#fff" stroke="#bca98c" stroke-width="2" transform="rotate(7 102 50)"/>' +
      '<rect x="86" y="28" width="28" height="4" rx="2" fill="#d8c8b0" transform="rotate(7 102 50)"/>' +
      '<rect x="86" y="38" width="20" height="4" rx="2" fill="#e4d8c6" transform="rotate(7 102 50)"/>' +
      '<rect x="42" y="32" width="28" height="4" rx="2" fill="#d8c8b0" transform="rotate(-7 61 52)"/>' +
      '<circle cx="58" cy="62" r="10" fill="#e9dfcf"/>' +
      '<path d="M50 62c3-5 13-5 16 0" fill="none" stroke="#c3b294" stroke-width="2" stroke-linecap="round"/></svg>';
  }

  function initResult() {
    var ACT_LABELS = ['先开瓶盖', '倒出一小杯', '快倒完啦', '轻装往前走'];
    var st = loadState();
    var d = findDir(qs('rel') || st.rel || 'social');
    var plan = d.plan || {};

    /* 09 页选中的话题：主卡 + 沟通话术取该话题的后台配置；未选（直开 / 都不太符合）用该方向话题池 */
    var topic = st.rel === d.id
      ? findTopic(d, (st.picked && st.picked[0]) || st.main || '')
      : null;

    /* 顶部：面包屑 + 副标（方向 + 所选话题） */
    $('#rCrumbDir').textContent = d.name + (topic ? ' · ' + topic.title : '');
    $('#rHeroArt').innerHTML = ROOM;
    $('#rScriptSub').textContent = plan.scriptSub || '先挑一句最接近此刻心情的话';
    $('#rLadderSub').textContent = plan.ladderSub || '换一个角度，看看心里的结';

    /* 前三个区块（主卡 / 沟通话术 / 行动建议）+ 锦囊 / 心法 / 课程：
       选了话题 → 从该话题的方案里随机取 1 套，点「换个思路」换另一套（不重复，全部展示完再重新随机）；
       未选话题 → 从该方向话题池（所有话题的全部方案）随机取 1 套轮换 */
    function plansOfTopic(t) {
      if (t.plans && t.plans.length) { return t.plans; }
      if (!t.scripts || !t.scripts.length) { return []; }
      return [{ tag: t.tag, hero: t.hero, sub: t.sub, scripts: t.scripts, acts: t.acts || [] }];
    }
    function shuffle(list) {
      var a = list.slice();
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
      }
      return a;
    }
    function mkBatch(p, t) {
      return {
        tag: p.tag, hero: p.hero, sub: p.sub, scripts: p.scripts || [], hint: p.hint, acts: p.acts || [],
        videos: p.videos || (t && t.videos) || [],
        ladder: p.ladder || (t && t.ladder) || { title: '', items: [] },
        courses: p.courses || (t && t.courses) || SHARED.courses || []
      };
    }
    var topicPlans = topic ? plansOfTopic(topic).map(function (p) { return mkBatch(p, topic); }) : null;
    var dirPlans = null;
    if (!topic) {
      dirPlans = [];
      (d.topics || []).forEach(function (t) {
        plansOfTopic(t).forEach(function (p) { dirPlans.push(mkBatch(p, t)); });
      });
    }
    var pool = (topicPlans && topicPlans.length) ? topicPlans : (dirPlans || []);
    var batches = pool.length
      ? shuffle(pool)
      : [mkBatch({ tag: '', hero: '', sub: '', scripts: [{ tab: '表达感受', text: '' }, { tab: '确认意思', text: '' }, { tab: '说清边界', text: '' }], acts: [] }, null)];
    var bi = 0;
    var curTab = 0;
    var tabBox = $('#rTabs');
    var qBox = $('#rQuote');
    var hintEl = $('#rHint');
    var actBox = $('#rActs');
    var cnt = $('#rCount');
    var doneSet = {};

    function curBatch() { return batches[bi]; }
    function syncActs() {
      var acts = curBatch().acts;
      var n = 0;
      $$('li', actBox).forEach(function (li) {
        var on = !!doneSet[li.getAttribute('data-i')];
        li.classList.toggle('done', on);
        if (on) { n++; }
      });
      var allDone = acts.length > 0 && n === acts.length;
      cnt.textContent = n + ' / ' + acts.length;
      cnt.classList.toggle('full', allDone);
      var doneEl = $('#rActDone');
      if (doneEl) {
        var stage = n === 0 ? 0 : (allDone ? 3 : (n === 1 || acts.length < 3 ? 1 : 2));
        var prevStage = doneEl.getAttribute('data-stage');
        doneEl.setAttribute('data-stage', stage);
        doneEl.textContent = ACT_LABELS[stage];
        if (prevStage !== null && prevStage !== String(stage)) {
          doneEl.classList.remove('bump');
          void doneEl.offsetWidth;
          doneEl.classList.add('bump');
        }
      }
    }
    function renderBatch() {
      var b = curBatch();
      $('#rHeroTag').textContent = b.tag;
      $('#rHeroTitle').innerHTML = nl(b.hero);
      $('#rHeroSub').textContent = b.sub;
      curTab = 0;
      tabBox.innerHTML = b.scripts.map(function (s, i) {
        return '<button type="button" class="rtab' + (i === 0 ? ' on' : '') + '" data-i="' + i + '">' + esc(s.tab) + '</button>';
      }).join('');
      qBox.innerHTML = '<p>' + nl(b.scripts[0].text) + '</p>';
      hintEl.textContent = b.hint || '选一句接近心情的话，说出你的感受。';
      doneSet = {};
      actBox.innerHTML = b.acts.map(function (a, i) {
        return '<li data-i="' + i + '"><i class="rck"></i><div class="rtx"><b>' + esc(a.t) + '</b><p>' +
          nl(a.d).replace(/_{3}/g, '<u></u>') + '</p></div></li>';
      }).join('');
      syncActs();
      renderExtra(b);
      renderCourse(b);
    }
    renderBatch();

    /* 沟通话术：三句 tab + 复制 */
    tabBox.addEventListener('click', function (e) {
      var t = e.target.closest('.rtab');
      if (!t) { return; }
      var i = +t.getAttribute('data-i');
      if (i === curTab) { return; }
      curTab = i;
      $$('.rtab', tabBox).forEach(function (el) {
        el.classList.toggle('on', +el.getAttribute('data-i') === i);
      });
      qBox.innerHTML = '<p>' + nl(curBatch().scripts[curTab].text) + '</p>';
    });
    var cp = $('#rCopy');
    cp.innerHTML = ico('copy') + '<span>复制</span>';
    cp.addEventListener('click', function () {
      var text = curBatch().scripts[curTab].text;
      var done = function () {
        cp.classList.add('ok');
        cp.innerHTML = ico('check') + '<span>已复制</span>';
        toast('已复制这句话');
        setTimeout(function () {
          cp.classList.remove('ok');
          cp.innerHTML = ico('copy') + '<span>复制</span>';
        }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, done);
      } else { done(); }
    });

    /* 行动建议：3 项清单 + 右上 0 / 3 */
    actBox.addEventListener('click', function (e) {
      var li = e.target.closest('li');
      if (!li) { return; }
      var i = li.getAttribute('data-i');
      if (doneSet[i]) { delete doneSet[i]; } else { doneSet[i] = 1; }
      syncActs();
    });

    /* 导师给的锦囊：视频卡 0~N + 关系心法：标题句 + 3 条手风琴（随当前这套所属话题 / 方案） */
    function renderExtra(b) {
      var vids = (b.videos || []).slice();
      if (vids.length && vids.length < 3 && SHARED.videoMore) { vids.push(SHARED.videoMore); }
      $('#rVideos').innerHTML = vids.map(function (v, i) {
        var tone = v.tone || 'warm';
        return '<div class="rvid" data-v="' + i + '" data-name="' + esc(v.t.replace(/\n/g, '')) + '"><div class="rthumb ' + tone + '">' + thumbSvg(tone) +
          '<span class="rplay">' + ico('play') + '视频</span></div><b>' + nl(v.t) + '</b><p>' + esc(v.d) + '</p></div>';
      }).join('');
      var vBox = $('#rVideos'), vDots = $('#rVidDots');
      if (vDots) {
        vDots.innerHTML = vids.length > 1 ? vids.map(function (v, i) {
          return '<span class="rcdot' + (i === 0 ? ' on' : '') + '" data-i="' + i + '"></span>';
        }).join('') : '';
      }
      if (vBox) { vBox.scrollLeft = 0; }
      var ladder = b.ladder || { title: '', items: [] };
      $('#rLadderTitle').innerHTML = nl(ladder.title);
      $('#rLadderList').innerHTML = (ladder.items || []).map(function (it, i) {
        return '<li data-i="' + i + '"' + (i === 0 ? ' class="open"' : '') + '><div class="rli-h"><span class="no">' +
          esc(it.no) + '</span><b>' + esc(it.t) + '</b><span class="rchev">' + ico('chev') + '</span></div>' +
          '<p class="rli-d">' + esc(it.d) + '</p></li>';
      }).join('');
    }
    var lBox = $('#rLadderList');
    lBox.addEventListener('click', function (e) {
      var li = e.target.closest('li');
      if (!li) { return; }
      var was = li.classList.contains('open');
      $$('li', lBox).forEach(function (el) { el.classList.remove('open'); });
      if (!was) { li.classList.add('open'); }
    });

    /* 更多帮助 + 我力量 */
    $('#rHelpLabel').textContent = SHARED.helpLabel;
    $('#rHelpTitle').textContent = SHARED.helpTitle;
    $('#rAI').innerHTML = '<div class="raic-top"><span class="raic-ic">' + ico('robot') + '</span>' +
      '<div class="raic-tx"><b>' + esc(SHARED.ai.t) + '</b><p>' + esc(SHARED.ai.d) + '</p></div></div>' +
      '<span class="raic-go">' + esc(SHARED.ai.cta) + ico('arrow') + '</span>';
    $('#rTools').innerHTML = SHARED.tools.map(function (t) {
      return '<div class="rtool ' + t.tone + '" data-name="' + esc(t.t) + '">' +
        ico(t.tone === 'blue' ? 'clarify' : 'consult') + '<b>' + esc(t.t) + '</b><p>' + esc(t.d) + '</p>' +
        '<span class="go">' + ico('arrow') + '</span></div>';
    }).join('');
    $('#rCourseLabel').textContent = SHARED.courseLabel;
    $('#rCourseTitle').textContent = SHARED.courseTitle;
    function renderCourse(b) {
      var box = $('#rCourse'), dots = $('#rCourseDots'), sec = $('#rCourseSec');
      if (!box || !sec) { return; }
      var ids = b.courses || [];
      var list = [];
      for (var ci = 0; ci < ids.length; ci++) {
        var c = typeof ids[ci] === 'string' ? findCourse(ids[ci]) : ids[ci];
        if (c && c.status === '上架中') { list.push(c); }   /* 仅展示上架中；下架不展示 */
      }
      if (!list.length) {                                   /* 全下架或未配置：整个课程模块隐藏 */
        sec.style.display = 'none';
        box.innerHTML = '';
        if (dots) { dots.innerHTML = ''; }
        return;
      }
      sec.style.display = '';
      box.innerHTML = list.map(function (c) {
        var tags = (c.tags || []).map(function (tg) {
          return '<span class="rc-tag' + (tg === '进阶' ? ' adv' : '') + '">' + esc(tg) + '</span>';
        }).join('');
        return '<div class="rcard" data-cid="' + esc(c.id) + '" data-name="' + esc(c.name) + '">' +
          '<div class="rcov cov-' + esc(c.cover || 'violet') + '"><span class="ck">' + esc(c.sub || '我力量') +
          '</span><span class="cn">我力量</span></div>' +
          '<div class="rcard-tx"><div class="rc-tags">' + tags + '</div><b>' + esc(c.name) + '</b>' +
          '<p class="rc-intro">' + esc(c.intro || '') + '</p>' +
          '<span class="go">查看学习内容' + ico('arrow') + '</span></div></div>';
      }).join('');
      if (dots) {
        dots.innerHTML = list.length > 1 ? list.map(function (c, i) {
          return '<span class="rcdot' + (i === 0 ? ' on' : '') + '" data-i="' + i + '"></span>';
        }).join('') : '';
      }
      box.scrollLeft = 0;
    }

    /* 横向滑动卡槽：底部圆点同步 / 点击圆点切换（课程卡、锦囊视频卡共用） */
    function bindCarousel(box, dotBox, itemSel) {
      if (!box || !dotBox) { return; }
      var syncDots = function () {
        var cards = $$(itemSel, box);
        var dots = $$('.rcdot', dotBox);
        if (!cards.length || !dots.length) { return; }
        var base = cards[0].offsetLeft, idx = 0, best = Infinity;
        for (var i = 0; i < cards.length; i++) {
          var diff = Math.abs(cards[i].offsetLeft - base - box.scrollLeft);
          if (diff < best) { best = diff; idx = i; }
        }
        dots.forEach(function (dt, i) { dt.classList.toggle('on', i === idx); });
      };
      box.addEventListener('scroll', function () {
        if (window.requestAnimationFrame) { requestAnimationFrame(syncDots); } else { syncDots(); }
      });
      dotBox.addEventListener('click', function (e) {
        var dt = e.target.closest('.rcdot');
        if (!dt) { return; }
        var cards = $$(itemSel, box);
        var idx = +dt.getAttribute('data-i');
        if (!cards[idx]) { return; }
        var base = cards[0].offsetLeft;
        box.scrollTo({ left: cards[idx].offsetLeft - base, behavior: 'smooth' });
        $$('.rcdot', dotBox).forEach(function (el, i) { el.classList.toggle('on', i === idx); });
      });
    }
    bindCarousel($('#rCourse'), $('#rCourseDots'), '.rcard');
    bindCarousel($('#rVideos'), $('#rVidDots'), '.rvid');

    /* 换个思路：不跳页，只换一套「主卡 / 沟通话术 / 行动建议 + 锦囊 / 心法 / 课程」 */
    var swapBtn = $('#rSwap');
    var swapBusy = false;
    swapBtn.addEventListener('click', function () {
      if (swapBusy) { return; }
      if (pool.length < 2) { toast('暂时没有更多方案了，稍后再来看看'); return; }
      swapBusy = true;
      swapBtn.classList.add('busy');
      $('.rhero').classList.add('rfade');
      $('.rscript').classList.add('rfade');
      $('.ract').classList.add('rfade');
      setTimeout(function () {
        if (bi + 1 < batches.length) {
          bi += 1;                         /* 换另一套（不重复） */
        } else {
          var last = batches[bi];          /* 全部展示完：重新随机，且不与刚看过的重复 */
          batches = shuffle(pool);
          if (batches.length > 1 && batches[0] === last) { var t0 = batches[0]; batches[0] = batches[1]; batches[1] = t0; }
          bi = 0;
        }
        renderBatch();
        $('.rhero').classList.remove('rfade');
        $('.rscript').classList.remove('rfade');
        $('.ract').classList.remove('rfade');
        swapBtn.classList.remove('busy');
        swapBusy = false;
        toast('已为你换了一套方案');
      }, 420);
    });

    /* 换个方向 → 回 08 选择方向（保留当前方向；与 09 页「换个方向」同一跳转） */
    var backBtn = $('#rBack');
    if (backBtn) {
      backBtn.addEventListener('click', function () {
        location.href = withFirst('step1.html?rel=' + d.id);
      });
    }

    /* 完成定制：写完成标记 → 进入首页 */
    var doneBtn = $('#rDone');
    if (doneBtn) {
      doneBtn.addEventListener('click', function () {
        saveState({ done: true, doneRel: d.id });
        toast('已完成定制，进入首页');
        setTimeout(function () { location.href = HOME_URL; }, 600);
      });
    }
    /* 其它点位：视频卡 / 更多帮助给原型演示提示；课程卡点击进入课程详情页 */
    var scroll = $('.rscroll');
    scroll.addEventListener('click', function (e) {
      var card = e.target.closest('.rcard');
      if (card) {
        var cid = card.getAttribute('data-cid');
        if (cid) {
          location.href = 'course.html?id=' + encodeURIComponent(cid) + '&rel=' + encodeURIComponent(d.id) + (FIRST ? '&first=1' : '');
          return;
        }
      }
      var t = e.target.closest('.rvid, .raicard, .rtool');
      if (!t) { return; }
      var nm = t.getAttribute('data-name') || (t.id === 'rAI' ? SHARED.ai.t : SHARED.courseTitle);
      toast('原型演示：「' + nm + '」暂不展开');
    });
  }

  function init() {
    mountGlyphs();
    fillIcons();
    if (PAGE === 'step1') { initStep1(); }
    else if (PAGE === 'step2') { initStep2(); }
    else if (PAGE === 'result') { initResult(); }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else { init(); }
})();
