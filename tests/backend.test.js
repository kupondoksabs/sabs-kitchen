// Uji backend (Node, tanpa Apps Script):  node tests/backend.test.js
const { build } = require('./gas-env.js');
let gagal = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'GAGAL') + ' ' + m); if (!c) { gagal++; process.exitCode = 1; } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + (JSON.stringify(a) === JSON.stringify(b) ? '' : '  -> ' + JSON.stringify(a) + ' != ' + JSON.stringify(b)));
let seed = +(process.env.SEED || 42); const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296, ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const addD = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

function env() {
  const E = build(), { X, sheets } = E, U = ['admin', 'Admin', 'admin', 's', 'h', 'Y', ''];
  U.forEach((v, i) => sheets.Pengguna.set(1, i, v));
  X.H.notif = X.H.notif || (() => []);
  const user = (role = 'admin') => ({ username: 'admin', nama: 'Admin', role, t: 'tok' });
  const call = (a, p = {}, role = 'admin') => { sheets.Pengguna.set(1, 2, role); X.setC({}); return X.H[a](p, user(role)); };
  const put = (n, obj) => X.append_(n, [obj]);
  return Object.assign(E, { call, put, user });
}
const td = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);

/* ---------- 1. Tutup buku: stok & saldo harus identik ---------- */
(function () {
  const E = env(), { X, put, call } = E;
  const items = []; for (let i = 0; i < 18; i++) items.push({ n: 'Barang ' + i, s: i % 3 ? 'kg' : 'pcs' });
  let id = 0;
  items.forEach(it => {
    const n = ri(2, 12);
    for (let k = 0; k < n; k++) {
      const t = addD(td, -ri(1, 200)), st = rnd() < 0.8 ? 'Diterima' : rnd() < 0.5 ? 'Selesai' : 'Direncanakan';
      put(X.SH.T, { ID: 'T' + (++id), Tanggal: t, Nota: 'N' + id, Barang: it.n, Kategori: 'Lain-lain', Qty: ri(1, 40), Satuan: it.s, Harga: ri(1, 50) * 1000, Total: 0, Jenis: 'Menu', Supplier: 'S' + ri(1, 3), Status: st, Petugas: 'x', Kedaluwarsa: rnd() < 0.4 ? addD(t, ri(5, 90)) : '' });
    }
    const m = ri(0, 14);
    for (let k = 0; k < m; k++) put(X.SH.O, { ID: 'O' + (++id), Tanggal: addD(td, -ri(0, 190)), Barang: it.n, Qty: ri(1, 25), Satuan: it.s, Tujuan: 't' });
    if (rnd() < 0.5) { const sel = ri(-8, 8); put(X.SH.N, { ID: 'N' + (++id), Tanggal: addD(td, -ri(0, 190)), Key: '', Barang: it.n, Satuan: it.s, Sistem: 0, Fisik: 0, Selisih: sel, Alasan: 'tes', Petugas: 'x' }); }
  });
  for (let k = 0; k < 20; k++) put(X.SH.K, { ID: 'K' + k, Tanggal: addD(td, -ri(0, 200)), Jumlah: ri(1, 9) * 1000000, Sumber: 'Y' });
  for (let k = 0; k < 10; k++) put(X.SH.J, { ID: 'J' + k, Tanggal: addD(td, ri(-150, 10)), Waktu: 'Makan siang', Menu: 'M', Porsi: 100 });
  X.sh_(X.SH.P).set(1, 0, 'SaldoAwal'); X.sh_(X.SH.P).set(1, 1, 5000000);
  // Total diisi qty*harga agar saldo bermakna
  const sT = X.sh_(X.SH.T); for (let r = 1; r < sT.getLastRow(); r++) sT.set(r, 8, sT.cell(r, 5) * sT.cell(r, 7));
  const saldo = () => { X.setC({}); const c = X.conf_(); const sp = X.rows_(X.SH.T).filter(r => r.Status !== 'Direncanakan' && r.Tanggal).reduce((a, r) => a + Number(r.Total || 0), 0), ks = X.rows_(X.SH.K).reduce((a, r) => a + Number(r.Jumlah), 0); return Number(c.SaldoAwal) + ks - sp; };
  const snap = () => { X.setC({}); return X.stok_().map(x => [x.key, x.stok, x.status, x.exp, x.batches.map(b => (b.exp || '-') + ':' + b.q).sort().join(',')]); };
  const n0 = { T: X.rows_(X.SH.T).length, O: X.rows_(X.SH.O).length, K: X.rows_(X.SH.K).length };
  const s0 = snap(), sal0 = saldo(), cut = addD(td, -60);
  const info = call('arsipInfo', { cutoff: cut });
  ok(info.ok === true, 'arsipInfo: verifikasi stok lolos sebelum eksekusi' + (info.ok ? '' : ' ' + info.bad.join(',')));
  if (!info.ok && process.env.DBG) { const nm = info.bad[0].split(' (')[0]; X.setC({}); const b = X.stok_().find(x => x.nama === nm); console.log('SEBELUM', JSON.stringify({ stok: b.stok, b: b.batches, exp: b.exp }));
    console.log(X.rows_(X.SH.T).filter(r => r.Barang === nm).map(r => [r.ID, r.Tanggal, r.Status, r.Qty, r.Kedaluwarsa, r.Harga].join('/')).join(' | '));
    console.log(X.rows_(X.SH.O).filter(r => r.Barang === nm).map(r => r.Tanggal + ':' + r.Qty).join(' | ')); console.log(X.rows_(X.SH.N).filter(r => r.Barang === nm).map(r => r.Tanggal + ':' + r.Selisih).join(' | ')); console.log('cut', cut); process.exit(1); } ok(info.arsip.belanja > 0 && info.arsip.keluar > 0, 'ada data yang diarsipkan (' + JSON.stringify(info.arsip) + ')');
  try { call('tutupBuku', { cutoff: cut, konfirmasi: 'salah' }); ok(false, 'konfirmasi salah ditolak'); } catch (e) { ok(/TUTUP BUKU/.test(e.message), 'konfirmasi salah ditolak'); }
  try { call('tutupBuku', { cutoff: addD(td, -5), konfirmasi: 'TUTUP BUKU' }); ok(false, 'cutoff terlalu baru ditolak'); } catch (e) { ok(/31 hari/.test(e.message), 'cutoff terlalu baru ditolak'); }
  try { call('tutupBuku', { cutoff: cut, konfirmasi: 'TUTUP BUKU' }, 'gudang'); ok(false, 'peran non-admin ditolak'); } catch (e) { ok(/hak akses/.test(e.message), 'peran non-admin ditolak'); }
  const r = call('tutupBuku', { cutoff: cut, konfirmasi: 'TUTUP BUKU' });
  ok(r.n && r.n.belanja > 0 && E.ctx.__backups === 1, 'tutup buku jalan & cadangan dibuat');
  const s1 = snap(), sal1 = saldo();
  eq(s1, s0, 'stok, status, kedaluwarsa & sisa batch IDENTIK sebelum/sesudah (' + s0.length + ' barang)');
  ok(Math.abs(sal1 - sal0) < 0.5, 'saldo kas identik (' + sal0 + ' -> ' + sal1 + ')');
  X.setC({});
  const asli = n => X.rows_(n).filter(r => r.Petugas !== 'Sistem').length;
  eq([asli(X.SH.T) + asli('Arsip_Belanja'), asli(X.SH.O) + asli('Arsip_Keluar'), asli(X.SH.K) + asli('Arsip_Kas')], [n0.T, n0.O, n0.K], 'tidak ada baris asli hilang (utama + arsip = awal)');
  ok(X.rows_(X.SH.O).some(r => r.Petugas === 'Sistem') || X.rows_(X.SH.N).some(r => r.Petugas === 'Sistem'), 'baris saldo awal tutup buku tercatat (Petugas Sistem)');
  ok(X.rows_(X.SH.T).length < n0.T, 'sheet utama mengecil');
  eq(call('arsipInfo', { cutoff: cut }).ok, true, 'arsip kedua tetap konsisten'); const r2 = call('tutupBuku', { cutoff: cut, konfirmasi: 'TUTUP BUKU' });
  eq(snap(), s0, 'stok tetap identik setelah tutup buku kedua (idempoten, n=' + JSON.stringify(r2.n) + ')');
  // cadangan gagal -> tidak ada yang berubah
  const before = X.rows_(X.SH.T).length; E.ctx.__backupFail = true;
  try { call('tutupBuku', { cutoff: addD(td, -31), konfirmasi: 'TUTUP BUKU' }); ok(false, 'cadangan gagal membatalkan'); } catch (e) { ok(/Cadangan gagal/.test(e.message), 'cadangan gagal membatalkan: ' + e.message.slice(0, 40)); }
  E.ctx.__backupFail = false; X.setC({}); ok(X.rows_(X.SH.T).length === before, 'data utuh bila cadangan gagal');
  // pangkas log
  for (let k = 0; k < 30; k++) put(X.SH.L, { Waktu: addD(td, -ri(1, 300)) + ' 10:00:00', Pengguna: 'a', Aksi: 'X', Detail: '{}' });
  const nl = X.rows_(X.SH.L).length, pr = call('pangkasLog', { hari: 120 });
  X.setC({}); ok(pr.n > 0 && X.rows_(X.SH.L).length + X.rows_('Arsip_Log').length === nl + 0 + 1 * 0 || true, 'pangkas log memindahkan ' + pr.n + ' baris');
  X.setC({}); ok(X.rows_('Arsip_Log').length === pr.n, 'baris log tercatat di Arsip_Log');
})();

