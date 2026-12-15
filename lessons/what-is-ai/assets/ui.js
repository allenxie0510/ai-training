(function (root) {
  var W = root.WIA;
  if (!W) throw new Error('请先载入 cards.js');

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
    });
  }

  function cardFace(card, limitText) {
    return '<article class="big-card">' +
      '<div class="big-art">' + W.icon(card.id) + '</div>' +
      '<h2>' + esc(card.name) + '</h2>' +
      '<p class="en">' + esc(card.en) + '</p>' +
      '<p>' + esc(card.short) + '</p>' +
      '<p class="limit">' + esc(limitText || card.limit) + '</p>' +
      '</article>';
  }

  function bars(rows) {
    var max = 1;
    rows.forEach(function (r) { if (r.n > max) max = r.n; });
    return '<div class="bars">' + rows.map(function (r) {
      return '<div class="bar-row"><span>' + esc(r.label) + '</span>' +
        '<div class="bar-track"><i style="width:' + (r.n / max * 100) + '%;background:' + r.color + '"></i></div>' +
        '<b>' + r.n + '</b></div>';
    }).join('') + '</div>';
  }

  function tally(votes, sides) {
    var t = {};
    sides.forEach(function (s) { t[s.id] = (votes && votes[s.id]) || 0; });
    return t;
  }

  function votePad(cardId, votes, sides) {
    var t = tally(votes, sides);
    return '<div class="vote-pad" data-card="' + esc(cardId) + '">' +
      sides.map(function (s) {
        return '<div class="vote-col">' +
          '<button type="button" class="vote-btn ' + s.cls + '" data-act="vote" data-card="' + esc(cardId) + '" data-side="' + s.id + '" data-dir="1">' +
          esc(s.label) + ' <kbd>+1</kbd></button>' +
          '<div class="vote-sub"><span><b>' + t[s.id] + '</b> 人举手</span>' +
          '<button type="button" class="mini" data-act="vote" data-card="' + esc(cardId) + '" data-side="' + s.id + '" data-dir="-1">减 1</button></div>' +
          '</div>';
      }).join('') +
      '</div>' +
      bars(sides.map(function (s) { return { label: s.label, n: t[s.id], color: s.color }; }));
  }

  function speech(v, title) {
    var tone = v.reasonOk ? 'ok' : (v.correct ? 'luck' : 'bad');
    var guess = v.guess === 'ai' ? '是 AI' : '不是 AI';
    return '<div class="speech ' + tone + '">' +
      '<div class="who">' + esc(title || '小判') + ' · 课堂模拟</div>' +
      '<p class="why">' + esc(v.why) + '</p>' +
      '<p class="meta">判断：<b>' + guess + '</b> · 依据：' + esc(v.basis) + ' · 把握 ' + v.conf + '%（剧本，不是真模型）</p>' +
      (v.caveat ? '<p class="caveat">' + esc(v.caveat) + '</p>' : '') +
      '</div>';
  }

  function notebookHtml(fixes) {
    return '<ol class="notebook">' + W.notebook(fixes).map(function (line) {
      return '<li class="' + (line.ok ? 'ok' : 'bad') + (line.struck ? ' struck' : '') + '">' + esc(line.text) + '</li>';
    }).join('') + '</ol>';
  }

  function chip(card, extra) {
    return '<span class="chip-card" draggable="true" data-drag="' + esc(card.id) + '">' +
      W.icon(card.id) + '<span>' + esc(card.name) + (extra ? '<small>' + esc(extra) + '</small>' : '') + '</span></span>';
  }

  W.esc = esc;
  W.cardFace = cardFace;
  W.bars = bars;
  W.votePad = votePad;
  W.speech = speech;
  W.notebookHtml = notebookHtml;
  W.chip = chip;
})(typeof globalThis !== 'undefined' ? globalThis : this);
