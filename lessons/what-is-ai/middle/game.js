(function () {
  var KEY = 'wia-ms-game-v1';
  var SIDES = [
    { id: 'ai', label: '是 AI', cls: 'ai', color: '#4FA69D' },
    { id: 'not', label: '不是 AI', cls: 'not', color: '#E7665C' }
  ];

  function initial() {
    return {
      v: 1,
      stage: 'sort',
      help: false,
      sort: { index: 0, votes: {}, placed: {} },
      judge: { step: 0, votes: {}, fixes: WIA.emptyFixes(), revealed: {}, first: {}, note: '' },
      redo: { sub: 'fix', ready: false, placed: {}, why: {}, revised: {}, freshVotes: {}, freshPlaced: {}, freshShown: {}, revealed: false }
    };
  }

  function load() {
    try {
      var data = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!data || data.v !== 1) return initial();
      var base = initial();
      ['stage', 'sort', 'judge', 'redo'].forEach(function (k) {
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
  if (hash === 'sort' || hash === 'judge' || hash === 'redo') state.stage = hash;

  function save() {
    var data = { v: 1, stage: state.stage, sort: state.sort, judge: state.judge, redo: state.redo };
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (err) { /* 课堂机若禁用存储，仍可当堂使用 */ }
  }

  function steps() {
    var list = [{ type: 'intro' }];
    WIA.TRAIN.forEach(function (id, i) { list.push({ type: 'train', id: id, n: i + 1 }); });
    list.push({ type: 'notebook' });
    WIA.TRAP.forEach(function (id) { list.push({ type: 'trap', id: id }); });
    list.push({ type: 'lidar' });
    list.push({ type: 'close' });
    return list;
  }

  function unplaced() {
    return WIA.WALL.filter(function (id) { return !state.sort.placed[id]; });
  }

  function ensureRedo() {
    if (state.redo.ready) return;
    state.redo.placed = JSON.parse(JSON.stringify(state.sort.placed));
    state.redo.ready = true;
  }

  function addVote(bucket, id, side, dir) {
    if (!bucket[id]) bucket[id] = {};
    var n = (bucket[id][side] || 0) + dir;
    bucket[id][side] = n < 0 ? 0 : n;
  }

  function stars() {
    var best = [];
    var bestScore = -1;
    WIA.WALL.forEach(function (id) {
      var v = state.sort.votes[id] || {};
      var total = (v.ai || 0) + (v.not || 0);
      if (total < 2) return;
      var score = 1 - Math.abs((v.ai || 0) - (v.not || 0)) / total;
      if (score > bestScore + 0.001) {
        bestScore = score;
        best = [id];
      } else if (Math.abs(score - bestScore) < 0.001) best.push(id);
    });
    return best;
  }

  function setStage(name) {
    state.stage = name;
    if (name === 'redo') ensureRedo();
    history.replaceState(null, '', '#' + name);
    save();
    render();
  }

  function render() {
    var app = document.getElementById('app');
    var mode = state.stage === 'redo' ? ' mode-redo' : '';
    app.innerHTML = chrome() + '<div class="game-main' + mode + '" id="view">' + view() + '</div>' + (state.help ? help() : '');
    syncRedoHint();
  }

  function whyPreviewText(why) {
    var lines = String(why || '').replace(/\r/g, '').split('\n');
    var first = lines[0] || '';
    var more = lines.slice(1).some(function (line) { return line.length > 0; });
    if (!first) return more ? '…' : '为什么改？';
    return more ? first + ' …' : first;
  }

  function whyEditor() {
    var box = document.getElementById('why-editor');
    if (box) return box;
    box = document.createElement('div');
    box.id = 'why-editor';
    box.className = 'why-editor';
    box.hidden = true;
    box.innerHTML = '<textarea id="why-editor-text" aria-label="改口原因"></textarea>';
    document.body.appendChild(box);
    var area = box.querySelector('textarea');
    area.addEventListener('input', function () {
      var id = box.dataset.card;
      if (!id) return;
      state.redo.why[id] = area.value;
      save();
      var preview = document.querySelector('.why-preview[data-card="' + id + '"]');
      if (preview) preview.textContent = whyPreviewText(area.value);
    });
    area.addEventListener('blur', function () { box.hidden = true; });
    area.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') area.blur();
    });
    return box;
  }

  function openWhy(id) {
    var box = whyEditor();
    var area = box.querySelector('textarea');
    box.dataset.card = id;
    box.hidden = false;
    area.value = state.redo.why[id] || '';
    var width = Math.min(640, window.innerWidth - 32);
    area.style.width = width + 'px';
    area.style.height = '0px';
    var line = 28;
    var pad = 16;
    var needed = area.scrollHeight;
    var maxH = window.innerHeight - 32;
    var height = Math.ceil(Math.max(needed - pad, line * 3) / line) * line + pad;
    if (height > maxH) height = Math.floor((maxH - pad) / line) * line + pad;
    area.style.height = height + 'px';
    var left = Math.max(16, (window.innerWidth - width) / 2);
    var top = Math.max(16, Math.round((window.innerHeight - height) / 2));
    box.style.left = left + 'px';
    box.style.top = top + 'px';
    area.focus();
    area.setSelectionRange(0, 0);
    area.scrollTop = 0;
  }

  function syncRedoHint() {
    var hint = document.getElementById('redo-scroll-hint');
    if (!hint) return;
    var main = document.querySelector('.game-main');
    var needs = main.scrollHeight > main.clientHeight + 2;
    document.querySelectorAll('.mode-redo .bin').forEach(function (bin) {
      if (bin.scrollHeight > bin.clientHeight + 2) needs = true;
    });
    hint.hidden = !needs;
  }

  function chrome() {
    var tabs = [
      ['sort', '第 1 关 · 分拣'],
      ['judge', '第 2 关 · 小判'],
      ['redo', '第 3 关 · 改口']
    ].map(function (item) {
      return '<button type="button" class="' + (state.stage === item[0] ? 'on' : '') + '" data-act="stage" data-stage="' + item[0] + '">' + item[1] + '</button>';
    }).join('');
    return '<header class="game-top">' +
      '<a class="ghost-btn" href="index.html">课件</a>' +
      '<h1>AI 魔法鉴定所</h1>' +
      '<span class="sim-flag">课堂模拟 · 不联网 · 每次相同</span>' +
      '<div class="stage-tabs">' + tabs + '</div>' +
      '<span class="spacer"></span>' +
      '<button type="button" class="mini" data-act="full">全屏</button>' +
      '<button type="button" class="mini" data-act="help">怎么操作</button>' +
      '<button type="button" class="mini" data-act="reset">重置</button>' +
      '</header>';
  }

  function view() {
    if (state.stage === 'judge') return viewJudge();
    if (state.stage === 'redo') return viewRedo();
    return viewSort();
  }

  function viewSort() {
    var left = unplaced();
    if (state.sort.index >= left.length) state.sort.index = 0;
    var done = left.length === 0;
    var html = '<div class="layout-2">';
    if (done) {
      var names = stars().map(function (id) { return WIA.card(id).name; });
      html += '<article class="big-card"><h2>十二张都放好了</h2><p>先不要揭晓。请每组只准备讲最有争议的一张。</p>' +
        (names.length ? '<p class="callout">争议之星：' + names.map(WIA.esc).join('、') + '。两边票数最接近。</p>' : '<p>票数还少，就用各组自己争得最久的那张。</p>') +
        '<button type="button" class="vote-btn ai" data-act="stage" data-stage="judge">进入第 2 关</button></article>';
    } else {
      var id = left[state.sort.index];
      var card = WIA.card(id);
      var votes = state.sort.votes[id] || {};
      var close = (votes.ai || 0) > 0 && (votes.not || 0) > 0 && Math.min(votes.ai, votes.not) * 2 >= Math.max(votes.ai, votes.not);
      html += WIA.cardFace(card) ;
      html += '<div class="stack"><p class="foot-note">还剩 ' + left.length + ' 张。先让学生举手，再放进栏里。每举手一人点一次。</p>';
      if (close) html += '<p><span class="star">这张两边接近</span></p>';
      html += WIA.votePad(id, state.sort.votes[id], SIDES);
      html += '<div class="stepper"><button type="button" class="vote-btn ai" data-act="place" data-card="' + id + '" data-bin="ai">放入 AI 栏</button>' +
        '<button type="button" class="vote-btn not" data-act="place" data-card="' + id + '" data-bin="not">放入“不是 AI”</button></div>';
      html += '<div class="stepper"><button type="button" class="mini" data-act="cycle" data-dir="-1">上一张未放</button>' +
        '<button type="button" class="mini" data-act="cycle" data-dir="1">先跳过</button></div></div>';
    }
    html += '</div><div class="bin-row" style="margin-top:10px">' + bin('ai', 'AI', 'ai') + bin('not', '不是 AI', 'not') + '</div>';
    html += '<p class="foot-note">可拖卡片换栏。键盘：1 是 AI 加一票，2 不是 AI 加一票，A / N 放入两栏，← → 换未放置的卡。</p>';
    return html;
  }

  function bin(key, label, cls) {
    var ids = WIA.WALL.filter(function (id) { return state.sort.placed[id] === key; });
    return '<section class="bin ' + cls + '" data-bin="' + key + '"><h3>' + label + ' · ' + ids.length + '</h3>' +
      ids.map(function (id) {
        return WIA.chip(WIA.card(id)) + '<button type="button" class="mini" data-act="unplace" data-card="' + id + '">拿回</button>';
      }).join('') +
      '</section>';
  }

  function viewJudge() {
    var list = steps();
    if (state.judge.step < 0) state.judge.step = 0;
    if (state.judge.step >= list.length) state.judge.step = list.length - 1;
    var step = list[state.judge.step];
    var body = '';
    if (step.type === 'intro') {
      body = '<article class="big-card"><div class="big-art"><img src="../img/wia-judge-bot.jpg" alt="小判" style="height:120px;border-radius:24px"></div>' +
        '<h2>我是小判</h2><p>' + WIA.esc(WIA.copy.sim) + '</p>' +
        '<p>请先喂我 6 张已经标好的卡。我会对没见过的卡先按表面特征猜。猜错了，就用你们的话纠正我。</p></article>';
    } else if (step.type === 'train') {
      var card = WIA.card(step.id);
      var label = card.trainAs === 'ai' ? '是 AI' : '不是 AI';
      body = '<div class="layout-2">' + WIA.cardFace(card) +
        '<div class="stack"><p class="kicker">训练样本 ' + step.n + ' / 6</p>' +
        '<article class="card c-butter"><h3>老师喂的标签：' + label + '</h3><p>' + WIA.esc(card.why) + '</p></article>' +
        WIA.speech(WIA.judgeMiddle(step.id, state.judge.fixes), '小判记住了') +
        '</div></div>';
    } else if (step.type === 'notebook') {
      body = '<article class="big-card"><h2>小判的本子</h2><p>第三条是它多猜的。等一下陷阱卡会卡在这一条上。</p>' +
        WIA.notebookHtml(state.judge.fixes) + '</article>';
    } else if (step.type === 'trap') {
      body = trapBlock(step.id);
    } else if (step.type === 'lidar') {
      body = lidarBlock();
    } else {
      body = '<article class="big-card"><h2>收束</h2><p class="lead">' + WIA.esc(WIA.copy.close) + '</p>' +
        '<p class="callout">' + WIA.esc(WIA.copy.keyLine) + '</p>' +
        '<p>' + WIA.esc(WIA.copy.auto) + '</p><p>' + WIA.esc(WIA.copy.ai) + '</p>' +
        '<p class="foot-note">' + WIA.esc(WIA.copy.sim) + '</p>' +
        '<button type="button" class="vote-btn ai" data-act="stage" data-stage="redo">去第 3 关改口</button></article>' +
        '<h3>现在的本子</h3>' + WIA.notebookHtml(state.judge.fixes);
    }
    return '<div class="stepper"><button type="button" class="mini" data-act="step" data-dir="-1">上一步</button>' +
      '<b>第 2 关 · ' + (state.judge.step + 1) + ' / ' + list.length + '</b>' +
      '<button type="button" class="mini" data-act="step" data-dir="1">下一步</button></div>' + body;
  }

  function trapBlock(id) {
    var card = WIA.card(id);
    var shown = !!state.judge.revealed[id];
    var votes = state.judge.votes[id] || {};
    var total = (votes.ai || 0) + (votes.not || 0);
    var html = '<div class="layout-2">' + WIA.cardFace(card) + '<div class="stack">';
    html += '<p class="foot-note">先投票。票数为 0 也能让小判说，但课堂上请先举手。</p>';
    if (!total) html += '<p class="warn">还没有票。</p>';
    html += WIA.votePad(id, state.judge.votes[id], SIDES);
    if (!shown) {
      html += '<button type="button" class="vote-btn prog" data-act="reveal" data-card="' + id + '">请小判判断</button>';
    } else {
      html += WIA.speech(state.judge.first[id], '小判一开始说');
      var now = WIA.judgeMiddle(id, state.judge.fixes);
      if (now.why !== state.judge.first[id].why) html += WIA.speech(now, '纠正之后，小判改口');
      html += '<h3>学生怎么教它？点一句写进本子</h3><div class="fix-list">';
      WIA.FIX_LINES.forEach(function (line) {
        html += '<button type="button" data-act="fix" data-fix="' + line.id + '" class="' + (state.judge.fixes[line.id] ? 'on' : '') + '">' + WIA.esc(line.text) + '</button>';
      });
      html += '</div>';
      if (!state.judge.fixes[card.fix]) html += '<p class="warn">这张卡的那一句还没写上，小判会维持看走眼的判断。</p>';
      html += '<label class="foot-note">学生原话（可选）</label><textarea class="why-box" data-note="1">' + WIA.esc(state.judge.note) + '</textarea>';
    }
    html += '</div></div><h3>本子</h3>' + WIA.notebookHtml(state.judge.fixes);
    return html;
  }

  function lidarBlock() {
    var before = WIA.judgeMiddle('lidar', WIA.emptyFixes());
    var now = WIA.judgeMiddle('lidar', state.judge.fixes);
    var html = '<div class="layout-2">' + WIA.cardFace(WIA.card('lidar')) + '<div class="stack">';
    html += '<p>左边是还没写上“随机碰撞不是学习”时的说法。右边按现在的本子。</p>';
    html += '<div class="split-say">' + WIA.speech(before, '还没改本子') + WIA.speech(now, '现在的本子') + '</div>';
    if (state.judge.fixes.random) html += '<p class="callout">它把随机碰撞和建图优化分开了。请学生指出：哪一句才算“会学习”。</p>';
    else html += '<p class="warn">本子里还没有随机碰撞那一条，所以右边仍是“碰巧说对”。可以点下面那句，或回到扫地机器人那一步。</p>';
    html += '<div class="fix-list">';
    WIA.FIX_LINES.forEach(function (line) {
      html += '<button type="button" data-act="fix" data-fix="' + line.id + '" class="' + (state.judge.fixes[line.id] ? 'on' : '') + '">' + WIA.esc(line.text) + '</button>';
    });
    html += '</div></div></div>';
    return html;
  }

  function viewRedo() {
    ensureRedo();
    var subs = [['fix', '改原来的卡'], ['fresh', '两张新卡'], ['exit', '出口条']];
    var tabs = '<div class="subtabs">' + subs.map(function (item) {
      return '<button type="button" class="' + (state.redo.sub === item[0] ? 'on' : '') + '" data-act="sub" data-sub="' + item[0] + '">' + item[1] + '</button>';
    }).join('') + '</div>';
    if (state.redo.sub === 'fresh') return tabs + freshBlock();
    if (state.redo.sub === 'exit') return tabs + exitBlock();
    return tabs + reviseBlock();
  }

  function reviseBlock() {
    function column(key, label, cls) {
      var ids = WIA.WALL.filter(function (id) { return state.redo.placed[id] === key; });
      return '<section class="bin ' + cls + '" data-bin="' + key + '" data-scope="redo"><h3>' + label + '</h3>' +
        ids.map(function (id) {
          var changed = !!state.redo.revised[id];
          var why = state.redo.why[id] || '';
          return '<div class="redo-item"><div class="redo-row">' + WIA.chip(WIA.card(id), '') +
            (changed ? '<button type="button" class="why-preview' + (why ? '' : ' is-empty') + '" data-act="why-open" data-card="' + id + '">' + WIA.esc(whyPreviewText(why)) + '</button>' : '') +
            '<span class="redo-actions"><button type="button" class="mini" data-act="move" data-card="' + id + '" data-bin="ai">改到 AI</button>' +
            '<button type="button" class="mini" data-act="move" data-card="' + id + '" data-bin="not">改到不是 AI</button></span></div></div>';
        }).join('') + '</section>';
    }
    var aiIds = WIA.WALL.filter(function (id) { return state.redo.placed[id] === 'ai'; });
    var notIds = WIA.WALL.filter(function (id) { return state.redo.placed[id] === 'not'; });
    var idle = WIA.WALL.filter(function (id) { return !state.redo.placed[id]; });
    var one = aiIds.length === 0 || notIds.length === 0;
    return '<p class="scroll-hint" id="redo-scroll-hint" hidden>下面还有卡片和改口按钮，请向下滚动。</p>' +
      '<p class="foot-note">把第 1 关的结果搬过来了。点改口后在同一行写原因；点进原因框从开头看完并修改。也可直接拖到另一栏。</p>' +
      (idle.length ? '<p class="warn">还有 ' + idle.length + ' 张在第 1 关没放。可以在这里补放。</p><div class="pool">' + idle.map(function (id) {
        return '<button type="button" class="mini" data-act="move" data-card="' + id + '" data-bin="ai">AI · ' + WIA.esc(WIA.card(id).name) + '</button>' +
          '<button type="button" class="mini" data-act="move" data-card="' + id + '" data-bin="not">不是 · ' + WIA.esc(WIA.card(id).name) + '</button>';
      }).join('') + '</div>' : '') +
      '<div class="bin-row' + (one ? ' redo-one' : '') + '">' +
      (aiIds.length ? column('ai', 'AI', 'ai') : '') +
      (notIds.length ? column('not', '不是 AI', 'not') : '') + '</div>';
  }

  function freshBlock() {
    return '<div class="grid g2">' + WIA.FRESH.map(function (id) {
      var card = WIA.card(id);
      var shown = state.redo.freshShown[id];
      return '<div class="stack">' + WIA.cardFace(card) +
        WIA.votePad(id, state.redo.freshVotes[id], SIDES) +
        '<div class="stepper"><button type="button" class="mini" data-act="freshplace" data-card="' + id + '" data-bin="ai">全班放 AI</button>' +
        '<button type="button" class="mini" data-act="freshplace" data-card="' + id + '" data-bin="not">全班放不是 AI</button>' +
        '<button type="button" class="mini" data-act="ask" data-card="' + id + '">问问小判</button></div>' +
        (state.redo.freshPlaced[id] ? '<p>全班目前放在：' + (state.redo.freshPlaced[id] === 'ai' ? 'AI' : '不是 AI') + '</p>' : '') +
        (shown ? WIA.speech(WIA.judgeMiddle(id, state.judge.fixes), '小判') : '<p class="foot-note">先投票、先说理由，再问小判。</p>') +
        '</div>';
    }).join('') + '</div>';
  }

  function exitBlock() {
    var html = '<div class="grid g2"><article class="card c-butter"><h3>一句话</h3><p>AI 和自动化最大的区别是 ______。</p></article>' +
      '<article class="card c-lav"><h3>一个问题</h3><p>我还想知道 ______。</p></article></div>';
    html += '<p class="callout">' + WIA.esc(WIA.copy.keyLine) + '</p>';
    html += '<button type="button" class="vote-btn prog" data-act="answerkey">' + (state.redo.revealed ? '藏起参考归属' : '老师揭晓参考归属') + '</button>';
    if (state.redo.revealed) {
      html += '<table><thead><tr><th>卡</th><th>参考</th><th>第 3 关目前</th></tr></thead><tbody>';
      WIA.WALL.concat(WIA.FRESH).forEach(function (id) {
        var card = WIA.card(id);
        var ref = card.middle === 'ai' ? 'AI' : '不是 AI';
        var got = (WIA.FRESH.indexOf(id) >= 0 ? state.redo.freshPlaced[id] : state.redo.placed[id]);
        var gotLabel = got === 'ai' ? 'AI' : got === 'not' ? '不是 AI' : '还没放';
        html += '<tr><td>' + WIA.esc(card.name) + '<br><small>' + WIA.esc(card.limit) + '</small></td><td>' + ref + '</td><td>' + gotLabel + '</td></tr>';
      });
      html += '</tbody></table>';
    }
    return html;
  }

  function help() {
    return '<div class="help" data-act="help"><div class="panel" data-stop="1"><h2>老师怎么操作</h2>' +
      '<ul><li>学生举手，你点加号。点错用减 1。</li><li>第 1 关放完不揭晓。争议之星只表示票接近。</li><li>第 2 关先喂 6 张，再对陷阱卡投票，然后才点“请小判判断”。</li><li>小判是课堂模拟，说法写死在网页里。</li><li>键盘：1 / 2 投票，A 放入 AI，N 放入不是 AI，← → 换卡或换步骤。</li></ul>' +
      '<button type="button" class="mini" data-act="help">关闭</button></div></div>';
  }

  function currentCard() {
    if (state.stage === 'sort') {
      var left = unplaced();
      if (!left.length) return null;
      if (state.sort.index >= left.length) state.sort.index = 0;
      return left[state.sort.index];
    }
    if (state.stage === 'judge') {
      var step = steps()[state.judge.step];
      if (!step) return null;
      if (step.type === 'trap') return step.id;
      if (step.type === 'lidar') return 'lidar';
    }
    return null;
  }

  document.getElementById('app').addEventListener('click', function (event) {
    var btn = event.target.closest('[data-act]');
    if (!btn) return;
    if (btn.dataset.act === 'help' && event.target.closest('[data-stop]') && event.target !== btn && !event.target.closest('button')) return;
    var act = btn.dataset.act;
    if (act === 'why-open') { openWhy(btn.dataset.card); return; }
    if (act === 'stage') setStage(btn.dataset.stage);
    else if (act === 'help') { state.help = !state.help; render(); }
    else if (act === 'full') {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen();
      else document.exitFullscreen();
    } else if (act === 'reset') {
      if (confirm('清空这三关的投票和分类？')) {
        localStorage.removeItem(KEY);
        state = initial();
        render();
      }
    } else if (act === 'vote') {
      var bucket = state.stage === 'judge' ? state.judge.votes : state.stage === 'redo' ? state.redo.freshVotes : state.sort.votes;
      addVote(bucket, btn.dataset.card, btn.dataset.side, Number(btn.dataset.dir));
      save(); render();
    } else if (act === 'place') {
      state.sort.placed[btn.dataset.card] = btn.dataset.bin;
      save(); render();
    } else if (act === 'unplace') {
      delete state.sort.placed[btn.dataset.card];
      save(); render();
    } else if (act === 'cycle') {
      var left = unplaced();
      if (left.length) state.sort.index = (state.sort.index + Number(btn.dataset.dir) + left.length) % left.length;
      save(); render();
    } else if (act === 'step') {
      state.judge.step += Number(btn.dataset.dir);
      save(); render();
    } else if (act === 'reveal') {
      var id = btn.dataset.card;
      if (!state.judge.first[id]) state.judge.first[id] = WIA.judgeMiddle(id, state.judge.fixes);
      state.judge.revealed[id] = true;
      save(); render();
    } else if (act === 'fix') {
      state.judge.fixes = WIA.applyFix(state.judge.fixes, btn.dataset.fix);
      save(); render();
    } else if (act === 'sub') {
      state.redo.sub = btn.dataset.sub;
      save(); render();
    } else if (act === 'move') {
      ensureRedo();
      var before = state.sort.placed[btn.dataset.card] || '';
      state.redo.placed[btn.dataset.card] = btn.dataset.bin;
      if (btn.dataset.bin !== before) state.redo.revised[btn.dataset.card] = true;
      save(); render();
    } else if (act === 'freshplace') {
      state.redo.freshPlaced[btn.dataset.card] = btn.dataset.bin;
      save(); render();
    } else if (act === 'ask') {
      state.redo.freshShown[btn.dataset.card] = true;
      save(); render();
    } else if (act === 'answerkey') {
      state.redo.revealed = !state.redo.revealed;
      save(); render();
    }
  });

  document.getElementById('app').addEventListener('input', function (event) {
    if (event.target.dataset.why) {
      state.redo.why[event.target.dataset.why] = event.target.value;
      save();
    }
    if (event.target.dataset.note) {
      state.judge.note = event.target.value;
      save();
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
    var binEl = event.target.closest('[data-bin]');
    if (!binEl) return;
    event.preventDefault();
    var id = event.dataTransfer.getData('text/plain');
    if (!id) return;
    if (binEl.dataset.scope === 'redo') {
      ensureRedo();
      var before = state.sort.placed[id] || '';
      state.redo.placed[id] = binEl.dataset.bin;
      if (binEl.dataset.bin !== before) state.redo.revised[id] = true;
    } else {
      state.sort.placed[id] = binEl.dataset.bin;
    }
    save();
    render();
  });

  document.addEventListener('keydown', function (event) {
    if (event.repeat) return;
    if (event.target.closest('input, textarea')) return;
    var id = currentCard();
    if (event.key === '1' && id && state.stage !== 'redo') {
      addVote(state.stage === 'judge' ? state.judge.votes : state.sort.votes, id, 'ai', 1);
      save(); render();
    } else if (event.key === '2' && id && state.stage !== 'redo') {
      addVote(state.stage === 'judge' ? state.judge.votes : state.sort.votes, id, 'not', 1);
      save(); render();
    } else if ((event.key === 'a' || event.key === 'A') && state.stage === 'sort' && id) {
      state.sort.placed[id] = 'ai'; save(); render();
    } else if ((event.key === 'n' || event.key === 'N') && state.stage === 'sort' && id) {
      state.sort.placed[id] = 'not'; save(); render();
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      var dir = event.key === 'ArrowRight' ? 1 : -1;
      if (state.stage === 'sort') {
        var left = unplaced();
        if (left.length) state.sort.index = (state.sort.index + dir + left.length) % left.length;
      } else if (state.stage === 'judge') state.judge.step += dir;
      save(); render();
    } else if (event.key === '?' || event.key === 'h') {
      state.help = !state.help; render();
    }
  });

  render();
})();