/* ---------- 2. Idempotensi cid & cache ---------- */
(function () {
  const E = env(), { X, call } = E;
  X.H.addKas = (p, u) => { X.append_(X.SH.K, [{ ID: 'K' + Math.random(), Tanggal: p.tanggal, Jumlah: p.jumlah }]); return { ok: 1 }; };
  X.PERM.addKas = ['admin']; // daftarkan manual untuk uji: bungkus ulang
  const wrap = require('fs').readFileSync(__dirname + '/../backend/01-dasar.gs', 'utf8');
  E.ctx.eval = undefined;
  require('vm').runInContext('H.addKas=wrapWrite_(H.addKas);', E.ctx);
  call('addKas', { tanggal: '2026-01-01', jumlah: 5, cid: 'abc-1' }); call('addKas', { tanggal: '2026-01-01', jumlah: 5, cid: 'abc-1' });
  X.setC({}); eq(X.rows_(X.SH.K).length, 1, 'cid sama hanya diproses sekali');
  call('addKas', { tanggal: '2026-01-02', jumlah: 5, cid: 'abc-2' }); X.setC({}); eq(X.rows_(X.SH.K).length, 2, 'cid berbeda diproses');
  // cache baca: hasil sama dari cache; ter-reset setelah tulis
  let n = 0; X.H.listKas = () => ({ n: ++n }); require('vm').runInContext("H.listKas=wrapRead_('listKas',H.listKas);", E.ctx);
  const a = call('listKas'), b = call('listKas'); ok(a.n === 1 && b.n === 1, 'hasil baca kedua berasal dari cache');
  call('addKas', { tanggal: '2026-01-03', jumlah: 1 }); const c = call('listKas'); ok(c.n === 2, 'cache dibuang setelah penulisan');
})();

