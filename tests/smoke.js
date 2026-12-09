// Uji asap UI di browser headless (Playwright). Jalankan:  node tests/smoke.js
const { chromium } = require(process.env.PW_PATH || 'playwright');
const path = require('path'), fs = require('fs'), http = require('http');
const mock = require('./mock-api.js');
const root = path.join(__dirname, '..'), st = { added: [], calls: [], offline: false };
const srv = http.createServer((q, r) => {
  let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
  r.setHeader('Content-Type', f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : f.endsWith('.json') ? 'application/json' : 'text/html'); r.end(fs.readFileSync(f));
});
const ok = (c, m) => { console.log((c ? 'OK   ' : 'GAGAL') + ' ' + m); if (!c) process.exitCode = 1; };
(async () => {
  await new Promise(r => srv.listen(0, r));
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1200, height: 800 } }), pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  // CDN diblokir di sandbox -> tiruan Chart/XLSX
  await ctx.route(/cdnjs\.cloudflare\.com.*chart/i, r => r.fulfill({ contentType: 'text/javascript', body: 'window.Chart=function(){this.destroy=function(){window.__chartDestroyed=(window.__chartDestroyed||0)+1}};window.Chart.defaults={};window.__chartLoaded=1' }));
  await ctx.route(/cdnjs\.cloudflare\.com.*xlsx/i, r => r.fulfill({ contentType: 'text/javascript', body: 'window.XLSX={utils:{},read(){},write(){}}' }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ contentType: 'text/css', body: '' }));
  await ctx.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: "window.SABS_API_URL='https://mock.local/exec'" }));
  await ctx.route('https://mock.local/exec', async r => {
    const body = JSON.parse(r.request().postData() || '{}');
    st.calls.push(body.a);
    if (st.offline) return r.abort('internetdisconnected');
    try { r.fulfill({ contentType: 'text/plain', body: JSON.stringify({ ok: true, data: mock(body.a, body.p, st) }) }); }
    catch (e) { r.fulfill({ contentType: 'text/plain', body: JSON.stringify({ ok: false, error: e.message }) }); }
  });
  await pg.goto(base + 'index.html'); await pg.waitForSelector('#login');
  await pg.fill('#lu', 'admin'); await pg.fill('#lp', 'x'); await pg.click('text=Masuk');
  await pg.waitForSelector('#app', { state: 'visible' }); await pg.waitForSelector('.stat');
  ok(await pg.evaluate(() => !!window.__chartLoaded), 'Chart.js termuat');
  ok((await pg.textContent('#main')).includes('Biaya per porsi makan siang'), 'istilah porsi tampil di Beranda');
  for (const p of ['belanja', 'stok', 'kas', 'analisis', 'laporan', 'set', 'menu']) {
    await pg.evaluate(x => go(x), p); await pg.waitForTimeout(400);
    const t = await pg.textContent('#main'); ok(t.length > 50 && !t.includes('Memuat…'), 'halaman ' + p + ' tampil');
  }
  // cache klien: dua kali buka Stok = satu panggilan
  const n0 = st.calls.filter(c => c === 'stok').length;
  await pg.evaluate(() => go('stok')); await pg.waitForTimeout(300); await pg.evaluate(() => go('stok')); await pg.waitForTimeout(300);
  ok(st.calls.filter(c => c === 'stok').length - n0 <= 1, 'cache baca klien bekerja');
  if (process.env.EXTRA) { try { await require('./' + process.env.EXTRA)({ pg, st, ok, base }); } catch (e) { ok(false, 'EXTRA: ' + e.message); } }
  ok(errs.length === 0, 'tanpa error JS' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
