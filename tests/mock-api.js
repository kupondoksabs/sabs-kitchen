// Backend tiruan untuk uji UI: meniru bentuk respons Code.gs secukupnya. Dipakai smoke.js.
const td = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
const T = [{ ID: 'NT-1-1', Tanggal: td, Nota: 'NT-1', Barang: 'Beras', Kategori: 'Bahan Pokok', Kat: 'Bahan Pokok', Qty: 10, Satuan: 'kg', Harga: 14000, Total: 140000, Jenis: 'Menu', Supplier: 'Toko A', Status: 'Diterima', Keterangan: '', Catatan_Migrasi: '', Kedaluwarsa: '' }];
const stokRow = { key: 'beras|kg', kode: 'B0001', nama: 'Beras', satuan: 'kg', stok: 10, min: 5, maks: 0, harga: 14000, rata: 14000, nilai: 140000, exp: '', hariHabis: null, status: 'Aman', kat: 'Bahan Pokok', kategori: '', lokasi: '', supplier: '', batches: [] };
const sum = { total: 140000, menu: 140000, luar: 0, n: 1 };
module.exports = (a, p, st) => {
  const H = {
    login: () => ({ token: 't1', user: { username: 'admin', nama: 'Admin', role: 'admin' } }),
    conf: () => ({ Instansi: 'SABS', Santri: 100, SaldoAwal: 0, AnggaranMingguan: 0, HariExp: 7 }),
    notif: () => [['warn', 'Contoh peringatan']],
    dash: () => ({ sum, masuk: 0, saldo: -140000, minggu: 140000, anggaranMinggu: 0, jenisBarang: 1, nilaiStok: 140000, menipis: [], harian: [[td, 140000]], top: [{ nama: 'Beras', total: 140000, kali: 1 }], belumLengkap: 0, terbaru: [], bulanList: [td.slice(0, 7)], ringkas: ['Biaya per santri per hari: Rp 1.400 (100 santri).'], ringkasMinggu: td, hargaNaik: [], perSantri: 1400, santri: 100, katAng: [], bulanAng: td.slice(0, 7) }),
    cekAlert: () => ({ n: 0, baru: 0, top: [], pagi: true, sore: true }),
    listBelanja: () => T, namaBarang: () => [{ nama: 'Beras', satuan: 'kg', harga: 14000, kat: 'Bahan Pokok', jenis: 'Menu' }],
    stok: () => [stokRow], listKeluar: () => [], listKas: () => ({ rows: [], saldoAwal: 0, masuk: 0, keluar: 140000, saldo: -140000, anggaran: 0, katAng: [], bulan: td.slice(0, 7) }),
    resep: () => [], jadwal: () => [], analisisKeu: () => ({ bulan: '', bulanList: [], sum, prevSum: { total: 0 }, rata: 0, span: 1, proy: null, saldo: 0, runway: null, mingguan: [], kat: [], polaHari: [], freq: [], topNilai: [], naik: [], turun: [], anggaran: [], bulanAng: td.slice(0, 7), insight: [] }),
    laporan: () => ({ tipe: 'minggu', a: td, b: td, days: 7, sum, prev: { total: 0 }, delta: null, saldoAwal: 0, masuk: 0, saldoAkhir: -140000, rincian: [], top: [], hari: null, rata: 0, anggaran: 0, perKat: [], perSantri: null, ringkas: [], perluBeli: [], belumLengkap: 0, conf: { Instansi: 'SABS' } }),
    addBelanja: (p) => { st.added.push(p); return { nota: p.nota || 'NT-AUTO' }; },
    prakiraan: (p) => ({ hari: +p.hari || 7, dari: td, sampai: td, jadwal: 2, porsi: 300, total: 252000, anggaran: 0, menuTanpaResep: [], insight: ['1 barang perlu dibeli.'], items: [{ key: 'beras|kg', nama: 'Beras', satuan: 'kg', kat: 'Bahan Pokok', butuh: 20, stok: 5, min: 3, beli: 18, harga: 14000, biaya: 252000, supplier: 'Toko A', dasar: 'jadwal menu', status: 'Menipis' }] }),
    statusRahasia: () => ({ ANTHROPIC_API_KEY: true, ANTHROPIC_MODEL: 'claude-sonnet-5-5', TELEGRAM_TOKEN: false, TELEGRAM_CHAT: '' }),
    statusOtomatis: () => ({ notifHarian: false, notifCek: false, arsipLogOtomatis: false }),
    arsipInfo: (p) => ({ cutoff: p.cutoff, ok: true, bad: [], saldoLama: 0, saldoBaru: 1000, penyesuaianStok: 3, tertahan: 0, arsip: { belanja: 5, keluar: 4, opname: 1, kas: 2, jadwal: 0 }, sisa: { belanja: 9, keluar: 8, opname: 2, kas: 1, jadwal: 3 }, sudahDiArsip: {}, log: 10 }),
    bacaNota: () => ({ tanggal: td, nota: 'A-77', supplier: 'Toko Makmur', total: 330000, peringatan: ['Contoh peringatan'], items: [{ nama: 'Beras', qty: 10, satuan: 'kg', harga: 14000, total: 140000, kategori: 'Bahan Pokok', baru: false }, { nama: 'Telur', qty: 5, satuan: 'kg', harga: 38000, total: 190000, kategori: 'Protein', baru: true }] }),
    exportPdf: () => ({ nama: 'Laporan.pdf', b64: 'JVBERi0xLjQ=' }),
    keluar: (p) => { st.keluar = (st.keluar || []).concat([p]); return true; },
    listAlias: () => [], listImport: () => [],
    me: () => ({ username: 'admin', nama: 'Admin', role: 'admin', punyaPin: false }),
  };
  if (!H[a]) throw new Error('mock: aksi belum ditiru: ' + a);
  return H[a](p);
};