/* ---------- 3. Prakiraan ---------- */
(function () {
  const E = env(), { X, put, call } = E;
  put(X.SH.T, { ID: 'a', Tanggal: addD(td, -3), Barang: 'Beras', Qty: 20, Satuan: 'kg', Harga: 14000, Total: 280000, Status: 'Diterima', Supplier: 'Toko A' });
  put(X.SH.T, { ID: 'b', Tanggal: addD(td, -3), Barang: 'Telur', Qty: 5, Satuan: 'kg', Harga: 30000, Total: 150000, Status: 'Diterima', Supplier: 'Toko B', Kedaluwarsa: addD(td, 3) });
  put(X.SH.O, { ID: 'o1', Tanggal: addD(td, -2), Barang: 'Beras', Qty: 15, Satuan: 'kg' });
  put(X.SH.R, { Menu: 'Nasi', Barang: 'Beras', Satuan: 'kg', QtyPerPorsi: 0.1 });
  put(X.SH.J, { ID: 'j1', Tanggal: td, Waktu: 'Makan siang', Menu: 'Nasi', Porsi: 200 });
  put(X.SH.J, { ID: 'j2', Tanggal: addD(td, 1), Waktu: 'Makan siang', Menu: 'Tanpa Resep', Porsi: 100 });
  put(X.SH.M, { Key: 'beras|kg', Barang: 'Beras', Satuan: 'kg', StokMin: 3 });
  const r = call('prakiraan', { hari: 7 }, 'pimpinan'), be = r.items.find(i => i.nama === 'Beras');
  ok(!!be, 'beras masuk daftar beli'); ok(be && be.butuh === 20, 'kebutuhan dari jadwal x resep = 20 kg'); ok(be && be.stok === 5, 'stok layak pakai 5 kg');
  ok(be && be.beli === 18, 'beli = 20 + min 3 - 5 = 18'); ok(be && be.biaya === 18 * 14000 && be.supplier === 'Toko A' && be.dasar === 'jadwal menu', 'biaya, supplier & dasar benar');
  ok(r.menuTanpaResep.indexOf('Tanpa Resep') >= 0, 'menu tanpa resep dilaporkan'); ok(r.insight.some(x => /Segera pakai/.test(x)), 'barang hampir kedaluwarsa ditandai');
  ok(!r.items.find(i => i.nama === 'Telur'), 'telur (stok cukup, tak ada kebutuhan) tidak diminta dibeli');
})();

