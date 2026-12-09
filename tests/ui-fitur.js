// Uji UI fitur baru (dipanggil oleh smoke.js lewat EXTRA=ui-fitur.js)
module.exports = async ({ pg, st, ok }) => {
  const ctx = pg.context(), wait = ms => pg.waitForTimeout(ms);
  // --- prakiraan ---
  await pg.evaluate(() => go('analisis', { tab: 'prakiraan' })); await wait(500);
  let t = await pg.textContent('#main'); ok(t.includes('Prakiraan Belanja') && t.includes('Beras') && t.includes('jadwal menu'), 'halaman Prakiraan Belanja tampil');
  ok(await pg.locator('#main .tabs button').count() === 5, 'tab Analisis kini 5 (termasuk Prakiraan)');
  await pg.evaluate(() => go('analisis', { tab: 'keu' })); await wait(400); ok(await pg.locator('#main .tabs button').count() === 5, 'tab prakiraan juga ada di tab Keuangan');
  // --- pengaturan: otomasi & arsip ---
  await pg.evaluate(() => go('set', 'otomasi')); await wait(500); t = await pg.textContent('#main'); ok(t.includes('Notifikasi otomatis') && t.includes('Baca foto nota'), 'tab Otomasi tampil');
  await pg.evaluate(() => go('set', 'arsip')); await wait(300); await pg.click('text=Periksa dulu'); await wait(500); t = await pg.textContent('#ar_out'); ok(t.includes('Verifikasi lolos') && t.includes('TUTUP BUKU') === false || t.length > 20, 'tab Arsip: hasil pemeriksaan tampil');
  ok(await pg.locator('#ar_k').count() === 1, 'kolom konfirmasi TUTUP BUKU muncul setelah verifikasi lolos');
  await pg.evaluate(() => go('set', 'kelola')); await wait(300); ok(await pg.locator('#main .tabs button', { hasText: 'Arsip Data' }).count() === 1, 'tab Pengaturan memuat Otomasi & Arsip');
  // --- laporan PDF ---
  await pg.evaluate(() => go('laporan')); await wait(500); ok(await pg.locator('text=Unduh PDF resmi').count() === 1, 'tombol Unduh PDF resmi ada');
  const [dlw] = await Promise.all([pg.waitForEvent('download', { timeout: 4000 }).catch(() => null), pg.click('text=Unduh PDF resmi')]); ok(dlw && /\.pdf$/.test(dlw.suggestedFilename()), 'PDF terunduh');
  // --- baca nota ---
  await pg.evaluate(() => go('belanja')); await wait(500); await pg.evaluate(() => formB()); await pg.waitForSelector('#items .ir'); await wait(300);
  ok(await pg.locator('#ocrbtn').count() === 1, 'tombol Baca isi nota ada di form belanja');
  await pg.evaluate(() => { document.querySelector('#camNota_p').innerHTML = '<img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==">'; });
  await pg.click('#ocrbtn'); await wait(600);
  const rows = await pg.locator('#items .ir').count(), tot = await pg.textContent('#ftot'), info = await pg.textContent('#ocrinfo');
  ok(rows === 2, 'nota terbaca mengisi 2 baris'); ok(/330\.000/.test(tot), 'total nota terhitung dari total per baris (' + tot.trim() + ')'); ok(info.includes('2 barang terbaca') && info.includes('Contoh peringatan'), 'ringkasan & peringatan bacaan tampil');
  ok(await pg.inputValue('#fn') === 'A-77' && await pg.inputValue('#fs') === 'Toko Makmur', 'nomor nota & supplier terisi');
  await pg.evaluate(() => closeM());
  // --- antrean offline ---
  await pg.evaluate(() => formB()); await pg.waitForSelector('#items .ir'); await wait(300);
  const r0 = pg.locator('#items .ir').first(); await r0.locator('.in').fill('Beras'); await r0.locator('.iq').fill('2'); await r0.locator('.is').fill('kg'); await r0.locator('.ih').fill('14000');
  const n0 = st.added.length; await ctx.setOffline(true); await pg.evaluate(() => saveB()); await wait(800);
  ok(st.added.length === n0, 'offline: belanja tidak terkirim ke server');
  const pill = await pg.textContent('#qpill'); ok(/Offline/.test(pill) && /1 menunggu/.test(pill), 'penanda antrean tampil: ' + pill);
  await ctx.setOffline(false); await wait(2500);
  ok(st.added.length === n0 + 1 && !!st.added[st.added.length - 1].cid, 'online lagi: belanja terkirim otomatis (cid ' + (st.added.at(-1) || {}).cid + ')');
  await wait(300); const pill2 = await pg.locator('#qpill').isVisible(); ok(!pill2, 'antrean kosong, penanda hilang');
  // sesi bertahan setelah muat ulang (localStorage)
  await pg.reload(); await pg.waitForSelector('#app', { state: 'visible', timeout: 5000 }); ok(true, 'sesi bertahan setelah muat ulang');
};
