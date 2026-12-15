(function () {
  var KEY = 'wia-hs-game-v1';
  var TAGS = ['固定规则', '明确指令', '从数据学习', '按经验调整', '只是对当前输入反应'];
  var THREE = [
    { id: 'automation', label: '自动化', cls: 'auto', color: '#F2C14E' },
    { id: 'program', label: '普通程序', cls: 'prog', color: '#4FB4E6' },
    { id: 'ai', label: 'AI', cls: 'ai', color: '#4FA69D' }
  ];
  var FOUR = THREE.concat([{ id: 'depends', label: '取决于实现', cls: 'dep', color: '#B39DDB' }]);

  function initial() {
    return {
      v: 1,
      mode: 'flash',
      help: false,
      flash: { index: 0, votes: {}, showRef: false, timerOn: false, left: 20 },
      sort: { placed: {}, versions: {}, tags: {}, selected: 'recommend', showPractice: true, showRef: false },
      judge: { step: 0, votes: {}, fixes: WIA.emptyFixes(), revealed: {}, first: {}, notes: {} },
      debate: { index: 0, pre: {}, post: {}, showSyn: {} }
    };
  }

  function load() {
    try {
      var data = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!data || data.v !== 1) return initial();
      var base = initial();
      ['mode', 'flash', 'sort', 'judge', 'debate'].forEach(function (k) {
        if (data[k] && typeof data[k] === 'object') Object.assign(base[k], data[k]);
      });
      base.judge.fixes = Object.assign(WIA.emptyFixes(), base.judge.fixes || {});
      return base;
    } catch (err) {
      return initial();
    }
  }

  var state = load();
  var hash = (location.hash || '').slice(1);
  if (['flash', 'sort', 'judge', 'debate'].indexOf(hash) >= 0) state.mode = hash;

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        v: 1, mode: state.mode, flash: state.flash, sort: state.sort, judge: state.judge, debate: state.debate
      }));
    } catch (err) { /* 忽略 */ }
  }

  function pool() {
    var ids = WIA.WALL.concat(['adaptive', 'visionqc']);
    if (state.sort.showPractice) ids.push('sortprog');
    return ids;
  }

  function refOf(id) {
    var card = WIA.card(id);
    if (card.high !== 'depends') return card.high;
    var chosen = state.sort.versions[id];
    if (!chosen) return '';
    var hit = (card.versions || []).filter(function (v) { return v.id === chosen; })[0];
    return hit ? hit.bin : '';
  }

  function labelOf(bin) {
    if (bin === 'automation') return '自动化';
    if (bin === 'program') return '普通程序';
    if (bin === 'ai') return 'AI';
    if (bin === 'depends') return '取决于实现';
    return '还没定';
  }

  function steps() {
    var list = [{ type: 'intro' }];
    WIA.TRAIN.forEach(function (id, n) { list.push({ type: 'train', id: id, n: n + 1 }); });
    list.push({ type: 'notebook' });
    WIA.TRAP.forEach(function (id) { list.push({ type: 'trap', id: id }); });
    list.push({ type: 'digits' });
    list.push({ type: 'lidar' });
    list.push({ type: 'close' });
    return list;
  }

  function addVote(bucket, id, side, dir) {
    if (!bucket[id]) bucket[id] = {};
    var n = (bucket[id][side] || 0) + dir;
    bucket[id][side] = n < 0 ? 0 : n;
  }

  function setMode(mode) {
    state.mode = mode;
    history.replaceState(null, '', '#' + mode);
    save();
    render();
  }

  function render() {
    document.getElementById('app').innerHTML = chrome() + '<div class="game-main mode-' + state.mode + '">' + view() + '</div>' + (state.help ? help() : '');
    var timer = document.getElementById('timerNum');
    if (timer) timer.textContent = state.flash.left;
    syncSortHint();
    var debateHint = document.getElementById('debate-scroll-hint');
    var compare = document.getElementById('debate-compare');
    if (debateHint && compare) {
      debateHint.hidden = compare.getBoundingClientRect().bottom <= window.innerHeight + 2;
    }
  }

  function syncSortHint() {
    var hint = document.getElementById('sort-scroll-hint');
    if (!hint) return;
    var needs = false;
    document.querySelectorAll('.sort-side .bin').forEach(function (bin) {
      if (bin.scrollHeight > bin.clientHeight + 2) needs = true;
    });
    hint.hidden = !needs;
  }

  function chrome() {
    var tabs = [['flash', 'A 快闪'], ['sort', 'B 三栏'], ['judge', 'C 判断器'], ['debate', 'D 辩论']];
    return '<header class="game-top"><a class="ghost-btn" href="index.html">课件</a><h1>AI 边界实验室</h1>' +
      '<span class="sim-flag">课堂模拟 · 不联网 · 每次相同</span><div class="stage-tabs">' +
      tabs.map(function (item) {
        return '<button type="button" class="' + (state.mode === item[0] ? 'on' : '') + '" data-act="mode" data-mode="' + item[0] + '">' + item[1] + '</button>';
      }).join('') +
      '</div><span class="spacer"></span>' +
      '<button type="button" class="mini" data-act="full">全屏</button>' +
      '<button type="button" class="mini" data-act="help">怎么操作</button>' +
      '<button type="button" class="mini" data-act="reset">重置</button></header>';
  }

  function view() {
    if (state.mode === 'sort') return viewSort();
    if (state.mode === 'judge') return viewJudge();
    if (state.mode === 'debate') return viewDebate();
    return viewFlash();
  }

  function viewFlash() {
    var item = WIA.flashes[state.flash.index];
    var votes = state.flash.votes[item.id] || {};
    var html = '<div class="layout-2"><article class="big-card"><div class="big-art">' + WIA.iconKey(item.icon) + '</div>' +
      '<p class="kicker">场景 ' + (state.flash.index + 1) + ' / ' + WIA.flashes.length + '</p>' +
      '<h2>' + WIA.esc(item.title) + '</h2><p>' + WIA.esc(item.scene) + '</p></article><div class="stack">';
    html += '<div class="stepper"><button type="button" class="mini" data-act="flashmove" data-dir="-1">上一张</button>' +
      '<button type="button" class="mini" data-act="timer">' + (state.flash.timerOn ? '关闭计时' : '打开 20 秒') + '</button>' +
      '<b id="timerNum" class="timer">' + state.flash.left + '</b>' +
      '<button type="button" class="mini" data-act="flashmove" data-dir="1">下一张</button></div>';
    html += '<p class="foot-note">先记人数，不揭晓。1 / 2 / 3 对应三栏加一票。</p>';
    html += WIA.votePad(item.id, votes, THREE);
    html += '<button type="button" class="mini" data-act="showref">' + (state.flash.showRef ? '隐藏参考' : '讲完再看参考') + '</button>';
    if (state.flash.showRef) html += '<article class="card c-mint"><h3>参考：' + WIA.esc(item.binLabel) + '</h3><p>' + WIA.esc(item.note) + '</p></article>';
    html += '</div></div>';
    return html;
  }

  function viewSort() {
    var ids = pool();
    if (ids.indexOf(state.sort.selected) < 0) state.sort.selected = ids[0];
    var card = WIA.card(state.sort.selected);
    var limit = card.limit;
    if (card.high === 'depends' && state.sort.versions[card.id]) {
      var ver = card.versions.filter(function (v) { return v.id === state.sort.versions[card.id]; })[0];
      if (ver) limit = ver.label + '。' + ver.why;
    }
    var html = '<div class="sort-board"><div class="stack sort-tools">' + WIA.cardFace(card, limit);
    if (card.set === 'practice') html += '<p class="star">加练，不在原稿 12 张里</p>';
    if (card.high === 'depends') {
      html += '<div class="fix-list">';
      card.versions.forEach(function (v) {
        html += '<button type="button" data-act="version" data-ver="' + v.id + '" class="' + (state.sort.versions[card.id] === v.id ? 'on' : '') + '">' + WIA.esc(v.label) + '</button>';
      });
      html += '</div>';
    }
    html += '<div class="tag-row">';
    TAGS.forEach(function (tag) {
      var on = (state.sort.tags[card.id] || {})[tag];
      html += '<button type="button" class="' + (on ? 'on' : '') + '" data-act="tag" data-tag="' + WIA.esc(tag) + '">' + WIA.esc(tag) + '</button>';
    });
    html += '</div><div class="stepper">';
    THREE.forEach(function (s) {
      html += '<button type="button" class="mini" data-act="put" data-bin="' + s.id + '">放入' + s.label + '</button>';
    });
    html += '<button type="button" class="mini" data-act="put" data-bin="">拿回待分类</button></div>';
    html += '<p class="foot-note"><label><input type="checkbox" data-act="practice" ' + (state.sort.showPractice ? 'checked' : '') + '> 显示排序程序加练卡</label></p>';
    html += '<button type="button" class="mini" data-act="sortref">' + (state.sort.showRef ? '隐藏参考栏' : '讲评时对照参考栏') + '</button>';
    if (state.sort.notice) html += '<p class="warn">' + WIA.esc(state.sort.notice) + '</p>';
    html += '</div><div class="sort-side">';
    var waiting = ids.filter(function (id) { return !state.sort.placed[id]; });
    html += '<p class="scroll-hint" id="sort-scroll-hint" hidden>某一栏卡片放不下时，在该颜色栏内向下滚动，参考结果仍在卡片上。</p>';
    html += '<h3>待分类</h3><div class="pool">';
    waiting.forEach(function (id) {
      html += '<button type="button" class="mini" data-act="select" data-card="' + id + '">' + WIA.esc(WIA.card(id).name) + '</button>';
    });
    html += '</div>';
    html += '<div class="bin-row three">';
    THREE.forEach(function (s) {
      var inside = ids.filter(function (id) { return state.sort.placed[id] === s.id; });
      html += '<section class="bin ' + s.cls + '" data-bin="' + s.id + '"><h3>' + s.label + '</h3>';
      inside.forEach(function (id) {
        var ref = '';
        if (state.sort.showRef) {
          var bin = refOf(id);
          var trapMark = WIA.card(id).trap ? '陷阱卡 · ' : '';
          var tail = bin === 'ai' ? '，是 AI' : (bin ? '，不是 AI' : '');
          ref = trapMark + '参考 ' + labelOf(bin) + tail;
        }
        html += '<button type="button" class="chip-card" data-act="select" data-card="' + id + '" draggable="true" data-drag="' + id + '">' +
          WIA.icon(id) + '<span>' + WIA.esc(WIA.card(id).name) + (ref ? '<small>' + WIA.esc(ref) + '</small>' : '') + '</span></button>';
      });
      html += '</section>';
    });
    html += '</div></div></div>';
    return html;
  }

  function viewJudge() {
    var list = steps();
    if (state.judge.step < 0) state.judge.step = 0;
    if (state.judge.step >= list.length) state.judge.step = list.length - 1;
    var step = list[state.judge.step];
    var nav = '<div class="stepper"><button type="button" class="mini" data-act="step" data-dir="-1">上一步</button><b>' +
      (state.judge.step + 1) + ' / ' + list.length + '</b><button type="button" class="mini" data-act="step" data-dir="1">下一步</button></div>';
    if (step.type === 'intro') {
      return nav + '<article class="big-card"><h2>受测系统：小判</h2><p>' + WIA.esc(WIA.copy.sim) + '</p>' +
        '<p>它会从 6 个例子里抽出一条表面规律。请学生指出该依据什么，而不是只喊对或错。选“表面特征就够了”，它不会改口。</p>' +
        '<p>讲解时这四张是陷阱卡，归属不是 AI，放在自动化：自动感应冲水马桶是陷阱卡；工厂焊接机器人是陷阱卡；电梯（按下楼层后自动运行）是陷阱卡；扫地机器人（随机碰撞式）是陷阱卡。</p></article>';
    }
    if (step.type === 'train') {
      var card = WIA.card(step.id);
      return nav + '<div class="layout-2">' + WIA.cardFace(card) + '<div class="stack"><p class="kicker">样本 ' + step.n + ' / 6 · 标签 ' +
        (card.trainAs === 'ai' ? 'AI' : '不是 AI') + '</p>' + WIA.speech(WIA.judgeMiddle(step.id, state.judge.fixes), '小判') + '</div></div>';
    }
    if (step.type === 'notebook') {
      return nav + '<article class="big-card"><h2>样本太少时，它抓住了捷径</h2><p>划掉之前，第三条就是捷径学习：用“会动 / 会感应 / 机器人”代替机制。</p>' +
        WIA.notebookHtml(state.judge.fixes) + '</article>';
    }
    if (step.type === 'trap' || step.type === 'digits' || step.type === 'lidar') {
      var id = step.type === 'trap' ? step.id : step.type === 'digits' ? 'digits' : 'lidar';
      return nav + judgeCard(id);
    }
    return nav + '<article class="big-card"><h2>收束</h2><p>' + WIA.esc(WIA.copy.close) + '</p><p class="callout">' + WIA.esc(WIA.copy.keyLine) + '</p>' +
      '<p>再补一句：不会动的手写数字可以是 AI，会动的随机扫地机可以不是。捷径就是把这两件事看反。</p>' +
      '<p class="foot-note">' + WIA.esc(WIA.copy.sim) + '</p></article>' + WIA.notebookHtml(state.judge.fixes);
  }

  function judgeCard(id) {
    var card = WIA.card(id);
    var trapLine = {
      toilet: '自动感应冲水马桶是陷阱卡。揭晓：不是 AI，归自动化。',
      weld: '工厂焊接机器人是陷阱卡。揭晓：不是 AI，归自动化。',
      elevator: '电梯（按下楼层后自动运行）是陷阱卡。揭晓：不是 AI，归自动化。',
      bump: '扫地机器人（随机碰撞式）是陷阱卡。揭晓：不是 AI，归自动化。'
    };
    var html = '<div class="layout-2">' + WIA.cardFace(card) + '<div class="stack">';
    if (trapLine[id]) html += '<p class="warn">' + trapLine[id] + '</p>';
    html += WIA.votePad(id, state.judge.votes[id], THREE);
    if (!state.judge.revealed[id] && id !== 'digits' && id !== 'lidar') {
      html += '<button type="button" class="vote-btn prog" data-act="reveal" data-card="' + id + '">请小判判断</button>';
    } else {
      if (id === 'digits' || id === 'lidar') {
        var early = id === 'digits' ? WIA.judgeMiddle('digits', WIA.emptyFixes()) : WIA.judgeMiddle('lidar', WIA.emptyFixes());
        var late = WIA.judgeMiddle(id, state.judge.fixes);
        html += '<div class="split-say">' + WIA.speech(early, '纠错前') + WIA.speech(late, '按现在的本子') + '</div>';
      } else {
        html += WIA.speech(state.judge.first[id], '小判一开始');
        var now = WIA.judgeMiddle(id, state.judge.fixes);
        if (now.why !== state.judge.first[id].why) html += WIA.speech(now, '改口之后');
      }
      html += '<h3>应该依据什么？</h3><div class="criteria">';
      WIA.CRITERIA.forEach(function (c) {
        html += '<button type="button" data-act="criterion" data-card="' + id + '" data-crit="' + c.id + '">' + WIA.esc(c.text) + '</button>';
      });
      html += '</div>';
      if (state.judge.notes[id]) html += '<p class="callout">' + WIA.esc(state.judge.notes[id]) + '</p>';
    }
    html += '</div></div><h3>本子</h3>' + WIA.notebookHtml(state.judge.fixes);
    return html;
  }

  function viewDebate() {
    var item = WIA.debates[state.debate.index];
    var pre = state.debate.pre[item.id] || {};
    var post = state.debate.post[item.id] || {};
    var html = '<div class="debate-page"><div class="stepper"><button type="button" class="mini" data-act="debate-move" data-dir="-1">上一案</button><b>' +
      WIA.esc(item.title) + ' · ' + (state.debate.index + 1) + ' / ' + WIA.debates.length +
      '</b><button type="button" class="mini" data-act="debate-move" data-dir="1">下一案</button></div>';
    html += '<div class="debate-head"><div class="debate-art">' + WIA.iconKey(item.icon) + '</div><div><h2>' + WIA.esc(item.title) + '</h2><p>' + WIA.esc(item.prompt) + '</p></div></div>';
    html += '<section class="vote-block" id="pre-vote"><h3>前测</h3>' + WIA.votePad(item.id + ':pre', remap(pre), FOUR).replace(/data-card="[^"]+"/g, 'data-card="' + item.id + '" data-phase="pre"') + '</section>';
    html += '<div class="grid g2 debate-sides"><article class="card c-coral"><h3>甲方</h3><p>' + WIA.esc(item.sideA) + '</p></article>' +
      '<article class="card c-mint"><h3>乙方</h3><p>' + WIA.esc(item.sideB) + '</p></article></div>';
    html += '<section class="vote-block" id="post-vote"><h3>听完再投</h3>' + WIA.votePad(item.id + ':post', remap(post), FOUR).replace(/data-card="[^"]+"/g, 'data-card="' + item.id + '" data-phase="post"') + '</section>';
    html += '<p class="scroll-hint" id="debate-scroll-hint" hidden>下面还有前测 / 后测对照，请向下滚动。</p>';
    html += '<button type="button" class="mini" data-act="syn" data-card="' + item.id + '">' + (state.debate.showSyn[item.id] ? '藏起讲评' : '显示讲评') + '</button>';
    if (state.debate.showSyn[item.id]) html += '<article class="card c-lav"><h3>讲评</h3><p>' + WIA.esc(item.synthesis) + '</p></article>';
    html += '<div class="split-say" id="debate-compare"><div><h3>前测</h3>' + WIA.bars(FOUR.map(function (s) { return { label: s.label, n: pre[s.id] || 0, color: s.color }; })) +
      '</div><div><h3>后测</h3>' + WIA.bars(FOUR.map(function (s) { return { label: s.label, n: post[s.id] || 0, color: s.color }; })) + '</div></div></div>';
    return html;
  }

  function remap(votes) { return votes; }

  function help() {
    return '<div class="help"><div class="panel" data-stop="1"><h2>四段怎么上</h2><ul>' +
      '<li>A 快闪：只记分布。参考默认关闭。</li><li>B 三栏：先点卡片，贴依据标签，再放入。边界卡要先选一种实现。</li>' +
      '<li>C 判断器：投票后看小判。选表面特征，它不改；选机制，本子才改。</li>' +
      '<li>D 辩论：同一题投两次，看人数怎么移动。</li>' +
      '<li>键盘：快闪时 1 / 2 / 3 加票，← → 换场景。</li></ul>' +
      '<button type="button" class="mini" data-act="help">关闭</button></div></div>';
  }

  document.getElementById('app').addEventListener('click', onClick);
  document.getElementById('app').addEventListener('change', function (event) {
    if (event.target.dataset.act === 'practice') {
      state.sort.showPractice = event.target.checked;
      save(); render();
    }
  });
  document.getElementById('app').addEventListener('dragstart', function (event) {
    var el = event.target.closest('[data-drag]');
    if (!el) return;
    event.dataTransfer.setData('text/plain', el.dataset.drag);
  });
  document.getElementById('app').addEventListener('dragover', function (event) {
    if (event.target.closest('[data-bin]')) event.preventDefault();
  });
  document.getElementById('app').addEventListener('drop', function (event) {
    var bin = event.target.closest('[data-bin]');
    if (!bin || state.mode !== 'sort') return;
    event.preventDefault();
    putCard(event.dataTransfer.getData('text/plain'), bin.dataset.bin);
  });

  function putCard(id, bin) {
    if (!id) return;
    var card = WIA.card(id);
    if (bin && card.high === 'depends' && !state.sort.versions[id]) {
      state.sort.selected = id;
      state.sort.notice = '这张卡要先选定一种实现，再放进栏里。';
      save(); render();
      return;
    }
    state.sort.notice = '';
    if (!bin) delete state.sort.placed[id];
    else state.sort.placed[id] = bin;
    state.sort.selected = id;
    save(); render();
  }

  function onClick(event) {
    var btn = event.target.closest('[data-act]');
    if (!btn) {
      if (event.target.classList && event.target.classList.contains('help')) { state.help = false; render(); }
      return;
    }
    var act = btn.dataset.act;
    if (act === 'mode') setMode(btn.dataset.mode);
    else if (act === 'help') { state.help = !state.help; render(); }
    else if (act === 'full') {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen();
      else document.exitFullscreen();
    } else if (act === 'reset') {
      if (confirm('清空边界实验室的投票和分类？')) {
        localStorage.removeItem(KEY);
        state = initial();
        render();
      }
    } else if (act === 'vote') {
      var phase = btn.dataset.phase;
      var bucket = state.mode === 'flash' ? state.flash.votes : state.mode === 'debate' ? (phase === 'post' ? state.debate.post : state.debate.pre) : state.judge.votes;
      addVote(bucket, btn.dataset.card, btn.dataset.side, Number(btn.dataset.dir));
      save(); render();
    } else if (act === 'flashmove') {
      var n = WIA.flashes.length;
      state.flash.index = (state.flash.index + Number(btn.dataset.dir) + n) % n;
      state.flash.left = 20;
      save(); render();
    } else if (act === 'timer') {
      state.flash.timerOn = !state.flash.timerOn;
      if (state.flash.timerOn && state.flash.left <= 0) state.flash.left = 20;
      save(); render();
    } else if (act === 'showref') {
      state.flash.showRef = !state.flash.showRef; save(); render();
    } else if (act === 'select') {
      state.sort.selected = btn.dataset.card; save(); render();
    } else if (act === 'version') {
      state.sort.versions[state.sort.selected] = btn.dataset.ver; save(); render();
    } else if (act === 'tag') {
      var id = state.sort.selected;
      if (!state.sort.tags[id]) state.sort.tags[id] = {};
      state.sort.tags[id][btn.dataset.tag] = !state.sort.tags[id][btn.dataset.tag];
      save(); render();
    } else if (act === 'put') putCard(state.sort.selected, btn.dataset.bin);
    else if (act === 'sortref') { state.sort.showRef = !state.sort.showRef; save(); render(); }
    else if (act === 'step') { state.judge.step += Number(btn.dataset.dir); save(); render(); }
    else if (act === 'reveal') {
      var cid = btn.dataset.card;
      if (!state.judge.first[cid]) state.judge.first[cid] = WIA.judgeMiddle(cid, state.judge.fixes);
      state.judge.revealed[cid] = true;
      save(); render();
    } else if (act === 'criterion') {
      var res = WIA.applyCriterion(btn.dataset.card, btn.dataset.crit, state.judge.fixes);
      state.judge.fixes = res.fixes;
      state.judge.notes[btn.dataset.card] = res.note;
      if (!state.judge.revealed[btn.dataset.card]) {
        state.judge.first[btn.dataset.card] = WIA.judgeMiddle(btn.dataset.card, WIA.emptyFixes());
        state.judge.revealed[btn.dataset.card] = true;
      }
      save(); render();
    } else if (act === 'debate-move') {
      var m = WIA.debates.length;
      state.debate.index = (state.debate.index + Number(btn.dataset.dir) + m) % m;
      save(); render();
    } else if (act === 'syn') {
      state.debate.showSyn[btn.dataset.card] = !state.debate.showSyn[btn.dataset.card];
      save(); render();
    }
  }

  document.addEventListener('keydown', function (event) {
    if (event.repeat || event.target.closest('input, textarea')) return;
    if (state.mode === 'flash') {
      var item = WIA.flashes[state.flash.index];
      if (event.key === '1' || event.key === '2' || event.key === '3') {
        addVote(state.flash.votes, item.id, THREE[Number(event.key) - 1].id, 1);
        save(); render();
      } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        var n = WIA.flashes.length;
        var dir = event.key === 'ArrowRight' ? 1 : -1;
        state.flash.index = (state.flash.index + dir + n) % n;
        state.flash.left = 20;
        save(); render();
      }
    } else if (state.mode === 'judge' && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
      event.preventDefault();
      state.judge.step += event.key === 'ArrowRight' ? 1 : -1;
      save(); render();
    }
  });

  setInterval(function () {
    if (!state.flash.timerOn || state.mode !== 'flash' || state.flash.left <= 0) return;
    state.flash.left -= 1;
    var el = document.getElementById('timerNum');
    if (el) {
      el.textContent = String(state.flash.left);
      el.classList.toggle('ding', state.flash.left === 0);
    }
  }, 1000);

  render();
})();
