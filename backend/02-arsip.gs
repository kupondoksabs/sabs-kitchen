/* ===== SABS Kitchen - 02-arsip.gs : Tutup buku (arsip data lama) & pangkas log =====
 * Memindahkan data lama ke sheet Arsip_* agar sheet utama tetap kecil dan cepat, TANPA mengubah stok maupun saldo kas:
 *  - Stok: baris belanja "Diterima" yang masih punya sisa batch (FEFO) dan baris harga terakhir tiap barang tetap disimpan;
 *    selisihnya dicatat sebagai baris opname + baris keluar "Saldo awal tutup buku" (boleh negatif = koreksi) per barang.
 *  - Barang yang gagal verifikasi tidak diarsipkan sama sekali (riwayatnya tetap utuh di sheet utama).
 *  - Kas: Saldo Awal di Pengaturan ditambah (uang masuk arsip - pengeluaran arsip).
 *  - Sebelum menghapus: stok hasil simulasi diverifikasi identik dengan stok sekarang (termasuk sisa batch & kedaluwarsa);
 *    bila beda sedikit pun, proses dibatalkan dan tidak ada yang diubah. Salinan Google Sheet dibuat lebih dulu.
 */
const ARS = { T: 'Arsip_Belanja', O: 'Arsip_Keluar', N: 'Arsip_Opname', K: 'Arsip_Kas', J: 'Arsip_Jadwal', L: 'Arsip_Log' };
HD[ARS.T] = HD.Transaksi_Belanja; HD[ARS.O] = HD.Barang_Keluar; HD[ARS.N] = HD.Stok_Opname; HD[ARS.K] = HD.Kas_Dapur; HD[ARS.J] = HD.Jadwal_Menu; HD[ARS.L] = HD.Log_Aktivitas;

function ensArs_(n) {
  let s = sh_(n); if (s) return s;
  s = SpreadsheetApp.getActive().insertSheet(n); const h = HD[n];
  s.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold').setBackground('#546E7A').setFontColor('#fff'); s.setFrozenRows(1);
  try { s.getRange(1, h.indexOf(n === ARS.L ? 'Waktu' : 'Tanggal') + 1, s.getMaxRows(), 1).setNumberFormat('@'); } catch (e) {}
  if (n === ARS.T) { try { s.getRange(1, h.indexOf('Kedaluwarsa') + 1, s.getMaxRows(), 1).setNumberFormat('@'); } catch (e) {} }
  _C = {}; return s;
}

// Hitung stok dari himpunan baris pengganti (tanpa menyentuh sheet)
function simStok_(over) {
  _C = {}; _AL = null;
  try { if (over.T) _C[SH.T] = over.T; if (over.O) _C[SH.O] = over.O; if (over.N) _C[SH.N] = over.N; return stokRaw_(); }
  finally { _C = {}; _AL = null; }
}
function sigStok_(x) {
  const m = {}; (x.batches || []).forEach(b => { const k = b.exp || '-'; m[k] = Math.round(((m[k] || 0) + b.q) * 1000) / 1000; });
  return Object.keys(m).sort().map(k => k + ':' + m[k]).join(',');
}

// Sisa tiap baris "Diterima" setelah alokasi FEFO (meniru persis stokRaw_)
function sisaBaris_() {
  const g = {}, G = k => g[k] = g[k] || { b: [], out: 0, adj: 0 };
  rows_(SH.T).filter(r => r.Status === 'Diterima').sort((a, b) => a.Tanggal < b.Tanggal ? -1 : 1).forEach(r => { G(key_(r.Barang, r.Satuan)).b.push({ id: r.ID, exp: r.Kedaluwarsa || '', q: num_(r.Qty), t: r.Tanggal }); });
  rows_(SH.O).forEach(r => { G(key_(r.Barang, r.Satuan)).out += num_(r.Qty); });
  rows_(SH.N).forEach(r => { G(key_(r.Barang, r.Satuan)).adj += num_(r.Selisih); });
  const sisa = {};
  Object.keys(g).forEach(k => {
    const x = g[k]; let out = x.out + (x.adj < 0 ? -x.adj : 0); if (x.adj > 0) x.b.push({ id: null, exp: '', q: x.adj, t: '9999' });
    x.b.sort((a, b) => (a.exp || '9999') + a.t < (b.exp || '9999') + b.t ? -1 : 1).forEach(b => { const t = Math.min(b.q, out); b.q -= t; out -= t; if (b.id) sisa[b.id] = b.q; });
  });
  return sisa;
}

