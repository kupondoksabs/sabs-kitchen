/* ===== SABS Kitchen - 01-dasar.gs =====
 * Fondasi untuk file backend tambahan (letakkan DI BAWAH Code.gs; file 02-06 harus di bawah file ini).
 *  - Cache hasil baca (CacheService, gzip) yang dibuang otomatis setiap ada penulisan.
 *  - Idempotensi: permintaan tulis yang membawa "cid" hanya diproses sekali (antrean offline aman dikirim ulang).
 *  - reg_(): mendaftarkan aksi baru lengkap dengan pemeriksaan akun aktif + peran.
 *  - Perbaikan: listImport (hanya 5000 baris log terakhir), uploadFoto (setSharing gagal tidak membatalkan unggahan).
 */
const RC_TTL = 120;
const RC_READ = ['conf','dash','notif','stok','listBelanja','namaBarang','ulang','listKeluar','listOpname','listKas','anggaran','laporan','resep','jadwal','kebutuhan','dupes','analisisKeu','analisisStok','analisisMinggu','analisisHarga','kartu','listAlias','cekAlert','listCek','listDok','statusBackup'];

function rcVer_() { const c = CacheService.getScriptCache(); let v = c.get('dv'); if (!v) { v = Utilities.getUuid().slice(0, 8); c.put('dv', v, 21600); } return v; }
function rcBump_() { CacheService.getScriptCache().put('dv', Utilities.getUuid().slice(0, 8), 21600); }
function rcKey_(a, p, ver) {
  const d = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, ver + '|' + today_() + '|' + a + '|' + JSON.stringify(p || {}));
  return 'r' + d.map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
}
function rcGet_(k) {
  try {
    const h = CacheService.getScriptCache().get(k); if (!h) return undefined;
    return JSON.parse(Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(h), 'application/x-gzip')).getDataAsString());
  } catch (e) { return undefined; }
}
function rcPut_(k, r) {
  try {
    const s = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(JSON.stringify(r === undefined ? null : r), 'application/json', 'x')).getBytes());
    if (s.length <= 90000) CacheService.getScriptCache().put(k, s, RC_TTL); // batas CacheService 100 KB per kunci
  } catch (e) {}
}

// Pemeriksaan akun aktif + peran terbaru (sama seperti blok Keamanan v2.4)
function aktif_(u) {
  const r = rows_(SH.U).filter(x => String(x.Username).trim() === u.username)[0];
  if (!r || String(r.Aktif).trim() !== 'Y') { CacheService.getScriptCache().remove('s_' + u.t); throw new Error('SESI_HABIS'); }
  u.role = r.Role; u.nama = r.Nama;
}

function wrapRead_(a, f) {
  return function (p, u) {
    let k; try { k = rcKey_(a, p, rcVer_()); const h = rcGet_(k); if (h !== undefined) return h; } catch (e) { k = null; }
    const r = f(p, u); if (k) rcPut_(k, r); return r;
  };
}
// Tulis: (1) cid yang sudah pernah diproses -> kembalikan hasil lama, (2) buang cache baca setelah selesai
function wrapWrite_(f) {
  return function (p, u) {
    const cid = p && p.cid ? String(p.cid).replace(/[^\w-]/g, '').slice(0, 40) : '', ca = CacheService.getScriptCache();
    if (cid) { const c = ca.get('c_' + cid); if (c) { try { return JSON.parse(c); } catch (e) {} } }
    if (p && p.cid !== undefined) { p = Object.assign({}, p); delete p.cid; }
    try {
      const r = f(p, u);
      if (cid) { try { ca.put('c_' + cid, JSON.stringify(r === undefined ? true : r), 21600); } catch (e) {} }
      return r;
    } finally { try { rcBump_(); } catch (e) {} }
  };
}

// Daftarkan aksi baru. o.write: ikut kunci skrip + buang cache; o.cache: hasil baca di-cache.
function reg_(n, roles, fn, o) {
  o = o || {};
  const g = function (p, u) {
    aktif_(u);
    if (roles.length && roles.indexOf(u.role) < 0) throw new Error('Anda tidak memiliki hak akses untuk fitur ini.');
    return fn(p, u);
  };
  if (o.write) { PERM[n] = roles; H[n] = wrapWrite_(g); }
  else H[n] = o.cache ? wrapRead_(n, g) : g;
}

// Bungkus aksi lama
Object.keys(PERM).forEach(a => { const f = H[a]; if (f && RC_READ.indexOf(a) < 0) H[a] = wrapWrite_(f); });
RC_READ.forEach(a => { const f = H[a]; if (f) H[a] = wrapRead_(a, f); });

// ---- perbaikan handler lama ----
reg_('listImport', ['admin'], function () {
  const s = sh_(SH.L), n = Math.max(0, s.getLastRow() - 1); if (!n) return [];
  const k = Math.min(n, 5000), g = {}, ord = [];
  s.getRange(n + 2 - k, 1, k, 4).getValues().forEach(r => {
    let d; try { d = JSON.parse(r[3]); } catch (e) { return; } if (!d || !d.batch) return;
    const w = r[0] instanceof Date ? Utilities.formatDate(r[0], TZ, 'yyyy-MM-dd HH:mm:ss') : String(r[0]);
    if (r[2] === 'IMPORT_DATA') {
      let o = g[d.batch]; if (!o) { o = g[d.batch] = { batch: d.batch, tipe: d.tipe, waktu: w, pengguna: r[1], baru: 0, lewat: 0, undo: false, batal: false }; ord.push(d.batch); }
      o.baru += num_(d.baru); o.lewat += num_(d.lewat); if (d.ids && d.ids.length) o.undo = true;
    } else if (r[2] === 'BATAL_IMPORT' && g[d.batch]) g[d.batch].batal = true;
  });
  return ord.reverse().slice(0, 30).map(b => g[b]);
});

reg_('uploadFoto', ROLE_FOTO, function (p, u) {
  const s = String(p.data || ''), i = s.indexOf(','), mt = /^data:(image\/(?:jpeg|png|webp));base64$/.exec(s.slice(0, i));
  if (i < 0 || !mt) throw new Error('Format foto tidak valid.');
  const bytes = Utilities.base64Decode(s.slice(i + 1));
  if (bytes.length > 6 * 1024 * 1024) throw new Error('Foto terlalu besar (maks. 6 MB).');
  const ext = mt[1] === 'image/png' ? 'png' : mt[1] === 'image/webp' ? 'webp' : 'jpg',
    it = DriveApp.getFoldersByName('SABS Dapur Foto'), f = it.hasNext() ? it.next() : DriveApp.createFolder('SABS Dapur Foto'),
    nm = (String(p.name || 'foto').replace(/[^\w-]/g, '') || 'foto') + '_' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd_HHmmss') + '_' + uid_('', 4) + '.' + ext,
    file = f.createFile(Utilities.newBlob(bytes, mt[1], nm));
  try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) { Logger.log('setSharing dilewati: ' + e.message); }
  return { url: file.getUrl() };
});
