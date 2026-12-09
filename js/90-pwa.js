/* Tombol "Instal Aplikasi". Service worker didaftarkan oleh pwa-shim.js. */
(function () {
  var deferredPrompt = null, btn = document.getElementById('btnInstall');
  if (!btn) return;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferredPrompt = e; btn.style.display = 'block'; });
  btn.addEventListener('click', function () {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(function () { deferredPrompt = null; btn.style.display = 'none'; });
  });
  window.addEventListener('appinstalled', function () { btn.style.display = 'none'; });
})();