function planArsip_(cut) {
  _C = {}; _AL = null;
  const T = rows_(SH.T).slice(), O = rows_(SH.O).slice(), N = rows_(SH.N).slice(), K = rows_(SH.K).slice(), J = rows_(SH.J).slice();
  const before = stokRaw_(), bm = {}; before.forEach(x => bm[x.key] = x);
  const sisa = sisaBaris_(), lp = {}, keepP = {}, kk = r => key_(r.Barang, r.Satuan);
  T.filter(r => r.Status !== 'Direncanakan' && num_(r.Harga) > 0 && r.Tanggal).sort((a, b) => a.Tanggal < b.Tanggal ? -1 : 1).forEach(r => { lp[kk(r)] = r.ID; });
  Object.keys(lp).forEach(k => keepP[lp[k]] = 1);
  const adjAll = {}; N.forEach(r => { adjAll[kk(r)] = (adjAll[kk(r)] || 0) + num_(r.Selisih); });
  const r3 = v => Math.round(v * 1000) / 1000, tg = addDays_(cut, -1), freeze = {};
  let pl = null;
  for (let it = 0; it < 5; it++) {                       // barang yang gagal verifikasi dibiarkan utuh (tidak diarsipkan), lalu dihitung ulang
    const part = (rs, fn) => { const k = [], a = []; rs.forEach(r => (fn(r) || freeze[kk(r)] ? k : a).push(r)); return { keep: k, arch: a }; };
    const pT = part(T, r => !r.Tanggal || r.Tanggal >= cut || r.Status === 'Direncanakan' || keepP[r.ID] || (r.Status === 'Diterima' && (sisa[r.ID] || 0) > 0.0001)),
      pO = part(O, r => !r.Tanggal || r.Tanggal >= cut), pN = part(N, r => !r.Tanggal || r.Tanggal >= cut),
      pK = part(K, r => !r.Tanggal || r.Tanggal >= cut), pJ = part(J, r => !r.Tanggal || r.Tanggal >= cut);
    // (1) opname: jumlah bersih selisih dipertahankan sama persis (stokRaw_ menjumlahkan selisih per barang)
    const adjRet = {}; pN.keep.forEach(r => { adjRet[kk(r)] = (adjRet[kk(r)] || 0) + num_(r.Selisih); });
    const adj = [], kel = [];
    Object.keys(adjAll).forEach(k => {
      const d = r3(adjAll[k] - (adjRet[k] || 0)), b = bm[k]; if (Math.abs(d) < 0.0005 || !b) return;
      adj.push({ ID: uid_('OPN-'), Tanggal: tg, Key: k, Barang: b.nama, Satuan: b.satuan, Sistem: 0, Fisik: d, Selisih: d, Alasan: 'Saldo awal tutup buku ' + cut, Petugas: 'Sistem' });
    });
    // (2) selisih stok yang tersisa dikompensasi dengan satu baris keluar (boleh bernilai negatif = koreksi)
    const s1 = {}; simStok_({ T: pT.keep, O: pO.keep, N: pN.keep.concat(adj) }).forEach(x => s1[x.key] = x);
    before.forEach(b => {
      const d = r3((s1[b.key] ? s1[b.key].stok : 0) - b.stok);
      if (Math.abs(d) >= 0.0005) kel.push({ ID: uid_('OUT-'), Tanggal: tg, Barang: b.nama, Qty: d, Satuan: b.satuan, Tujuan: 'Saldo awal tutup buku ' + cut, Menu_Terkait: '', Petugas: 'Sistem' });
    });
    // (3) verifikasi: stok, sisa batch, dan kedaluwarsa harus identik
    const am = {}, bad = {}; simStok_({ T: pT.keep, O: pO.keep.concat(kel), N: pN.keep.concat(adj) }).forEach(x => am[x.key] = x);
    before.forEach(b => { const a = am[b.key]; if (!a || Math.abs(a.stok - b.stok) > 0.0005 || sigStok_(a) !== sigStok_(b) || (a.exp || '') !== (b.exp || '')) bad[b.key] = 1; });
    Object.keys(am).forEach(k => { if (!bm[k] && Math.abs(am[k].stok) > 0.0005) bad[k] = 1; });
    const c = conf_(), kasA = pK.arch.reduce((s, r) => s + num_(r.Jumlah), 0), spA = pT.arch.filter(r => r.Status !== 'Direncanakan' && r.Tanggal).reduce((s, r) => s + num_(r.Total), 0);
    pl = { cut: cut, T: pT, O: pO, N: pN, K: pK, J: pJ, adj: adj, kel: kel, ok: !Object.keys(bad).length, bad: Object.keys(bad).map(k => (bm[k] ? bm[k].nama + ' (' + bm[k].satuan + ')' : k)).slice(0, 10),
      tertahan: Object.keys(freeze).length, saldoLama: num_(c.SaldoAwal), saldoBaru: num_(c.SaldoAwal) + kasA - spA };
    if (pl.ok) break;
    Object.keys(bad).forEach(k => freeze[k] = 1);
  }
  _C = {}; _AL = null;
  return pl;
}

