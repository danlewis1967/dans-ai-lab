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
})();