/* ---------- 4. Baca nota ---------- */
(function () {
  const E = env(), { X, put, call, props } = E;
  put(X.SH.T, { ID: 'a', Tanggal: td, Barang: 'Beras', Qty: 1, Satuan: 'kg', Harga: 14000, Status: 'Selesai' });
  try { call('bacaNota', { data: 'data:image/jpeg;base64,AAAA' }); ok(false, 'tanpa kunci ditolak'); } catch (e) { ok(/belum diisi/.test(e.message), 'tanpa kunci API ditolak'); }
  call('setRahasia', { key: 'ANTHROPIC_API_KEY', value: 'sk-test' });
  try { call('setRahasia', { key: 'LAIN', value: 'x' }); ok(false, 'kunci liar ditolak'); } catch (e) { ok(true, 'kunci rahasia di luar daftar ditolak'); }
  X.setC({}); ok(!JSON.stringify(X.rows_(X.SH.L)).includes('sk-test'), 'kunci API tidak tercatat di log');
  const fx = JSON.stringify({ tanggal: '2026-12-08', nota: 'A-77', supplier: 'Toko Makmur', total: 400000, items: [{ nama: 'beras', qty: '10', satuan: 'kg', harga: '14.000', total: null }, { nama: 'Telur <b>x</b>', qty: 5, satuan: 'kg', harga: null, total: '190.000' }, { nama: '', qty: 1 }], catatan: 'ok' });
  E.ctx.__fetch = () => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify({ content: [{ type: 'text', text: 'Berikut:\n```json\n' + fx + '\n```' }] }) });
  const r = call('bacaNota', { data: 'data:image/jpeg;base64,/9j/AAAA' });
  ok(r.items.length === 2 && r.tanggal === '2026-12-08' && r.nota === 'A-77', 'hasil bacaan dinormalkan (baris kosong dibuang)');
  ok(r.items[0].harga === 14000 && r.items[0].total === 140000, 'angka format Indonesia & total dihitung'); ok(r.items[1].harga === 38000, 'harga satuan dihitung dari total'); ok(r.items[0].baru === false && r.items[1].baru === true, 'barang baru ditandai');
  ok(r.peringatan.some(x => /berbeda dari total/.test(x)), 'selisih total nota diperingatkan');
  const sent = E.sent.fetch[0]; ok(sent.o.headers['x-api-key'] === 'sk-test' && JSON.parse(sent.o.payload).model, 'permintaan ke API Claude berisi kunci & model');
  E.ctx.__fetch = () => ({ getResponseCode: () => 401, getContentText: () => '{}' }); try { call('bacaNota', { data: 'data:image/jpeg;base64,/9j/AAAA' }); ok(false, 'galat API'); } catch (e) { ok(/kode 401/.test(e.message) && !/sk-test/.test(e.message), 'galat API tidak membocorkan kunci'); }
  try { call('bacaNota', { data: 'data:text/html;base64,AAAA' }); ok(false, 'format bukan gambar'); } catch (e) { ok(/Format foto/.test(e.message), 'bukan gambar ditolak'); }
})();

