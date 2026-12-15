(function () {
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  if (!slides.length) return;
  var i = 0;
  var overview = document.getElementById('overview');
  var grid = document.getElementById('ovGrid');

  slides.forEach(function (slide, idx) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ov-item';
    btn.dataset.go = String(idx);
    var section = slide.getAttribute('data-section') || '';
    var title = slide.getAttribute('data-title') || '';
    btn.innerHTML = '<b>' + String(idx + 1).padStart(2, '0') + ' · ' + section + '</b>' + title;
    btn.addEventListener('click', function () {
      go(idx);
      overview.classList.remove('open');
    });
    grid.appendChild(btn);
  });

  function go(n) {
    i = Math.max(0, Math.min(slides.length - 1, n));
    slides.forEach(function (slide, idx) {
      slide.classList.toggle('is-active', idx === i);
    });
    document.getElementById('pageInd').textContent = (i + 1) + ' / ' + slides.length;
    document.getElementById('bar').style.width = ((i + 1) / slides.length * 100) + '%';
    document.getElementById('chip').textContent = slides[i].getAttribute('data-section') || '';
    document.getElementById('prev').disabled = i === 0;
    document.getElementById('next').disabled = i === slides.length - 1;
    Array.prototype.forEach.call(grid.children, function (btn) {
      btn.classList.toggle('cur', Number(btn.dataset.go) === i);
    });
    if (location.hash !== '#' + (i + 1)) history.replaceState(null, '', '#' + (i + 1));
    slides[i].scrollTop = 0;
  }

  document.getElementById('prev').addEventListener('click', function () { go(i - 1); });
  document.getElementById('next').addEventListener('click', function () { go(i + 1); });
  document.getElementById('ovBtn').addEventListener('click', function () { overview.classList.toggle('open'); });
  document.getElementById('notesBtn').addEventListener('click', function () {
    document.body.classList.toggle('show-tnotes');
    this.classList.toggle('is-on', document.body.classList.contains('show-tnotes'));
  });

  document.addEventListener('click', function (event) {
    var btn = event.target.closest('[data-reveal]');
    if (!btn) return;
    var panel = document.getElementById(btn.getAttribute('data-reveal'));
    if (!panel) return;
    panel.hidden = !panel.hidden;
    btn.textContent = panel.hidden ? (btn.getAttribute('data-closed') || '点击揭晓') : (btn.getAttribute('data-open') || '先藏起来');
  });

  document.addEventListener('keydown', function (event) {
    var typing = event.target.closest('input, textarea, select');
    if (typing) return;
    if (event.key === 'ArrowRight' || event.key === 'PageDown' || event.key === ' ') {
      if (event.target.closest('button, a') && event.key === ' ') return;
      event.preventDefault();
      go(i + 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
      event.preventDefault();
      go(i - 1);
    } else if (event.key === 'Home') {
      go(0);
    } else if (event.key === 'End') {
      go(slides.length - 1);
    } else if (event.key === 'o' || event.key === 'O') {
      overview.classList.toggle('open');
    } else if (event.key === 'Escape') {
      overview.classList.remove('open');
    } else if (event.key === 't' || event.key === 'T') {
      document.getElementById('notesBtn').click();
    }
  });

  var start = parseInt(String(location.hash || '').slice(1), 10);
  go((start || 1) - 1);
})();
