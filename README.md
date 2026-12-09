# SABS Kitchen

Aplikasi dapur (belanja, stok FEFO, menu/resep, keuangan, laporan) — PWA di GitHub Pages + backend Google Apps Script.

## Struktur
```
index.html            kerangka halaman (memuat css/ dan js/)
css/  js/             modul tampilan (urut nomor = urut muat)
sw.js  pwa-shim.js  config.js  manifest.json   PWA (service worker, jembatan ke Apps Script, alamat API)
backend/Code.gs       (salin Code.gs Anda ke sini HANYA untuk menjalankan uji dengan kode asli)
backend/01..06-*.gs   fitur backend baru (dasar, arsip, nota, prakiraan, notifikasi, PDF)
tools/                build-backend.js -> dist/Fitur.gs · build-apps-script.js -> dist/Index.html
tests/                backend.test.js (logika server) · smoke.js + ui-fitur.js (UI, Playwright) · shot.js (tangkapan layar HP: node tests/shot.js kas out.png gelap 360)
```

## Pasang backend (sekali)
1. Apps Script → buka proyek yang sudah berisi `Code.gs`.
2. Tambah file baru, nama bebas (mis. `Fitur`), tempel isi **`dist/Fitur.gs`** (atau tempel 01–06 berurutan). **Harus di bawah `Code.gs`.**
3. Jalankan menu **SABS Kitchen → Setup** sekali (membuat sheet `Arsip_*` dan pengaturan baru).
4. Deploy → Kelola deployment → **Versi baru**.
5. Di aplikasi: **Pengaturan → Otomasi** → isi email/Telegram, kunci API (untuk baca nota), lalu **Pasang jadwal otomatis** (Google akan meminta izin kirim email).

## Pasang frontend
Unggah isi folder ini (tanpa `backend/`, `tests/`, `tools/`, `dist/`) ke repo GitHub Pages. Naikkan `V`/`CACHE` di `sw.js` setiap rilis. Versi Apps Script (HtmlService): `node tools/build-apps-script.js`, tempel `dist/Index.html`.

## Fitur baru
| Fitur | Cara kerja |
|---|---|
| **Mode offline** | Catat belanja, barang keluar, uang masuk, opname, cek dapur, jadwal tetap bisa saat tanpa sinyal: disimpan di perangkat (IndexedDB), dikirim otomatis saat online. Tiap permintaan membawa ID unik (`cid`) sehingga server tidak menggandakan walau terkirim ulang. Foto Dokumentasi/Cek butuh online. |
| **Tutup buku / arsip** | Pengaturan → Arsip Data. Memindahkan data lama ke sheet `Arsip_*`; stok, sisa batch kedaluwarsa & saldo kas diverifikasi identik lebih dulu, cadangan dibuat otomatis. Pangkas log otomatis tiap tanggal 1. |
| **Baca foto nota** | Form Catat Belanja → foto nota → “Baca isi nota dari foto”. Memakai API Claude (berbayar, kunci disimpan di Script Properties). Hasil hanya mengisi formulir. |
| **Laporan PDF** | Laporan → “Unduh PDF resmi” (dibuat server; ber-nomor & kode dokumen). |
| **Prakiraan belanja** | Analisis → Prakiraan Belanja: dari jadwal menu × resep, laju pemakaian 30 hari, stok layak pakai & stok minimum; bisa jadi draft belanja atau disalin ke WhatsApp. |
| **Notifikasi** | Email + Telegram: ringkasan harian 06.00, pengingat cek pagi 10.00, kendala dapur seketika. |
| **Lainnya** | Chart.js/xlsx diperbaiki; cache baca di klien & server; sesi bertahan 5,5 jam di perangkat; SW meng-cache pustaka CDN. |

## Uji
```
npm install            # hanya untuk uji UI (playwright)
npm test
```
`tests/backend.test.js` memakai salinan inti `Code.gs` (`tests/fixtures/core-min.gs`); jika `backend/Code.gs` ada, uji berjalan terhadap kode asli Anda — **disarankan dijalankan sekali sebelum tutup buku pertama**.