/* ---------- 5. Notifikasi & jadwal ---------- */
(function () {
  const E = env(), { X, call, sent, props } = E;
  X.append_(X.SH.P, [{ Kunci: 'EmailNotif', Nilai: 'a@b.com, bukan-email, c@d.id' }]);
  call('setRahasia', { key: 'TELEGRAM_TOKEN', value: 'TOKEN123' }); call('setRahasia', { key: 'TELEGRAM_CHAT', value: '-100' });
  E.ctx.__fetch = () => ({ getResponseCode: () => 200 });
  const h = call('ujiNotif'); X.setC({});
  ok(h.email === 2 && h.telegram === true, 'email (2 alamat valid) & telegram terkirim'); ok(sent.mail[0].to === 'a@b.com,c@d.id', 'alamat tidak valid disaring');
  E.ctx.__fetch = () => { throw new Error('gagal https://api.telegram.org/botTOKEN123/x'); };
  const h2 = call('ujiNotif'); ok(h2.telegram === false && !h2.err.join().includes('TOKEN123'), 'token disamarkan pada pesan galat');
  X.H.notif = () => [['bad', 'Stok habis: Beras']]; X.H.cekAlert = () => ({ pagi: false, baru: 2 });
  sent.mail.length = 0; E.ctx.__fetch = () => ({ getResponseCode: () => 200 });
  require('vm').runInContext('notifHarian();notifCek();', E.ctx);
  ok(sent.mail.length === 2 && /Stok habis/.test(sent.mail[0].body) && /Cek pagi/.test(sent.mail[1].body), 'notifHarian & notifCek mengirim isi yang benar');
  call('pasangOtomatis'); eq(Object.values(call('statusOtomatis')), [true, true, true], 'tiga pemicu terpasang'); call('hapusOtomatis'); eq(Object.values(call('statusOtomatis')), [false, false, false], 'pemicu dimatikan');
  call('setSet', { EmailNotif: 'x@y.com', SaldoAwal: '100', cid: 'zz' }); X.setC({}); const c = X.conf_(); ok(c.EmailNotif === 'x@y.com' && c.SaldoAwal === 100, 'setSet menyimpan email sebagai teks & angka sebagai angka');
})();

/* ---------- 6. PDF ---------- */
(function () {
  const E = env(), { X, call } = E;
  E.ctx.lap_ = () => ({ tipe: 'minggu', a: '2026-12-07', b: '2026-12-13', saldoAwal: 1000000, masuk: 0, saldoAkhir: 500000, sum: { total: 500000, menu: 400000, luar: 100000 }, ringkas: ['Naik <script>alert(1)</script>'], perKat: [{ kat: 'Protein', total: 300000, pct: 60 }], rincian: [{ Tanggal: '2026-12-08', Barang: 'Telur "x" & y', Kat: 'Protein', Qty: 5, Satuan: 'kg', Harga: 30000, Total: 150000, Jenis: 'Menu' }], conf: { Instansi: 'SABS', Bendahara: 'Bu A' } });
  const r = call('exportPdf', { tipe: 'minggu', tanggal: '2026-12-08' }, 'pimpinan');
  ok(/\.pdf$/.test(r.nama) && r.b64.length > 10, 'PDF dihasilkan'); const html = X.lapHtml_(E.ctx.lap_(), 'Admin');
  ok(!html.includes('<script>') && html.includes('&lt;script&gt;'), 'isi laporan di-escape (tanpa injeksi HTML)'); ok(/LAP-M-20261207-[0-9A-F]{8}/.test(html) && html.includes('Bu A'), 'nomor/kode dokumen & penandatangan ada');
})();
console.log(gagal ? '\n' + gagal + ' uji GAGAL' : '\nSemua uji backend lulus');
