/* ===== SABS Kitchen - 06-pdf.gs : Laporan PDF dari server (rapi, ber-nomor & berkode dokumen) ===== */
function esc_(x) { return String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function rpf_(n) { return 'Rp ' + f_(num_(n)); }
function lapHtml_(r, oleh) {
  const c = r.conf || {}, t = r.tipe === 'bulan' ? 'BULANAN' : 'MINGGUAN';
  const kode = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, [r.a, r.b, r.sum.total, r.rincian.length, r.saldoAkhir].join('|')).map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('').slice(0, 8).toUpperCase();
  const nomor = 'LAP-' + (r.tipe === 'bulan' ? 'B' : 'M') + '-' + r.a.replace(/-/g, '') + '-' + kode;
  const th = 'style="border:1px solid #888;padding:4px 6px;background:#E8F5E9;text-align:left"', td = 'style="border:1px solid #bbb;padding:3px 6px"', tr_ = 'style="border:1px solid #bbb;padding:3px 6px;text-align:right"';
  const kv = [['Saldo awal', r.saldoAwal], ['Uang masuk', r.masuk], ['Total pengeluaran', r.sum.total], ['   Menu', r.sum.menu], ['   Di luar menu', r.sum.luar], ['Saldo akhir', r.saldoAkhir]]
    .map(x => '<tr><td ' + td + '>' + esc_(x[0]) + '</td><td ' + tr_ + '>' + rpf_(x[1]) + '</td></tr>').join('');
  const kat = r.perKat.map(k => '<tr><td ' + td + '>' + esc_(k.kat) + '</td><td ' + tr_ + '>' + rpf_(k.total) + '</td><td ' + tr_ + '>' + k.pct.toFixed(1) + '%</td></tr>').join('');
  const rin = r.rincian.map(x => '<tr><td ' + td + '>' + esc_(x.Tanggal) + '</td><td ' + td + '>' + esc_(x.Barang) + '</td><td ' + td + '>' + esc_(x.Kat) + '</td><td ' + tr_ + '>' + esc_(x.Qty) + ' ' + esc_(x.Satuan) + '</td><td ' + tr_ + '>' + (x.Harga === '' ? '-' : rpf_(x.Harga)) + '</td><td ' + tr_ + '>' + rpf_(x.Total) + '</td><td ' + td + '>' + esc_(x.Jenis) + '</td></tr>').join('')
    || '<tr><td colspan="7" ' + td + '>Tidak ada transaksi pada periode ini.</td></tr>';
  const ttd = ['Bendahara', 'Kepala Dapur', 'Pimpinan'].map((j, i) => '<td style="width:33%;text-align:center;vertical-align:top">' + j + '<br><br><br><br><br>' + esc_([c.Bendahara, c.KepalaDapur, c.Pimpinan][i] || '(.........................)') + '</td>').join('');
  return '<html><head><meta charset="utf-8"></head><body style="font-family:Arial,Helvetica,sans-serif;font-size:10pt;color:#111">'
    + '<div style="text-align:center;border-bottom:3px double #111;padding-bottom:6px"><div style="font-size:15pt;font-weight:bold">' + esc_(c.Instansi || 'Sulthon Aulia Boarding School') + '</div><div>' + esc_(c.Alamat || '') + '</div><div style="font-size:12pt;font-weight:bold;margin-top:6px">LAPORAN BELANJA DAPUR ' + t + '</div><div>Periode ' + esc_(r.a) + ' s.d. ' + esc_(r.b) + ' &nbsp;·&nbsp; No. ' + nomor + '</div></div>'
    + '<table style="border-collapse:collapse;width:60%;margin-top:10px">' + kv + '</table>'
    + '<p style="font-weight:bold;margin:12px 0 4px">Ringkasan & evaluasi</p><ul style="margin:0 0 0 16px;padding:0">' + r.ringkas.map(x => '<li>' + esc_(x) + '</li>').join('') + '</ul>'
    + '<p style="font-weight:bold;margin:12px 0 4px">Pengeluaran per kategori</p><table style="border-collapse:collapse;width:70%"><tr><th ' + th + '>Kategori</th><th ' + th + '>Total</th><th ' + th + '>%</th></tr>' + kat + '</table>'
    + '<p style="font-weight:bold;margin:12px 0 4px">Rincian belanja</p><table style="border-collapse:collapse;width:100%"><tr><th ' + th + '>Tanggal</th><th ' + th + '>Barang</th><th ' + th + '>Kategori</th><th ' + th + '>Jumlah</th><th ' + th + '>Harga</th><th ' + th + '>Total</th><th ' + th + '>Jenis</th></tr>' + rin + '</table>'
    + '<table style="width:100%;margin-top:30px"><tr>' + ttd + '</tr></table>'
    + '<p style="font-size:8pt;color:#555;margin-top:18px">Dicetak oleh ' + esc_(oleh) + ' pada ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm') + ' WIB · Kode dokumen ' + kode + ' (berubah bila data periode ini berubah).</p></body></html>';
}
reg_('exportPdf', [], (p, u) => {
  const r = lap_(p.tipe === 'bulan' ? 'bulan' : 'minggu', p.tanggal), html = lapHtml_(r, u.nama);
  const pdf = Utilities.newBlob(html, 'text/html', 'laporan.html').getAs('application/pdf');
  return { nama: 'Laporan_' + r.tipe + '_' + r.a + '.pdf', b64: Utilities.base64Encode(pdf.getBytes()) };
});
