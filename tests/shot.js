// Tangkapan layar HP: node tests/shot.js <halaman> <keluaran.png> [terang|gelap]
const { chromium } = require(process.env.PW_PATH || 'playwright');
const path = require('path'), fs = require('fs'), http = require('http'), mock = require('./mock-api.js');
const root = path.join(__dirname, '..'), st = { added: [], calls: [] };
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
  r.setHeader('Content-Type', f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'text/html'); r.end(fs.readFileSync(f)); });
(async () => {
  const [pageName = 'kas', out = '/tmp/shot.png', tema = 'gelap', lebar = '412', aksi = ''] = process.argv.slice(2);
  await new Promise(r => srv.listen(0, r)); const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: +lebar, height: 800 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true, colorScheme: tema === 'gelap' ? 'dark' : 'light' }), pg = await ctx.newPage();
  await ctx.route(/cdnjs.*chart/i, r => r.fulfill({ contentType: 'text/javascript', body: 'window.Chart=function(){this.destroy=function(){}};window.Chart.defaults={}' }));
  await ctx.route(/cdnjs.*xlsx/i, r => r.fulfill({ contentType: 'text/javascript', body: 'window.XLSX={}' }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ contentType: 'text/css', body: '' }));
  await ctx.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: "window.SABS_API_URL='https://mock.local/exec'" }));
  await ctx.route('https://mock.local/exec', r => { const q = JSON.parse(r.request().postData() || '{}'); try { r.fulfill({ contentType: 'text/plain', body: JSON.stringify({ ok: true, data: mock(q.a, q.p, st) }) }); } catch (e) { r.fulfill({ contentType: 'text/plain', body: JSON.stringify({ ok: false, error: e.message }) }); } });
  await pg.addInitScript(t => localStorage.setItem('sabs_pref', JSON.stringify({ mode: t === 'gelap' ? 'dark' : 'light', color: 'biru', size: 'n', col: 0 })), tema);
  await pg.goto(base + 'index.html'); await pg.fill('#lu', 'admin'); await pg.fill('#lp', 'x'); await pg.click('text=Masuk'); await pg.waitForSelector('.stat');
  if (pageName !== 'dash') { await pg.evaluate(p => go(p), pageName); await pg.waitForTimeout(700); }
  if (aksi) { await pg.evaluate(aksi); await pg.waitForTimeout(700); }
  await pg.waitForTimeout(400); await pg.screenshot({ path: out });
  if (process.env.INSPECT) console.log(await pg.evaluate(() => { const g = (sel, ps) => { const e = document.querySelector(sel), c = getComputedStyle(e); return sel + ' ' + ps.map(p => p + '=' + c[p]).join('; '); }; return [g('#ttl', ['color', 'display', 'fontSize', 'opacity', 'visibility', 'height']), g('.top', ['display', 'borderRadius', 'border', 'background', 'boxShadow', 'flexWrap', 'padding']), g('.tgl', ['display', 'height', 'width', 'position']), g('.hx', ['display', 'alignItems', 'height']), g('#av', ['display', 'width']), g('.top .ib', ['width', 'height', 'borderRadius'])].join('\n'); }));
  console.log(await pg.evaluate(() => JSON.stringify({ ttl: document.querySelector('#ttl').getBoundingClientRect().toJSON(), top: document.querySelector('.top').getBoundingClientRect().toJSON(), tgl: (document.querySelector('.tgl') || {getBoundingClientRect: () => ({})}).getBoundingClientRect().toJSON(), bn: document.querySelector('#bnav').getBoundingClientRect().toJSON() })));
  await b.close(); srv.close();
})();
