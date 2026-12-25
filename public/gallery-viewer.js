// Gallery picture viewer: Previous / Next / Close, keyboard arrows, swipe, and the phone's Back button.
// Without this script the pictures still open as plain links.
(function () {
  var links = [].slice.call(document.querySelectorAll('[data-gallery] .card > a'));
  if (!links.length || !window.HTMLDialogElement) return;
  var d = document.createElement('dialog');
  d.className = 'lb';
  d.setAttribute('aria-label', 'Picture viewer');
  d.innerHTML = '<div class="lb-in"><div class="lb-top"><div class="lb-title" aria-live="polite"></div><button class="btn btn-sm" type="button" data-close>✕ Close</button></div>' +
    '<div class="lb-pic"><img alt=""></div>' +
    '<div class="lb-bar"><button class="btn btn-sm" type="button" data-prev aria-label="Previous picture">←<span class="lb-word">Prev</span></button><span class="lb-count"></span><button class="btn btn-sm" type="button" data-next aria-label="Next picture"><span class="lb-word">Next</span>→</button></div></div>';
  document.body.appendChild(d);
  var img = d.querySelector('img'), title = d.querySelector('.lb-title'), count = d.querySelector('.lb-count');
  var box = d.querySelector('.lb-in'), i = 0, timer = 0;
  var sideways = window.matchMedia('(orientation:landscape) and (max-height:560px)');

  // Sideways: buttons show for a moment, then fade; a tap on the picture brings them back.
  function wake() {
    box.classList.remove('lb-quiet');
    clearTimeout(timer);
    timer = setTimeout(function () { box.classList.add('lb-quiet'); }, 2500);
  }
  // Hides the browser's own bars where the phone allows it (Android; iPhone Safari does not).
  function fullScreen() {
    if (!d.open || !sideways.matches || document.fullscreenElement || !box.requestFullscreen) return;
    var p = box.requestFullscreen(); if (p && p.catch) p.catch(function () {});
  }
  function leaveFullScreen() {
    if (document.fullscreenElement === box) { var p = document.exitFullscreen(); if (p && p.catch) p.catch(function () {}); }
  }
  function turned() {
    if (!d.open) return;
    wake();
    if (sideways.matches) fullScreen();
    else if (!screen.orientation || /^portrait/.test(screen.orientation.type)) leaveFullScreen();
  }
  if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', turned);
  sideways.addEventListener('change', turned);

  function show(n) {
    i = (n + links.length) % links.length;
    wake();
    var small = links[i].querySelector('img'), full = links[i].href;
    title.textContent = small.alt;
    count.textContent = (i + 1) + ' of ' + links.length;
    img.alt = small.alt;
    img.width = small.getAttribute('width');
    img.height = small.getAttribute('height');
    img.src = small.src;              // small copy straight away, full size once it has arrived
    var big = new Image(), at = i;
    big.onload = function () { if (i === at) img.src = full; };
    big.src = full;
  }
  function close() { if (history.state && history.state.lb) history.back(); else d.close(); }

  links.forEach(function (a, k) {
    a.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      show(k);
      d.showModal();
      fullScreen();
      document.documentElement.classList.add('lb-lock');
      history.pushState({ lb: 1 }, '');
    });
  });
  window.addEventListener('popstate', function () { if (d.open) d.close(); });
  d.addEventListener('close', function () {
    clearTimeout(timer);
    leaveFullScreen();
    document.documentElement.classList.remove('lb-lock');
    links[i].focus();
  });
  d.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
  d.querySelector('[data-close]').addEventListener('click', close);
  d.querySelector('[data-prev]').addEventListener('click', function () { show(i - 1); });
  d.querySelector('[data-next]').addEventListener('click', function () { show(i + 1); });
  d.querySelector('.lb-pic').addEventListener('click', function () {
    if (box.classList.contains('lb-quiet') || !sideways.matches) wake();
    else { clearTimeout(timer); box.classList.add('lb-quiet'); }
    fullScreen();
  });
  d.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { show(i + 1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { show(i - 1); e.preventDefault(); }
  });

  // one-finger swipe (ignored while pinch-zoomed)
  var x = null, y = null;
  d.addEventListener('touchstart', function (e) {
    var zoomed = window.visualViewport && visualViewport.scale > 1.05;
    if (e.touches.length > 1 || zoomed) { x = null; return; }
    x = e.touches[0].clientX; y = e.touches[0].clientY;
  }, { passive: true });
  // stop a sideways swipe also setting off the browser's own "go back" gesture
  d.addEventListener('touchmove', function (e) {
    if (x === null) return;
    if (e.touches.length > 1) { x = null; return; }
    if (e.cancelable && Math.abs(e.touches[0].clientX - x) > Math.abs(e.touches[0].clientY - y)) e.preventDefault();
  }, { passive: false });
  d.addEventListener('touchend', function (e) {
    if (x === null) return;
    var dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
    x = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) show(dx < 0 ? i + 1 : i - 1);
  });
})();
