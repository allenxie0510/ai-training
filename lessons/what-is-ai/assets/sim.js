/* 课堂模拟判断器。结果全部写死，不联网，同一输入永远得到同一输出。 */
(function (root) {
  var W = root.WIA;
  if (!W) throw new Error('请先载入 cards.js');

  var COPY = {
    keyLine: '自动化是“人教它怎么做”，AI 是“它自己从例子里学会怎么做”。',
    auto: '自动化：人提前把规则写死，机器按固定流程执行。它不因经验改变，做一万次和做第一次一模一样。',
    ai: 'AI：从数据中学习模式，并据此调整判断或行为。它“见过”足够多的例子之后，能对没见过的新情况做出推断。',
    program: '普通程序：执行明确指令，不涉及学习或推断。',
    sim: '这是课堂模拟，不是真的大模型。判断写在网页里，不联网，每次结果都一样。',
    close: '小判刚才做的事，就是从例子里找规律：我们纠正它之后，它调整了判断。自动感应马桶不会因为你说“你错了”就改变冲水时机。'
  };

  function emptyFixes() {
    return { sense: false, preset: false, random: false, button: false, mechanism: false, lidar: false };
  }

  function anyMechanism(fixes) {
    return !!(fixes.sense || fixes.preset || fixes.random || fixes.button || fixes.mechanism);
  }

  function pack(card, guess, correct, reasonOk, conf, basis, why, caveat) {
    return {
      id: card.id,
      guess: guess,
      correct: !!correct,
      reasonOk: !!reasonOk,
      conf: conf,
      basis: basis,
      why: why,
      caveat: caveat || ''
    };
  }

  var SURFACE = {
    sense: ['它会感应，所以我猜是 AI。', 86, '表面特征：会感应'],
    robot: ['它是机器人，所以我猜是 AI。', 77, '表面特征：叫机器人'],
    moves: ['它会自己动，所以我猜是 AI。', 88, '表面特征：会动'],
    auto: ['它会自动运行，所以我猜是 AI。', 72, '表面特征：自动']
  };

  function judgeMiddle(cardId, fixes) {
    var card = W.card(cardId);
    if (!card) throw new Error('没有这张卡：' + cardId);
    fixes = Object.assign(emptyFixes(), fixes || {});

    if (card.train) {
      var remembered = card.trainAs === 'ai' ? '是 AI' : '不是 AI';
      return pack(card, card.trainAs, true, true, 94, '训练样本里的标签',
        '这张你喂过我，我按标签记住了：' + remembered + '。' + card.why);
    }

    if (card.id === 'lidar') {
      if (fixes.random || fixes.lidar) {
        return pack(card, 'ai', true, true, 93, '从经验里优化路径',
          '它会建图、避障，并按走过的经验优化下一次的路。这和随机碰撞不一样。',
          '');
      }
      return pack(card, 'ai', true, false, 80, '表面特征：会动、像机器人',
        '它会自己动，又像机器人，所以我猜是 AI。',
        '结论碰巧对了，理由还是表面特征。');
    }

    if (card.id === 'digits') {
      if (anyMechanism(fixes)) {
        return pack(card, 'ai', true, true, 90, '从数据里学习',
          '它看过很多手写数字的例子，才能判断一个新的字。这是从数据里学习，不是看它会不会动。');
      }
      return pack(card, 'not', false, false, 64, '表面特征：不会动',
        '它不会感应，也不会自己跑，也不像推荐或换脸。我猜它不是 AI。',
        '这是刚训练完、还没被纠正时的判断。');
    }

    if (card.fix) {
      if (fixes[card.fix]) {
        return pack(card, 'not', true, true, 92, '按纠错后的机制', card.why);
      }
      var surf = SURFACE[card.fool];
      return pack(card, 'ai', false, false, surf[1], surf[2], surf[0], '这一判看走眼了。');
    }

    if (card.id === 'douyin') {
      return pack(card, 'ai', true, true, 90, '和训练里的推荐是同一类',
        '它会根据看过的例子调整下一条，和短视频推荐算法是同一件事。');
    }
    if (card.id === 'vending') {
      return pack(card, 'not', true, true, 90, '固定出货流程',
        '投币或扫码之后按固定流程出货，不会因为卖过什么就改变规则。');
    }
    if (card.id === 'sortprog') {
      return pack(card, 'not', true, true, 91, '明确指令', card.why);
    }
    if (card.high === 'depends') {
      return pack(card, 'not', false, false, 40, '还不能判',
        '只看名字我会猜。请先说清是哪一种做法。',
        '边界卡没有单一答案。');
    }

    if (card.middle === 'ai') {
      return pack(card, 'ai', true, true, 90, '从数据里学习', card.why);
    }
    return pack(card, 'not', true, true, 88, '固定规则', card.why);
  }

  function notebook(fixes) {
    fixes = Object.assign(emptyFixes(), fixes || {});
    var any = anyMechanism(fixes);
    var lines = [
      { ok: true, struck: false, text: '会推荐、会听懂人话、会换脸 → 先算 AI' },
      { ok: true, struck: false, text: '只会保温、只会按公式、只会按时间切换 → 先算不是 AI' },
      { ok: false, struck: any, text: '只要会感应、会自己动，或者叫机器人、会自动 → 我也先算 AI' }
    ];
    if (any) lines.push({ ok: true, struck: false, text: '不能只看感应、会动、机器人、自动。要看它会不会从经验里改变做法。' });
    W.FIX_LINES.forEach(function (line) {
      if (fixes[line.id]) lines.push({ ok: true, struck: false, text: line.text });
    });
    if (fixes.lidar) lines.push({ ok: true, struck: false, text: '会建图并优化路径，和随机碰撞不同 → 是 AI。' });
    return lines;
  }

  function applyFix(fixes, fixId) {
    var next = Object.assign(emptyFixes(), fixes || {});
    if (fixId) next[fixId] = true;
    return next;
  }

  function applyCriterion(cardId, criterionId, fixes) {
    var card = W.card(cardId);
    var criterion = null;
    W.CRITERIA.forEach(function (item) { if (item.id === criterionId) criterion = item; });
    if (!card || !criterion) throw new Error('无法纠错');
    if (criterion.kind === 'surface') {
      return {
        fixes: Object.assign(emptyFixes(), fixes || {}),
        changed: false,
        note: '那我还是看表面特征，这张卡维持原判。'
      };
    }
    var next = Object.assign(emptyFixes(), fixes || {});
    next.mechanism = true;
    if (card.fix) next[card.fix] = true;
    if (card.id === 'lidar') next.lidar = true;
    var written = '我改用机制来判：' + criterion.text + '。';
    if (card.fix) {
      W.FIX_LINES.forEach(function (line) {
        if (line.id === card.fix) written = '我把这条写进本子：' + line.text;
      });
    }
    if (card.id === 'lidar') written = '我把这条写进本子：会建图并按经验优化路径的，才和随机碰撞不同，这是 AI。';
    if (card.id === 'digits') written = '我把这条写进本子：看过很多例子才能认新的字，这是从数据里学习，是 AI。';
    return { fixes: next, changed: true, note: written };
  }

  W.copy = COPY;
  W.emptyFixes = emptyFixes;
  W.judgeMiddle = judgeMiddle;
  W.notebook = notebook;
  W.applyFix = applyFix;
  W.applyCriterion = applyCriterion;

  if (typeof module !== 'undefined' && module.exports) module.exports = W;
})(typeof globalThis !== 'undefined' ? globalThis : this);
