/* 60-fitur.js : antrean offline, baca foto nota, prakiraan belanja, PDF laporan, otomasi & arsip */
(function () {
'use strict';
const Q = s => document.querySelector(s);
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(16).slice(2));
const isNet = e => /koneksi|terlalu lama/i.test(String((e && e.message) || e));
const msg = e => String((e && e.message) || e).replace(/^Error:\s*/, '');
const dl = (b64, nama, tipe) => { const b = atob(b64), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([u], { type: tipe })); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); };

/* ================= 1. ANTREAN OFFLINE ================= */
let _db;
const db = () => _db || (_db = new Promise((ok, no) => { if (!window.indexedDB) return no(new Error('IndexedDB tidak tersedia')); const r = indexedDB.open('sabs_q', 1); r.onupgradeneeded = () => r.result.createObjectStore('q', { keyPath: 'id', autoIncrement: true }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
const tx = (m, fn) => db().then(d => new Promise((ok, no) => { const t = d.transaction('q', m), r = fn(t.objectStore('q')); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }));
const qAll = () => tx('readonly', s => s.getAll()), qAdd = j => tx('readwrite', s => s.add(j)), qPut = j => tx('readwrite', s => s.put(j)), qDel = id => tx('readwrite', s => s.delete(id));
const QA = new Set(['addBelanja', 'keluar', 'addKas', 'opname', 'saveCek', 'addJadwal']);
const PERSIST = new Set(['namaBarang', 'stok', 'resep', 'conf']);
const LBL = { addBelanja: j => 'Belanja ' + ((j.p.items || []).length) + ' barang · ' + j.p.tanggal, keluar: j => 'Barang keluar ' + (j.p.qty || '') + ' · ' + (j.p.tanggal || ''), addKas: j => 'Uang masuk Rp ' + (j.p.jumlah || ''), opname: () => 'Stok opname', saveCek: j => (j.p.jenis || 'Cek') + ' dapur', addJadwal: j => 'Jadwal ' + (j.p.menu || '') };
const _call = window.call;
let flushing = false, stale = false;

window.call = function (a, p) {
  if (a === 'uploadFoto' && !navigator.onLine) return Promise.reject(new Error('Foto tidak dapat diunggah saat offline. Simpan tanpa foto atau coba lagi setelah online.'));
  if (QA.has(a)) {
    p = Object.assign({}, p || {}); p.cid = p.cid || uuid();
    if (!navigator.onLine) return enqueue(a, p);
    return _call(a, p).catch(e => isNet(e) ? enqueue(a, p) : Promise.reject(e));
  }
  if (PERSIST.has(a)) return _call(a, p).then(r => { try { localStorage.setItem('rc_' + a, JSON.stringify(r)); } catch (e) {} return r; }, e => {
    const h = isNet(e) && localStorage.getItem('rc_' + a); if (!h) throw e;
    if (!stale) { stale = true; setTimeout(() => stale = false, 15000); snack('Offline: menampilkan data terakhir yang tersimpan.'); } return JSON.parse(h);
  });
  return _call(a, p);
};
async function enqueue(a, p) {
  const j = { a, p, user: USER && USER.username, t: Date.now(), status: 'tunggu' };
  if (a === 'addBelanja') j.fotos = [...document.querySelectorAll('#camNota_p img')].map(i => i.src).filter(s => s.startsWith('data:'));
  try { await qAdd(j); } catch (e) { throw new Error('Tidak ada koneksi, dan antrean offline tidak tersedia di perangkat ini.'); }
  badge(); const m = 'Offline: data disimpan di perangkat dan dikirim otomatis saat online.'; snack(m); setTimeout(() => { if (!navigator.onLine) snack(m); }, 1300);
  return a === 'addBelanja' ? { nota: p.nota || '(menunggu kirim)', queued: true } : a === 'opname' ? { selisih: 0, queued: true } : { queued: true, n: 0 };
}
async function flush() {
  if (flushing || !navigator.onLine || !USER) return; flushing = true; let sent = 0;
  try {
    const all = (await qAll()).filter(j => j.user === USER.username && j.status !== 'gagal').sort((x, y) => x.id - y.id);
    for (const j of all) {
      try {
        const r = await _call(j.a, j.p);                         // cid yang sama -> server tidak menggandakan
        if (j.a === 'addBelanja' && j.fotos && j.fotos.length) {
          try { const urls = []; for (const d of j.fotos) urls.push((await _call('uploadFoto', { name: 'nota', data: d })).url); await _call('saveDok', { items: [{ jenis: 'Nota / struk', nota: r.nota, ket: 'Belanja ' + j.p.tanggal, fotos: urls }] }); }
          catch (e) { if (isNet(e)) throw e; snack('Belanja terkirim, tetapi foto nota gagal diunggah.'); }
        }
        await qDel(j.id); sent++;
      } catch (e) {
        if (isNet(e) || /SESI_HABIS/.test(msg(e))) break;
        j.status = 'gagal'; j.err = msg(e); await qPut(j);
      }
    }
  } catch (e) {} finally { flushing = false; badge(); }
  if (sent) { bustCache(); snack(sent + ' data offline berhasil dikirim'); const c = window.__cur; if (c && ['dash', 'belanja', 'stok', 'kas', 'cek'].includes(c[0])) window.go(c[0], c[1]); }
}
async function badge() {
  let el = Q('#qpill'); if (!el) { document.body.insertAdjacentHTML('beforeend', '<div id="qpill" class="noprint" onclick="qOpen()"></div>'); el = Q('#qpill'); }
  let q = []; try { q = (await qAll()).filter(j => !USER || j.user === USER.username); } catch (e) {}
  const n = q.filter(j => j.status !== 'gagal').length, g = q.length - n, off = !navigator.onLine;
  el.style.display = (off || q.length) && USER ? 'block' : 'none';
  el.className = g ? 'bad' : off ? 'on' : '';
  el.textContent = (off ? 'Offline' : 'Antrean') + (n ? ' · ' + n + ' menunggu' : '') + (g ? ' · ' + g + ' gagal' : '');
}
window.qOpen = async () => {
  const q = (await qAll()).filter(j => !USER || j.user === USER.username).sort((a, b) => a.id - b.id);
  modal(`<h3 style="margin-top:0">Antrean offline</h3><p class="hint">${navigator.onLine ? 'Online. Data di bawah dikirim otomatis; tekan Kirim sekarang untuk memaksa.' : 'Anda sedang offline. Data disimpan di perangkat ini dan dikirim otomatis saat sinyal kembali.'}</p>`
    + (q.map(j => `<div class="qrow"><div><b>${esc((LBL[j.a] || (() => j.a))(j))}</b><div class="hint">${new Date(j.t).toLocaleString('id-ID')}${j.fotos && j.fotos.length ? ' · ' + j.fotos.length + ' foto' : ''}</div>${j.status === 'gagal' ? `<div style="color:var(--er);font-size:.85em">Ditolak server: ${esc(j.err)}</div>` : ''}</div><div>${j.status === 'gagal' ? `<button class="btn sm o" onclick="qRetry(${j.id})">Coba lagi</button> ` : ''}<button class="btn sm w" onclick="qDrop(${j.id})">Hapus</button></div></div>`).join('') || '<p class="emp">Antrean kosong.</p>')
    + `<p class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn o" onclick="closeM()">Tutup</button><button class="btn" onclick="closeM();qFlush()">Kirim sekarang</button></p>`);
};
window.qFlush = () => flush();
window.qRetry = async id => { const j = (await qAll()).find(x => x.id === id); if (j) { j.status = 'tunggu'; delete j.err; await qPut(j); } closeM(); flush(); };
window.qDrop = async id => { if (confirm('Hapus data ini dari antrean? Data tidak akan dikirim.')) { await qDel(id); badge(); qOpen(); } };
addEventListener('online', () => { badge(); flush(); }); addEventListener('offline', badge);
document.addEventListener('visibilitychange', () => { if (!document.hidden) flush(); });
setInterval(() => { badge(); flush(); }, 45000);
const _start = window.start; window.start = function () { const r = _start.apply(this, arguments); setTimeout(() => { badge(); flush(); }, 1500); return r; };
const _lo = window.logout; window.logout = function () { Object.keys(localStorage).filter(k => k.startsWith('rc_')).forEach(k => localStorage.removeItem(k)); return _lo.apply(this, arguments); };
if (USER) setTimeout(() => { badge(); flush(); }, 1800);

/* ================= 2. BACA FOTO NOTA ================= */
const _fb = window.formB;
window.formB = async function (items, st) {
  await _fb(items, st);
  if (!can('admin', 'kepala', 'belanja')) return;
  const c = Q('#camNota_p');
  if (c) c.insertAdjacentHTML('afterend', '<div class="ocrbox"><button type="button" class="btn o sm" id="ocrbtn" onclick="ocrNota()">Baca isi nota dari foto</button> <span class="hint">Mengisi formulir dari foto; periksa lagi sebelum menyimpan.</span><div id="ocrinfo"></div></div>');
};
window.ocrNota = () => act(async () => {
  const im = Q('#camNota_p img'); if (!im) return snack('Ambil foto nota dulu, lalu tekan tombol ini.');
  if (!navigator.onLine) return snack('Membaca nota membutuhkan koneksi internet.');
  const b = Q('#ocrbtn'); b.disabled = true; b.textContent = 'Membaca nota…';
  try { ocrFill(await call('bacaNota', { data: im.src })); } finally { b.disabled = false; b.textContent = 'Baca isi nota dari foto'; }
});
function ocrFill(r) {
  if (r.tanggal) Q('#ft').value = r.tanggal; if (r.nota && !Q('#fn').value) Q('#fn').value = r.nota; if (r.supplier && !Q('#fs').value) Q('#fs').value = r.supplier;
  const box = Q('#items');
  box.innerHTML = r.items.map(i => window.xrow({ nama: i.nama, kategori: i.kategori, qty: i.qty, satuan: i.satuan, harga: i.harga === '' ? '' : Math.round(i.harga * 100) / 100, jenis: 'Menu' })).join('') || window.xrow({});
  [...box.querySelectorAll('.ir')].forEach((row, k) => { const i = r.items[k]; if (!i) return; if (i.total !== '') { row.querySelector('.it').value = Math.round(i.total).toLocaleString('id-ID'); row.dataset.src = 'total'; } if (i.baru) row.querySelector('.in').style.borderColor = 'var(--er)'; });
  window.tot();
  Q('#ocrinfo').innerHTML = `<div class="warn"><b>${r.items.length} barang terbaca.</b> Pastikan jumlah, satuan, dan harga sesuai nota. Kotak merah = nama belum pernah dipakai (barang baru).${r.peringatan.map(x => '<br>• ' + esc(x)).join('')}</div>`;
}

/* ================= 3. PRAKIRAAN BELANJA ================= */
const AT = [['keu', 'Keuangan'], ['stok', 'Stok Barang'], ['minggu', 'Mingguan'], ['harga', 'Harga Barang'], ['prakiraan', 'Prakiraan Belanja']];
const anBar = c => `<div class="tabs">${AT.map(t => `<button class="${t[0] === c ? 'on' : ''}" onclick="go('analisis',{tab:'${t[0]}'})">${t[1]}</button>`).join('')}</div>`;
const _an = P.analisis;
P.analisis = async function (a) { a = a || {}; if (a.tab === 'prakiraan') return prak(a); await _an(a); const t = Q('#main .tabs'); if (t) t.outerHTML = anBar(a.tab || 'keu'); };
async function prak(a) {
  const d = await call('prakiraan', { hari: a.hari || 7 }); LAST.pk = d;
  const W = can('admin', 'kepala', 'belanja');
  Q('#main').innerHTML = anBar('prakiraan') + `<div class="row noprint"><div><label>Prakiraan untuk</label><select onchange="go('analisis',{tab:'prakiraan',hari:this.value})">${[3, 7, 14, 21].map(h => `<option value="${h}" ${h === d.hari ? 'selected' : ''}>${h} hari ke depan (${d.dari.slice(5)} s.d. ${d.sampai.slice(5)})</option>`).join('')}</select></div>${W ? '<button class="btn" onclick="pkDraft()">Buat draft belanja</button>' : ''}<button class="btn o" onclick="pkCopy()">Salin daftar belanja</button></div>
  <div class="grid" style="margin-top:12px"><div class="stat"><span>Barang perlu dibeli</span><b>${d.items.length}</b></div><div class="stat"><span>Estimasi biaya</span><b>${rp(d.total)}</b></div><div class="stat"><span>Anggaran periode</span><b>${d.anggaran ? rp(d.anggaran) : '-'}</b></div><div class="stat"><span>Jadwal menu / porsi</span><b>${d.jadwal} / ${d.porsi}</b></div></div>
  <div class="card"><b>Kesimpulan otomatis</b><ul>${d.insight.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
  <div class="card">${tbl('t_pk', ['Barang', 'Supplier', 'Dasar', 'Butuh>', 'Stok layak>', 'Beli>', 'Harga>', 'Estimasi>', 'Status'], d.items.map(x => [esc(x.nama), esc(x.supplier || '-'), esc(x.dasar), x.butuh + ' ' + esc(x.satuan), x.stok + ' ' + esc(x.satuan), `<b>${x.beli}</b> ${esc(x.satuan)}`, x.harga ? rp(x.harga) : '-', rp(x.biaya), `<span class="chip ${cls(x.status)}">${esc(x.status)}</span>`]),
    { sel: 1, ids: d.items.map(x => x.key), bulk: (W ? [['Draft dari yang dipilih', 'pkDraft(1)']] : []).concat([['Salin yang dipilih', 'pkCopy(1)']]), empty: 'Tidak ada barang yang perlu dibeli untuk periode ini.' })}
  <p class="hint">Kebutuhan = nilai terbesar dari (jadwal menu × resep) dan (laju pemakaian 30 hari × lama periode). Target = kebutuhan + stok minimum − stok yang masih layak (belum kedaluwarsa). Lengkapi jadwal menu, resep, dan stok minimum agar makin akurat.</p></div>`;
}
const pkItems = sel => { const d = LAST.pk, k = sel ? selIds('t_pk') : []; return d.items.filter(x => !k.length || k.includes(x.key)); };
window.pkDraft = sel => { const it = pkItems(sel); if (it.length) formB(it.map(x => ({ nama: x.nama, satuan: x.satuan, qty: x.beli, harga: x.harga, kategori: x.kat, jenis: 'Menu' })), 'Direncanakan'); };
window.pkCopy = sel => {
  const it = pkItems(sel), g = {}; it.forEach(x => (g[x.supplier || 'Tanpa supplier'] = g[x.supplier || 'Tanpa supplier'] || []).push(x));
  const t = 'Daftar belanja ' + today() + '\n' + Object.keys(g).map(s => '\n*' + s + '*\n' + g[s].map(x => '- ' + x.nama + ' ' + x.beli + ' ' + x.satuan).join('\n')).join('\n');
  (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => snack('Daftar belanja disalin'), () => { prompt('Salin daftar belanja:', t); });
};

/* ================= 4. LAPORAN PDF ================= */
const _lp = P.laporan;
P.laporan = async function (a) { await _lp(a); const tipe = (a && a.tipe) || 'minggu', r = Q('#main .card.noprint .row'); if (r) r.insertAdjacentHTML('beforeend', `<button class="btn o" onclick="pdfLap('${tipe}',document.getElementById('lt').value)">Unduh PDF resmi</button>`); };
window.pdfLap = (tipe, tgl) => act(async () => { snack('Menyiapkan PDF…'); const r = await call('exportPdf', { tipe, tanggal: tgl }); dl(r.b64, r.nama, 'application/pdf'); snack('PDF diunduh'); });

/* ================= 5. PENGATURAN: OTOMASI & ARSIP ================= */
const STB = () => [['saya', 'Akun Saya'], ['tampil', 'Tampilan'], ['kelola', 'Kelola Data']].concat(can('admin') ? [['org', 'Instansi & Keuangan'], ['user', 'Pengguna'], ['otomasi', 'Otomasi'], ['arsip', 'Arsip Data'], ['data', 'Data & Cadangan'], ['log', 'Log']] : []);
const stBar = c => `<div class="tabs">${STB().map(t => `<button class="${t[0] === c ? 'on' : ''}" onclick="go('set','${t[0]}')">${t[1]}</button>`).join('')}</div>`;
const _st2 = P.set;
P.set = async function (tab) { tab = tab || 'saya'; if (can('admin') && tab === 'otomasi') return otomasi(); if (can('admin') && tab === 'arsip') return arsip(); await _st2(tab); const t = Q('#main .tabs'); if (t) t.outerHTML = stBar(tab); };
const chip = (ok, y, n) => `<span class="chip ${ok ? 'Aman' : 'warn'}">${ok ? y : n}</span>`;

async function otomasi() {
  const [c, rs, ot] = await Promise.all([call('conf'), call('statusRahasia'), call('statusOtomatis')]), on = Object.values(ot).every(Boolean);
  Q('#main').innerHTML = stBar('otomasi') + `<div class="card"><b>Notifikasi otomatis</b> ${chip(on, 'jadwal aktif', 'jadwal belum aktif')}
  <p class="hint">Ringkasan harian (06.00): stok habis/menipis, kedaluwarsa, anggaran, kendala dapur, dan prakiraan belanja 7 hari. Pengingat cek pagi (10.00). Laporan kendala dikirim seketika.</p>
  <div class="row"><div><label>Email penerima (pisahkan dengan koma)</label><input id="ot_em" value="${esc(c.EmailNotif || '')}" placeholder="kepala@contoh.sch.id, bendahara@contoh.sch.id"></div><button class="btn" onclick="otEmail()">Simpan email</button></div>
  <div class="row"><div><label>Token bot Telegram ${chip(rs.TELEGRAM_TOKEN, 'terisi', 'kosong')}</label><input id="ot_tt" type="password" autocomplete="off" placeholder="${rs.TELEGRAM_TOKEN ? '•••••• (kosongkan untuk tidak mengubah)' : 'dari @BotFather'}"></div><div><label>Chat ID / grup</label><input id="ot_tc" value="${esc(rs.TELEGRAM_CHAT || '')}" placeholder="-1001234567890"></div><button class="btn" onclick="otTele()">Simpan Telegram</button>${rs.TELEGRAM_TOKEN ? '<button class="btn w" onclick="otHapusTele()">Hapus</button>' : ''}</div>
  <p class="row" style="margin-top:12px"><button class="btn o" onclick="otUji()">Kirim pesan uji</button><button class="btn" onclick="otJadwal(1)">${on ? 'Pasang ulang jadwal' : 'Pasang jadwal otomatis'}</button>${on || Object.values(ot).some(Boolean) ? '<button class="btn w" onclick="otJadwal(0)">Matikan jadwal</button>' : ''}</p>
  <p class="hint">Saat pertama kali, Google meminta izin kirim email. WhatsApp tidak didukung karena butuh layanan berbayar; Telegram gratis.</p></div>
  <div class="card"><b>Baca foto nota (Claude)</b> ${chip(rs.ANTHROPIC_API_KEY, 'aktif', 'belum aktif')}
  <p class="hint">Foto nota dikirim ke layanan Anthropic hanya saat tombol “Baca isi nota dari foto” ditekan (maks. 40 kali per pengguna per hari). Penggunaan dikenakan biaya pada akun API Anda. Hasil hanya mengisi formulir; tidak pernah tersimpan otomatis.</p>
  <div class="row"><div><label>Kunci API</label><input id="ot_ak" type="password" autocomplete="off" placeholder="${rs.ANTHROPIC_API_KEY ? '•••••• (kosongkan untuk tidak mengubah)' : 'sk-ant-…'}"></div><div><label>Model</label><input id="ot_am" value="${esc(rs.ANTHROPIC_MODEL)}"></div><button class="btn" onclick="otAi()">Simpan</button>${rs.ANTHROPIC_API_KEY ? '<button class="btn w" onclick="otHapusAi()">Hapus kunci</button>' : ''}</div></div>`;
}
const reOt = () => go('set', 'otomasi');
window.otEmail = () => act(async () => { await call('setSet', { EmailNotif: Q('#ot_em').value }); snack('Email tersimpan'); reOt(); });
window.otTele = () => act(async () => { const t = Q('#ot_tt').value.trim(), c = Q('#ot_tc').value.trim(); if (t) await call('setRahasia', { key: 'TELEGRAM_TOKEN', value: t }); if (c) await call('setRahasia', { key: 'TELEGRAM_CHAT', value: c }); snack('Telegram tersimpan'); reOt(); });
window.otHapusTele = () => confirm('Hapus pengaturan Telegram?') && act(async () => { await call('setRahasia', { key: 'TELEGRAM_TOKEN', value: '' }); await call('setRahasia', { key: 'TELEGRAM_CHAT', value: '' }); reOt(); });
window.otAi = () => act(async () => { const k = Q('#ot_ak').value.trim(), m = Q('#ot_am').value.trim(); if (k) await call('setRahasia', { key: 'ANTHROPIC_API_KEY', value: k }); await call('setRahasia', { key: 'ANTHROPIC_MODEL', value: m }); snack('Tersimpan'); reOt(); });
window.otHapusAi = () => confirm('Hapus kunci API?') && act(async () => { await call('setRahasia', { key: 'ANTHROPIC_API_KEY', value: '' }); reOt(); });
window.otUji = () => act(async () => { const r = await call('ujiNotif'); snack(r.email || r.telegram ? 'Terkirim' + (r.email ? ' ke ' + r.email + ' email' : '') + (r.telegram ? ' + Telegram' : '') : 'Tidak terkirim: ' + (r.err.join('; ') || 'belum ada penerima')); });
window.otJadwal = on => act(async () => { await call(on ? 'pasangOtomatis' : 'hapusOtomatis'); snack(on ? 'Jadwal otomatis dipasang' : 'Jadwal dimatikan'); reOt(); });

function arsip() {
  const t = new Date(Date.now() - 90 * 864e5 + 7 * 36e5), d0 = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 1)).toISOString().slice(0, 10);
  Q('#main').innerHTML = stBar('arsip') + `<div class="card"><b>Tutup buku (arsipkan data lama)</b>
  <p class="hint">Memindahkan belanja, barang keluar, opname, uang masuk, dan jadwal sebelum tanggal batas ke sheet <i>Arsip_*</i> agar aplikasi tetap cepat. Stok, sisa batch kedaluwarsa, dan saldo kas <b>tidak berubah</b>: sistem memverifikasinya lebih dulu dan membatalkan sendiri bila ada selisih. Salinan cadangan Google Sheet dibuat otomatis. Laporan periode yang diarsipkan tidak lagi tampil di aplikasi (datanya tetap ada di sheet arsip).</p>
  <div class="row"><div><label>Arsipkan data sebelum tanggal</label><input type="date" id="ar_c" value="${d0}"></div><button class="btn" onclick="arCek()">Periksa dulu</button></div><div id="ar_out"></div></div>
  <div class="card"><b>Pangkas log aktivitas</b><p class="hint">Log lama dipindah ke sheet Arsip_Log. Otomatis tiap tanggal 1 (120 hari) bila jadwal otomatis dipasang. Catatan: batch import yang lebih tua dari batas tidak bisa dibatalkan lagi.</p>
  <div class="row"><div><label>Simpan log terakhir (hari)</label><input type="number" id="ar_h" value="120" min="30"></div><button class="btn o" onclick="arLog()">Pangkas sekarang</button></div></div>`;
}
window.arCek = () => act(async () => {
  const c = Q('#ar_c').value, r = await call('arsipInfo', { cutoff: c }), a = r.arsip, tot = a.belanja + a.keluar + a.opname + a.kas + a.jadwal;
  Q('#ar_out').innerHTML = `<table class="kv"><tr><td></td><td class="r"><b>Diarsipkan</b></td><td class="r"><b>Tetap di sheet utama</b></td></tr>${[['Belanja', 'belanja'], ['Barang keluar', 'keluar'], ['Opname', 'opname'], ['Uang masuk', 'kas'], ['Jadwal menu', 'jadwal']].map(x => `<tr><td>${x[0]}</td><td class="r">${a[x[1]]}</td><td class="r">${r.sisa[x[1]]}</td></tr>`).join('')}</table>
  <p>Saldo awal kas: ${rp(r.saldoLama)} → <b>${rp(r.saldoBaru)}</b> (penyesuaian agar saldo akhir tetap sama). Baris penyesuaian stok: ${r.penyesuaianStok}.${r.tertahan ? ` <span class="chip warn">${r.tertahan} barang tidak diarsipkan (riwayat dibiarkan utuh)</span>` : ''}</p>
  ${r.ok ? `<div class="warn" style="background:#C8E6C9;color:#1B5E20">Verifikasi lolos: stok dan sisa batch seluruh barang identik sebelum dan sesudah.</div>` : `<div class="warn er">Verifikasi GAGAL untuk: ${esc(r.bad.join(', '))}. Tidak aman diarsipkan; perbaiki stok barang tersebut (opname) lalu periksa lagi.</div>`}
  ${r.ok && tot ? `<div class="row"><div><label>Ketik TUTUP BUKU untuk konfirmasi</label><input id="ar_k" autocomplete="off"></div><button class="btn w" onclick="arGo()">Tutup buku</button></div>` : (r.ok ? '<p class="hint">Tidak ada data yang perlu diarsipkan pada tanggal ini.</p>' : '')}`;
});
window.arGo = () => { const c = Q('#ar_c').value; if (confirm('Arsipkan semua data sebelum ' + c + '? Cadangan dibuat otomatis lebih dulu.')) act(async () => { snack('Memproses… jangan tutup halaman'); const r = await call('tutupBuku', { cutoff: c, konfirmasi: Q('#ar_k').value }); bustCache(); snack('Selesai: ' + (r.n ? r.n.belanja + ' belanja, ' + r.n.keluar + ' keluar, ' + r.n.kas + ' kas diarsipkan' : 'tidak ada data')); arsip(); }); };
window.arLog = () => act(async () => { const r = await call('pangkasLog', { hari: Q('#ar_h').value }); snack(r.n + ' baris log dipindahkan ke Arsip_Log'); });
})();
