// Jalankan dari folder proyek:  node tools/apply-patch.js
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const P = [
 // urut tabel: angka desimal "1.5 kg" tidak lagi dibaca 15
 ['js/10-core.js', String.raw`n=parseFloat(s.replace(/[^\d,-]/g,'').replace(',','.'))`, String.raw`n=parseFloat((/^(Rp\s)?-?\d{1,3}(\.\d{3})+(,\d+)?(\s|$)/.test(s)?s.replace(/\./g,''):s).replace(',','.').replace(/[^\d.-]/g,''))`],
 // nama berisi tanda petik (mis. Na'na) membuat tombol Simpan mati
 ['js/10-core.js', "key:'${esc(x.key)}'", "key:${esc(JSON.stringify(x.key))}"],
 ['js/10-core.js', "username:'${esc(un)}'", "username:${esc(JSON.stringify(un))}"],
 // foto nota offline bisa terunggah dua kali
 ['js/50-app.js', "window.camDel=(id,i)=>", "window.camClear=()=>{delete CAMX.camNota};\nwindow.camDel=(id,i)=>"],
 ['js/60-fitur.js', "badge(); const m = 'Offline: data disimpan", "if (window.camClear) camClear(); badge(); const m = 'Offline: data disimpan"],
 ['index.html', '?v=6', '?v=7'],
 ['index.html', '<link rel="stylesheet" href="css/60-mobile.css?v=7">', '<link rel="stylesheet" href="css/60-mobile.css?v=7">\n<link rel="stylesheet" href="css/70-polish.css?v=7">'],
 // tombol Instal tidak pernah muncul karena elemennya tidak ada
 ['index.html', '<script src="js/10-core.js?v=7"></script>', '<button id="btnInstall" class="btn" style="display:none">Instal Aplikasi</button>\n<script src="js/10-core.js?v=7"></script>'],
 ['index.html', '<script src="js/90-pwa.js?v=7"></script>', '<script src="js/90-pwa.js?v=7"></script>\n<script src="js/70-polish.js?v=7"></script>'],
 ['sw.js', 'sabs-kitchen-v6', 'sabs-kitchen-v7'],
 ['sw.js', "'?v=6'", "'?v=7'"],
 ['sw.js', "'60-mobile']", "'60-mobile', '70-polish']"],
 ['sw.js', "'90-pwa']", "'90-pwa', '70-polish']"],
 // halaman galat (404/500) jangan sampai tersimpan di cache
 ['sw.js', "const cp = res.clone(); caches.open(CACHE).then((c) => c.put(req, cp));\n          done = true;", "if (res.ok) { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); }\n          done = true;"],
];
const out = {}, miss = [];
for (const [f, a, b] of P) {
  if (!(f in out)) out[f] = fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
  if (out[f].includes(b)) continue;
  if (!out[f].includes(a)) miss.push(f + ': ' + a.slice(0, 50)); else out[f] = out[f].split(a).join(b);
}
if (miss.length) { console.error('Tidak ada yang diubah. Teks berikut tidak ditemukan:\n' + miss.join('\n')); process.exit(1); }
for (const f in out) fs.writeFileSync(path.join(root, f), out[f]);
console.log('Selesai:', Object.keys(out).join(', '));
