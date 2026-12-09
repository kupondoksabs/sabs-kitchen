// Lingkungan Apps Script tiruan (sheet di memori) untuk menguji backend/*.gs di Node.
const vm = require('vm'), fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib');
const wib = d => new Date(d.getTime() + 7 * 36e5);
const pad = (n, l = 2) => String(n).padStart(l, '0');
function fmtDate(d, tz, f) { const x = wib(d), Y = x.getUTCFullYear(), M = pad(x.getUTCMonth() + 1), D = pad(x.getUTCDate()), h = pad(x.getUTCHours()), m = pad(x.getUTCMinutes()), s = pad(x.getUTCSeconds());
  return f.replace('yyyy', Y).replace('yy', String(Y).slice(2)).replace('MM', M).replace('dd', D).replace('HH', h).replace('mm', m).replace('ss', s); }
class Range { constructor(s, r, c, nr, nc) { Object.assign(this, { s, r, c, nr, nc }); }
  getValues() { const o = []; for (let i = 0; i < this.nr; i++) { const row = []; for (let j = 0; j < this.nc; j++) row.push(this.s.cell(this.r - 1 + i, this.c - 1 + j)); o.push(row); } return o; }
  setValues(v) { for (let i = 0; i < v.length; i++) for (let j = 0; j < v[i].length; j++) this.s.set(this.r - 1 + i, this.c - 1 + j, v[i][j]); return this; }
  setValue(v) { this.s.set(this.r - 1, this.c - 1, v); return this; }
  setNumberFormat() { return this; } getNumberFormat() { return 'General'; } setFontWeight() { return this; } setBackground() { return this; } setFontColor() { return this; } }
class Sheet { constructor(name) { this.name = name; this.data = []; this.maxRows = 1000; }
  cell(r, c) { const row = this.data[r]; return row && row[c] !== undefined ? row[c] : ''; }
  set(r, c, v) { while (this.data.length <= r) this.data.push([]); this.data[r][c] = v; }
  getLastRow() { let n = this.data.length; while (n > 0 && this.data[n - 1].every(x => x === '' || x === undefined)) n--; return n; }
  getMaxRows() { return Math.max(this.maxRows, this.data.length); } getMaxColumns() { return 26; }
  insertRowsAfter(p, n) { this.maxRows += n; } insertColumnsAfter() {}
  getRange(r, c, nr = 1, nc = 1) { return new Range(this, r, c, nr, nc); }
  getDataRange() { const lr = this.getLastRow(), w = Math.max(0, ...this.data.map(r => r.length)); return new Range(this, 1, 1, lr, w); }
  deleteRows(st, n) { this.data.splice(st - 1, n); } deleteRow(r) { this.deleteRows(r, 1); } setFrozenRows() {} }
function build(extra = {}) {
  const sheets = {}, props = {}, cache = new Map(), sent = { mail: [], fetch: [] };
  const ss = { getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = new Sheet(n)), getId: () => 'x', getName: () => 'SABS' };
  const blob = (data, type, name) => { const b = Buffer.isBuffer(data) ? data : Buffer.from(typeof data === 'string' ? data : data.map(x => x & 255)); return { getBytes: () => [...b].map(x => x > 127 ? x - 256 : x), getDataAsString: () => b.toString('utf8'), _b: b, getAs: () => blob(Buffer.from('%PDF-1.4 ' + b.toString('utf8').length), 'application/pdf') }; };
  const ctx = {
    console, Logger: { log: () => {} }, Date, Math, JSON, Object, Array, String, Number, Error, isFinite, parseInt, parseFloat, Set, Map, RegExp, Promise, globalThis: null,
    SpreadsheetApp: { getActive: () => ss },
    Utilities: { formatDate: fmtDate, getUuid: () => crypto.randomUUID(),
      computeDigest: (alg, s) => [...crypto.createHash(alg).update(String(s)).digest()].map(x => x > 127 ? x - 256 : x),
      DigestAlgorithm: { MD5: 'md5', SHA_256: 'sha256' }, newBlob: blob,
      base64Encode: b => Buffer.from(b.map(x => x & 255)).toString('base64'), base64Decode: s => [...Buffer.from(s, 'base64')].map(x => x > 127 ? x - 256 : x),
      gzip: b => blob(zlib.gzipSync(b._b)), ungzip: b => blob(zlib.gunzipSync(b._b)) },
    CacheService: { getScriptCache: () => ({ get: k => { const e = cache.get(k); return e && e.x > Date.now() ? e.v : null; }, put: (k, v, t = 600) => { cache.set(k, { v: String(v), x: Date.now() + t * 1000 }); }, remove: k => cache.delete(k) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] === undefined ? null : props[k], setProperty: (k, v) => { props[k] = v; }, deleteProperty: k => { delete props[k]; } }) },
    MailApp: { sendEmail: o => sent.mail.push(o) },
    UrlFetchApp: { fetch: (url, o) => { sent.fetch.push({ url, o }); return (ctx.__fetch || (() => ({ getResponseCode: () => 200, getContentText: () => '{}' })))(url, o); } },
    ScriptApp: { _t: [], getProjectTriggers() { return this._t; }, deleteTrigger(t) { this._t = this._t.filter(x => x !== t); },
      newTrigger(fn) { const self = this, t = { getHandlerFunction: () => fn }; const b = { timeBased: () => b, everyDays: () => b, atHour: () => b, onMonthDay: () => b, create: () => { self._t.push(t); return t; } }; return b; } },
    ...extra };
  ctx.globalThis = ctx; vm.createContext(ctx);
  const here = __dirname, root = path.join(here, '..'), real = path.join(root, 'backend', 'Code.gs');
  const core = fs.existsSync(real) ? fs.readFileSync(real, 'utf8') : fs.readFileSync(path.join(here, 'fixtures', 'core-min.gs'), 'utf8');
  const mods = fs.readdirSync(path.join(root, 'backend')).filter(f => /^\d\d-.*\.gs$/.test(f)).sort().map(f => fs.readFileSync(path.join(root, 'backend', f), 'utf8'));
  // let/const antar-file di Apps Script berbagi satu lingkup; di sini digabung jadi satu skrip + ekspor
  vm.runInContext(core + '\n' + mods.join('\n') + '\n;globalThis.__x={H,PERM,SH,HD,rows_,stok_,conf_,sh_,append_,log_,today_,addDays_,kirimNotif_,normNota_,ekstrakJson_,namaDikenal_,prakiraan_,planArsip_,lapHtml_,pnum_,setC:v=>{_C=v;_AL=null}};', ctx);
  const X = ctx.__x;
  Object.keys(HD_all(X)).forEach(n => { if (!sheets[n]) { const s = ss.insertSheet(n); X.HD[n].forEach((h, i) => s.set(0, i, h)); } });
  return { ctx, X, sheets, props, cache, sent, ss, reset: () => X.setC({}) };
}
const HD_all = X => X.HD;
module.exports = { build };
