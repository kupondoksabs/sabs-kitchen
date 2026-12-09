# SABS Kitchen – PWA lewat GitHub Pages

Backend tetap Google Apps Script + Google Sheets. Tampilan (Index.html) dihosting di GitHub Pages dan bisa dipasang di HP seperti aplikasi.

## A. Backend (Apps Script)
1. Buka proyek Apps Script → tempel isi `Api.gs` ke `Code.gs` (di atas blok "Keamanan (v2.4)").
2. **Deploy → Deployment baru → Jenis: Aplikasi web**
   - Jalankan sebagai: **Saya**
   - Yang memiliki akses: **Siapa saja (Anyone)**
3. Setujui izin, lalu salin URL yang berakhiran `/exec`.
4. Setiap kali Code.gs diubah: **Deploy → Kelola deployment → ✏️ → Versi baru → Deploy** (URL tetap sama).

## B. Frontend (GitHub)
1. Buat repositori baru (mis. `sabs-kitchen`). Upload **semua isi folder ini** (termasuk folder `icons`).
2. Salin Index.html lama Anda ke repositori dengan nama **`index.html`** (huruf kecil), lalu edit sesuai `head-snippet.html`:
   hapus baris `<meta name="viewport" …>` lama dan tempel blok snippet di dalam `<head>`.
3. Buka `config.js`, isi URL `/exec` dari langkah A.3.
4. **Settings → Pages → Source: Deploy from a branch → `main` / `(root)`** → Save.
5. Tunggu ±1 menit; alamat: `https://<username>.github.io/<repo>/`

## C. Pasang di HP
- Android (Chrome): ⋮ → **Instal aplikasi / Tambahkan ke layar utama**
- iPhone (Safari): Bagikan → **Tambah ke Layar Utama**

## Catatan
- `Index.html` yang sama tetap bisa dibuka dari Apps Script; `pwa-shim.js` otomatis tidak aktif di sana.
- Setelah memperbarui file di GitHub, naikkan `VERSI` di `sw.js` (mis. `sabs-v2`) agar HP mengambil versi baru.
- URL Web App bersifat publik, tetapi semua data dilindungi login (token sesi 6 jam, batas 5 kali salah login).
- Jika akun Google Workspace Anda melarang akses "Anyone", minta admin domain mengizinkannya, atau gunakan akun Gmail biasa untuk proyek ini.
- Aplikasi memerlukan internet; saat offline hanya tampilan yang terbuka, data tidak dapat dimuat.

## Pembaruan performa & perbaikan (v3)
- **index.html**: Chart.js kini dimuat (penyebab error `Chart is not defined`); xlsx dimuat hanya saat fitur Excel dipakai; cache baca 45 detik di sisi klien; halaman Belanja default 30 hari terakhir.
- **Performa.gs** (file baru di Apps Script, letakkan di bawah Code.gs): cache hasil baca di server, dibuang otomatis saat ada perubahan data. Setelah ditempel: Deploy → Kelola deployment → Versi baru.
- **sw.js** naik ke `sabs-kitchen-v3`: pustaka CDN di-cache, file lokal tampil seketika.
