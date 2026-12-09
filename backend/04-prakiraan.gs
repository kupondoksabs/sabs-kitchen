/* ===== SABS Kitchen - 04-prakiraan.gs : Prakiraan kebutuhan belanja otomatis =====
 * Kebutuhan = max(jadwal menu x resep, laju pakai 30 hari x horizon). Target beli = kebutuhan + stok minimum - stok yang masih layak pakai.
 */
function prakiraan_(hari) {
  hari = Math.max(1, Math.min(31, Math.round(num_(hari)) || 7));
  const td = today_(), end = addDays_(td, hari - 1), st = stok_(), sm = {}, c = conf_();
  st.forEach(x => sm[x.key] = x);
  const rm = {}; rows_(SH.R).forEach(r => (rm[r.Menu] = rm[r.Menu] || []).push(r));
  const jd = rows_(SH.J).filter(j => j.Tanggal >= td && j.Tanggal <= end), need = {}, tanpa = {};
  let porsi = 0;
  const N = (k, nama, sat) => need[k] = need[k] || { key: k, nama: nama, satuan: sat, resep: 0, rutin: 0 };
  jd.forEach(j => {
    const pr = num_(j.Porsi); porsi += pr;
    if (!rm[j.Menu]) { tanpa[j.Menu] = 1; return; }
    rm[j.Menu].forEach(r => { N(key_(r.Barang, r.Satuan), canon_(r.Barang), r.Satuan).resep += pr * num_(r.QtyPerPorsi); });
  });
  st.forEach(x => { if (x.pakai30 > 0) N(x.key, x.nama, x.satuan).rutin = x.pakai30 / 30 * hari; });
  const ph = {}; rows_(SH.T).filter(r => num_(r.Harga) > 0 && r.Tanggal).sort((a, b) => a.Tanggal < b.Tanggal ? -1 : 1).forEach(r => { ph[key_(r.Barang, r.Satuan)] = { h: num_(r.Harga), s: r.Supplier || '' }; });
  const keys = {}; st.forEach(x => keys[x.key] = 1); Object.keys(need).forEach(k => keys[k] = 1);
  const items = [], r3 = v => Math.round(v * 1000) / 1000;
  Object.keys(keys).forEach(k => {
    const x = sm[k], nd = need[k] || { resep: 0, rutin: 0 }, butuh = Math.max(nd.resep, nd.rutin);
    const pakai = x ? x.batches.filter(b => !b.exp || b.exp >= td).reduce((a, b) => a + b.q, 0) : 0, mn = x ? x.min : 0, mx = x ? x.maks : 0;
    let beli = butuh + mn - pakai;
    if (mx > 0) beli = Math.min(beli, Math.max(mx, butuh) - pakai);
    if (beli <= 0.0005) return;
    beli = Math.ceil(beli * 100) / 100;
    const hg = (ph[k] || {}).h || (x ? x.harga : 0) || 0, nama = x ? x.nama : need[k].nama, sat = x ? x.satuan : need[k].satuan;
    items.push({ key: k, nama: nama, satuan: sat, kat: x ? x.kat : kat_({ Barang: nama, Satuan: sat }), butuh: r3(butuh), stok: r3(pakai), min: mn, beli: beli, harga: hg, biaya: Math.round(beli * hg),
      supplier: (x && x.supUtama) || (ph[k] || {}).s || '', dasar: nd.resep >= nd.rutin && nd.resep > 0 ? 'jadwal menu' : nd.rutin > 0 ? 'pemakaian 30 hari' : 'stok minimum', status: x ? x.status : 'Baru' });
  });
  items.sort((a, b) => (a.supplier || '~') < (b.supplier || '~') ? -1 : (a.supplier || '~') > (b.supplier || '~') ? 1 : a.nama < b.nama ? -1 : 1);
  const total = items.reduce((a, x) => a + x.biaya, 0), ang = num_(c.AnggaranMingguan) * hari / 7;
  const exp = st.filter(x => x.batches.some(b => b.exp && b.exp >= td && b.exp <= end)).map(x => x.nama).slice(0, 8), I = [];
  if (!items.length) I.push('Stok mencukupi untuk ' + hari + ' hari ke depan.');
  else {
    I.push(items.length + ' barang perlu dibeli untuk ' + hari + ' hari ke depan, estimasi Rp ' + f_(total) + '.');
    if (ang > 0) I.push('Anggaran ' + hari + ' hari ±Rp ' + f_(ang) + ': estimasi ini ' + Math.round(total / ang * 100) + '% dari anggaran.');
    const h = items.filter(x => x.status === 'Habis').length; if (h) I.push(h + ' barang sudah habis — beli lebih dulu.');
  }
  if (!jd.length) I.push('Belum ada jadwal menu pada periode ini; prakiraan hanya memakai laju pemakaian dan stok minimum.');
  if (Object.keys(tanpa).length) I.push('Menu tanpa resep tidak ikut dihitung: ' + Object.keys(tanpa).join(', ') + '.');
  if (exp.length) I.push('Segera pakai (kedaluwarsa dalam periode): ' + exp.join(', ') + '.');
  return { hari: hari, dari: td, sampai: end, jadwal: jd.length, porsi: porsi, items: items, total: total, anggaran: ang, menuTanpaResep: Object.keys(tanpa), insight: I };
}
reg_('prakiraan', [], (p) => prakiraan_(p.hari), { cache: true });
