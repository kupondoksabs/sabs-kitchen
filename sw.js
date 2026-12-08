/* SABS Kitchen - service worker. Naikkan nomor VERSI setiap kali file aplikasi diperbarui. */
const VERSI = 'sabs-v1';
const SHELL = ['./', 'index.html', 'config.js', 'pwa-shim.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
const NO_CACHE = /(^|\.)script\.google\.com$|(^|\.)script\.googleusercontent\.com$|(^|\.)drive\.google\.com$|(^|\.)googleusercontent\.com$/;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSI).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSI).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (NO_CACHE.test(u.hostname)) return;

  // Halaman: ambil versi terbaru dulu, cadangan dari cache bila offline
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(res => {
      const cp = res.clone();
      caches.open(VERSI).then(c => c.put('index.html', cp));
      return res;
    }).catch(() => caches.match('index.html').then(m => m || caches.match('./'))));
    return;
  }

  // Aset lain (termasuk Chart.js, SheetJS, font): pakai cache, perbarui di latar belakang
  e.respondWith(caches.match(r).then(hit => {
    const net = fetch(r).then(res => {
      if (res && (res.ok || res.type === 'opaque')) { const cp = res.clone(); caches.open(VERSI).then(c => c.put(r, cp)); }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});