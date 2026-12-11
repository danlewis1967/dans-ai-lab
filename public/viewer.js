// Slideshow / comic viewer: buttons, dots, keyboard arrows and swipe
(function () {
  var v = document.querySelector('.viewer');
  if (!v) return;
  var slides = v.querySelectorAll('.slide');
  var dots = v.querySelectorAll('.dots button');
  var caps = JSON.parse(v.getAttribute('data-captions') || '[]');
  var capEl = v.querySelector('.slide-caption');
  var nEl = v.querySelector('[data-n]');
  var nextBtn = v.querySelector('[data-next]');
  var i = 0;

  function show(n) {
    i = Math.max(0, Math.min(slides.length - 1, n));
    slides.forEach(function (s, k) { s.classList.toggle('active', k === i); });
    dots.forEach(function (d, k) { if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    if (capEl) capEl.textContent = caps[i] || '';
    if (nEl) nEl.textContent = i + 1;
    if (nextBtn) nextBtn.textContent = i === slides.length - 1 ? 'Start again ↺' : 'Next →';
    if (history.replaceState) history.replaceState(null, '', '#' + (i + 1));
  }
  function next() { show(i === slides.length - 1 ? 0 : i + 1); }
  function prev() { show(i - 1); }

  v.querySelector('[data-prev]').addEventListener('click', prev);
  nextBtn.addEventListener('click', next);
  dots.forEach(function (d, k) { d.addEventListener('click', function () { show(k); }); });

  document.addEventListener('keydown', function (e) {
    if (v.classList.contains('strip-mode')) return;
    var t = e.target.tagName;
    if (t === 'INPUT' || t === 'TEXTAREA') return;
    if (e.key === 'ArrowRight') { next(); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { prev(); e.preventDefault(); }
  });

  // swipe
  var stage = v.querySelector('.stage'), x0 = null, y0 = null;
  stage.addEventListener('pointerdown', function (e) { x0 = e.clientX; y0 = e.clientY; });
  stage.addEventListener('pointerup', function (e) {
    if (x0 === null) return;
    var dx = e.clientX - x0, dy = e.clientY - y0;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? next() : prev(); }
    else if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
      var r = stage.getBoundingClientRect();
      (e.clientX - r.left) < r.width / 3 ? prev() : next();
    }
    x0 = null;
  });

  var stripBtn = v.querySelector('[data-strip]');
  stripBtn.addEventListener('click', function () {
    var on = v.classList.toggle('strip-mode');
    stripBtn.textContent = on ? 'Back to slideshow' : 'See the whole strip';
  });

  var start = parseInt((location.hash || '').slice(1), 10);
  if (start >= 1 && start <= slides.length) show(start - 1);
})();
