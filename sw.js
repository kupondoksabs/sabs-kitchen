const CACHE = 'sabs-kitchen-v5'; // naikkan versi (v4, v5...) setiap kali update file
const V = '?v=6';
const CSS = ['00-base', '10-tampilan', '20-edit', '30-kelola', '40-app', '50-fitur', '60-mobile'].map((n) => './css/' + n + '.css' + V);
const JS = ['00-libs', '10-core', '20-tambahan', '30-edit', '40-kelola', '50-app', '60-fitur', '90-pwa'].map((n) => './js/' + n + '.js' + V);
const ASSETS = ['./', './index.html', './config.js', './pwa-shim.js', './manifest.json', './icons/icon-192.png', './icons/icon-512.png'].concat(CSS, JS);
// Pustaka CDN versi tetap: cukup di-cache selamanya (Chart.js, xlsx, font)
const CDN = /^https:\/\/(cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(ASSETS.map((u) => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return; // panggilan API (POST) tidak pernah di-cache
  const url = new URL(req.url);

  // CDN: cache dulu (tanpa menunggu jaringan); simpan hanya respons sukses
  if (CDN.test(req.url)) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); }
        return res;
      }))
    );
    return;
  }
  if (url.origin !== location.origin) return;

  // Halaman: jaringan dulu, tetapi jika lambat (>4 dtk) atau offline pakai cache
  if (req.mode === 'navigate') {
    e.respondWith(
      new Promise((resolve) => {
        let done = false;
        const fallback = () => caches.match(req).then((r) => r || caches.match('./index.html')).then((r) => { if (!done && r) { done = true; resolve(r); } });
        const t = setTimeout(fallback, 4000);
        fetch(req).then((res) => {
          clearTimeout(t);
          const cp = res.clone(); caches.open(CACHE).then((c) => c.put(req, cp));
          done = true; resolve(res);
        }).catch(() => { clearTimeout(t); fallback().then(() => { if (!done) resolve(Response.error()); }); });
      })
    );
    return;
  }

  // File lokal lain: tampilkan cache seketika, perbarui di belakang layar
  e.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req).then((res) => {
        if (res.ok) { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