function cekCut_(c) {
  c = txt_(c); if (!tglOk_(c)) throw new Error('Isi tanggal batas yang valid.');
  if (c > addDays_(today_(), -31)) throw new Error('Tanggal batas minimal 31 hari yang lalu agar data bulan berjalan tidak ikut diarsipkan.');
  return c;
}
function ringkasPlan_(pl) {
  const n = x => x.arch.length, cnt = s => { const z = sh_(s); return z ? Math.max(0, z.getLastRow() - 1) : 0; };
  return { cutoff: pl.cut, ok: pl.ok, bad: pl.bad, saldoLama: pl.saldoLama, saldoBaru: pl.saldoBaru, penyesuaianStok: pl.adj.length + pl.kel.length, tertahan: pl.tertahan,
    arsip: { belanja: n(pl.T), keluar: n(pl.O), opname: n(pl.N), kas: n(pl.K), jadwal: n(pl.J) },
    sisa: { belanja: pl.T.keep.length, keluar: pl.O.keep.length + pl.kel.length, opname: pl.N.keep.length + pl.adj.length, kas: pl.K.keep.length, jadwal: pl.J.keep.length },
    sudahDiArsip: { belanja: cnt(ARS.T), keluar: cnt(ARS.O), opname: cnt(ARS.N), kas: cnt(ARS.K), jadwal: cnt(ARS.J), log: cnt(ARS.L) },
    log: Math.max(0, sh_(SH.L).getLastRow() - 1) };
}

function eksekusiArsip_(pl, u) {
  try { backupHarian(); } catch (e) { throw new Error('Cadangan gagal dibuat, tutup buku dibatalkan: ' + e.message); }
  const pr = [[SH.T, ARS.T, pl.T.arch], [SH.O, ARS.O, pl.O.arch], [SH.N, ARS.N, pl.N.arch], [SH.K, ARS.K, pl.K.arch], [SH.J, ARS.J, pl.J.arch]];
  log_(u, 'TUTUP_BUKU_MULAI', { cut: pl.cut, saldoLama: pl.saldoLama, saldoBaru: pl.saldoBaru });
  pr.forEach(p => { if (!p[2].length) return; ensArs_(p[1]); const b = Math.max(0, sh_(p[1]).getLastRow() - 1); append_(p[1], p[2]); if (sh_(p[1]).getLastRow() - 1 < b + p[2].length) throw new Error('Penyalinan ke ' + p[1] + ' tidak lengkap; tidak ada data yang dihapus.'); });
  const sr = rows_(SH.P).filter(x => x.Kunci === 'SaldoAwal')[0];
  if (sr) sh_(SH.P).getRange(sr._r, 2).setValue(pl.saldoBaru); else append_(SH.P, [{ Kunci: 'SaldoAwal', Nilai: pl.saldoBaru }]);
  if (pl.adj.length) append_(SH.N, pl.adj);
  if (pl.kel.length) append_(SH.O, pl.kel);
  _C = {};
  const rs = {}; pr.forEach(p => { rs[p[0]] = p[2].map(r => r._r); });
  pr.forEach(p => { if (rs[p[0]].length) delRows_(p[0], rs[p[0]]); });
  const n = { belanja: pl.T.arch.length, keluar: pl.O.arch.length, opname: pl.N.arch.length, kas: pl.K.arch.length, jadwal: pl.J.arch.length };
  log_(u, 'TUTUP_BUKU', { cut: pl.cut, n: n, penyesuaian: pl.adj.length + pl.kel.length, saldoLama: pl.saldoLama, saldoBaru: pl.saldoBaru });
  return n;
}

function pangkasLog_(hari) {
  const s = sh_(SH.L), n = s.getLastRow() - 1; if (n < 1) return 0;
  const cut = addDays_(today_(), -hari), old = [], rs = [];
  s.getRange(2, 1, n, 4).getValues().forEach((r, i) => {
    const w = r[0] instanceof Date ? Utilities.formatDate(r[0], TZ, 'yyyy-MM-dd HH:mm:ss') : String(r[0]);
    if (w.slice(0, 10) < cut) { old.push([w, r[1], r[2], r[3]]); rs.push(i + 2); }
  });
  if (!old.length) return 0;
  const a = ensArs_(ARS.L); a.getRange(a.getLastRow() + 1, 1, old.length, 4).setValues(old);
  delRows_(SH.L, rs); return old.length;
}
function arsipLogOtomatis() { _C = {}; _AL = null; try { pangkasLog_(120); } catch (e) { Logger.log('Pangkas log gagal: ' + e.message); } }

reg_('arsipInfo', ['admin'], (p) => ringkasPlan_(planArsip_(cekCut_(p.cutoff))));
reg_('tutupBuku', ['admin'], (p, u) => {
  if (txt_(p.konfirmasi) !== 'TUTUP BUKU') throw new Error('Ketik TUTUP BUKU (huruf besar) untuk konfirmasi.');
  const pl = planArsip_(cekCut_(p.cutoff));
  if (!pl.ok) throw new Error('Verifikasi stok gagal untuk: ' + pl.bad.join(', ') + '. Tidak ada data yang diubah.');
  const tot = pl.T.arch.length + pl.O.arch.length + pl.N.arch.length + pl.K.arch.length + pl.J.arch.length;
  if (!tot) return { n: 0, backup: false };
  return { n: eksekusiArsip_(pl, u), backup: true, saldoBaru: pl.saldoBaru };
}, { write: true });
reg_('pangkasLog', ['admin'], (p, u) => {
  const h = Math.max(30, Math.round(num_(p.hari)) || 120), n = pangkasLog_(h); log_(u, 'PANGKAS_LOG', { hari: h, n: n }); return { n: n };
}, { write: true });
