// Dan's AI Lab — shared bits
(function () {
  var toast = document.querySelector('.toast');
  function say(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(function () { toast.classList.remove('show'); }, 2200);
  }
  window.labToast = say;

  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  document.querySelectorAll('[data-share]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var data = { title: document.title, url: location.href };
      if (navigator.share) {
        navigator.share(data).catch(function () {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(location.href).then(function () { say('Link copied. Paste it into WhatsApp or a text.'); });
      } else {
        prompt('Copy this link:', location.href);
      }
    });
  });

  // Let the current menu item scroll into view on small screens
  var cur = document.querySelector('.main-nav [aria-current=page]');
  if (cur && cur.scrollIntoView && window.innerWidth < 640) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
  // Pop-out pictures: a link with data-popout="id" opens <dialog id="id">. Without JS it just opens the picture.
  document.querySelectorAll('[data-popout]').forEach(function (link) {
    var dlg = document.getElementById(link.getAttribute('data-popout'));
    if (!dlg || typeof dlg.showModal !== 'function') return;
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var busy = false;
    function openPop() {
      dlg.showModal();
      if (still) return;
      // work out where the button is relative to the middle of the picture, then start from there
      var b = link.getBoundingClientRect(), d = dlg.getBoundingClientRect();
      dlg.style.setProperty('--fx', (b.left + b.width / 2 - (d.left + d.width / 2)) + 'px');
      dlg.style.setProperty('--fy', (b.top + b.height / 2 - (d.top + d.height / 2)) + 'px');
      dlg.style.setProperty('--fs', Math.max(.08, b.width / d.width));
      dlg.classList.add('from-btn');
      void dlg.offsetHeight;                       // let the browser see the starting position
      dlg.classList.remove('from-btn');            // ...then glide to the full-size position
      dlg.classList.add('is-in');
    }
    function closePop() {
      if (busy || !dlg.open) return;
      if (still) { dlg.close(); return; }
      busy = true;
      var b = link.getBoundingClientRect(), d = dlg.getBoundingClientRect();
      dlg.style.setProperty('--fx', (b.left + b.width / 2 - (d.left + d.width / 2)) + 'px');
      dlg.style.setProperty('--fy', (b.top + b.height / 2 - (d.top + d.height / 2)) + 'px');
      dlg.style.setProperty('--fs', Math.max(.08, b.width / d.width));
      dlg.classList.add('is-closing');
      dlg.classList.remove('is-in');
      dlg.classList.add('from-btn');               // shrink and float back down to the button
      setTimeout(function () { dlg.close(); dlg.classList.remove('is-closing', 'from-btn'); busy = false; }, 680);
    }
    link.addEventListener('click', function (e) { e.preventDefault(); openPop(); });
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); closePop(); });   // Esc key
    dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.hasAttribute('data-close')) closePop(); });
  });

  // "Why I distribute..." button: wiggles to get attention until it has been clicked once (remembered on this device).
  var wig = document.querySelector('[data-wiggle]');
  if (wig) {
    try { if (localStorage.getItem('labWhySeen') === '1') wig.classList.add('seen'); } catch (e) {}
    wig.addEventListener('click', function () {
      wig.classList.add('seen');
      try { localStorage.setItem('labWhySeen', '1'); } catch (e) {}
    });
  }

})();
