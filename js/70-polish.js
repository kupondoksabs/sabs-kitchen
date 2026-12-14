/* 70-polish.js: anti-balapan data, anti simpan ganda, posisi gulir, animasi, pintasan */
(function () {
'use strict';
const M = document.getElementById('main');
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
['prakiraan', 'log', 'statusRahasia', 'statusOtomatis'].forEach(a => RD.add(a)); // baca saja: jangan buang cache
const PAGE = new Set('dash listBelanja stok listKeluar listOpname resep jadwal listKas analisisKeu analisisStok analisisMinggu analisisHarga prakiraan laporan me users log dupes statusBackup listDok listCek listAlias listImport'.split(' '));
let seq = 0, prev = '', watch, lastBtn;

/* gulir tetap di tempat saat halaman yang sama dimuat ulang */
const go0 = window.go;
window.go = function (p, a) {
  const key = p + '|' + ((a && a.tab) || (typeof a === 'string' && p === 'stok' ? a : '')), y = scrollY, same = key === prev;
  prev = key; seq++; if (watch) watch.disconnect();
  document.body.classList.toggle('quiet', same);
  const r = go0(p, a);
  if (same && y) { watch = new MutationObserver(() => { if (!M.querySelector('.skg')) { watch.disconnect(); scrollTo(0, y); } }); watch.observe(M, { childList: true }); }
  return r;
};

document.addEventListener('click', e => { lastBtn = e.target.closest('.btn'); }, true);
const busy = new Map(), call0 = window.call;
const never = () => new Promise(() => {});
window.call = function (a, p) {
  if (PAGE.has(a)) { // jawaban halaman lama tidak boleh menimpa halaman baru
    const s = seq;
    return call0(a, p).then(v => s === seq ? v : never(), e => s === seq ? Promise.reject(e) : never());
  }
  if (RD.has(a)) return call0(a, p);
  const k = a + JSON.stringify(p || {});
  if (busy.has(k)) return busy.get(k); // klik ganda = satu penyimpanan
  const b = lastBtn; if (b) b.classList.add('busy');
  const r = call0(a, p).then(v => { if (/^(addBelanja|saveCek|keluar|addKas|opname)$/.test(a) && !(v && v.queued)) party(); return v; })
    .finally(() => { busy.delete(k); if (b) b.classList.remove('busy'); });
  busy.set(k, r); return r;
};

/* hujan bahan dapur saat berhasil menyimpan */
function party() {
  if (calm()) return;
  const E = ['🥕', '🍅', '🍳', '🌶️', '🥦', '🍚', '✨'];
  for (let i = 0; i < 22; i++) {
    const s = document.createElement('span'); s.className = 'fx'; s.textContent = E[i % E.length];
    s.style.left = '50%'; s.style.top = '70%'; document.body.appendChild(s);
    const x = (Math.random() - .5) * innerWidth * .9, y = -innerHeight * (.2 + Math.random() * .4);
    s.animate([{ transform: 'translate(0,0) scale(.4)' }, { transform: `translate(${x * .7}px,${y}px) rotate(${x}deg) scale(1.2)`, offset: .45 }, { transform: `translate(${x}px,40vh) rotate(${x * 2}deg)`, opacity: 0 }],
      { duration: 1100 + Math.random() * 600, easing: 'cubic-bezier(.2,.6,.4,1)' }).onfinish = () => s.remove();
  }
}

/* angka statistik menghitung naik + sel edit bisa diakses keyboard */
function countUp(b) {
  b.dataset.n = 1;
  const m = b.textContent.match(/^(Rp\s)?(-?)([\d.]+)$/); if (!m || calm()) return;
  const end = +m[3].replace(/\./g, ''), t0 = performance.now(); if (!end) return;
  const f = t => { const k = Math.min(1, Math.max(0, (t - t0) / 700)); b.textContent = (m[1] || '') + m[2] + Math.round(end * (1 - Math.pow(1 - k, 3))).toLocaleString('id-ID'); if (k < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
new MutationObserver(() => {
  M.querySelectorAll('.stat b:not([data-n])').forEach(countUp);
  M.querySelectorAll('.ed').forEach(e => e.tabIndex = 0);
}).observe(M, { childList: true });

document.addEventListener('pointerdown', e => {
  const b = e.target.closest('.btn,.tabs button,.tilebtn,.fabm');
  if (b && !calm()) b.animate([{ boxShadow: '0 0 0 0 var(--p)' }, { boxShadow: '0 0 0 10px transparent' }], 450);
});

/* pintasan desktop: Esc tutup dialog, / cari, N catat belanja */
document.addEventListener('keydown', e => {
  const open = document.getElementById('modal').style.display === 'flex';
  if (e.key === 'Escape' && open && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return closeM();
  if (e.key === 'Enter' && e.target.classList.contains('ed')) { e.preventDefault(); return e.target.click(); }
  if (!USER || open || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  const s = M.querySelector('.ts');
  if (e.key === '/' && s) { e.preventDefault(); s.focus(); }
  if (e.key === 'n' && can('admin', 'kepala', 'belanja')) { e.preventDefault(); formB(); }
});

/* warna bilah status HP mengikuti tema */
const meta = document.querySelector('meta[name="theme-color"]');
const tint = () => { const c = document.documentElement.style.getPropertyValue('--bg'); if (c) meta.content = c; };
new MutationObserver(tint).observe(document.documentElement, { attributes: true, attributeFilter: ['style'] }); tint();
})();
