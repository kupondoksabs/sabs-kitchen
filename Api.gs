/* ===== SABS Kitchen - API untuk PWA (GitHub Pages) =====
 * Tempel di Code.gs (letakkan di atas blok "Keamanan (v2.4)" atau di mana saja selama berada di luar fungsi lain).
 * doGet() yang lama TETAP dipakai (aplikasi versi Apps Script tetap berjalan). */
function doPost(e) {
  const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  try {
    const b = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!b.a) throw new Error('Permintaan tidak valid.');
    return out({ ok: true, data: api(String(b.token || ''), String(b.a), b.p || {}) });
  } catch (err) {
    return out({ ok: false, error: String((err && err.message) || err) });
  }
}