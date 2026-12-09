/* ===== SABS Kitchen - 05-notif.gs : Notifikasi otomatis (Email + Telegram) & jadwal pemicu ===== */
DEF.EmailNotif = '';
const TEKS_KUNCI = ['Instansi', 'Alamat', 'Bendahara', 'Pimpinan', 'KepalaDapur', 'EmailNotif'];
const PEMICU = ['notifHarian', 'notifCek', 'arsipLogOtomatis'];

// setSet lama menyimpan semua kunci non-teks sebagai angka; di sini EmailNotif ikut disimpan sebagai teks
reg_('setSet', ['admin'], (p, u) => {
  Object.keys(p).forEach(k => {
    if (DEF[k] === undefined && !/^AG:/.test(k)) return;
    const v = TEKS_KUNCI.indexOf(k) >= 0 ? String(p[k]).slice(0, 500) : num_(p[k]), r = rows_(SH.P).filter(x => x.Kunci === k)[0];
    if (r) sh_(SH.P).getRange(r._r, 2).setValue(v); else append_(SH.P, [{ Kunci: k, Nilai: v }]); _C = {};
  });
  log_(u, 'PENGATURAN', p); return true;
}, { write: true });

function kirimNotif_(judul, baris) {
  const teks = judul + '\n' + baris.map(x => '• ' + x).join('\n'), h = { email: 0, telegram: false, err: [] };
  const em = txt_(conf_().EmailNotif).split(/[,;\s]+/).filter(e => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e));
  if (em.length) { try { MailApp.sendEmail({ to: em.join(','), subject: '[SABS Kitchen] ' + judul, body: teks }); h.email = em.length; } catch (e) { h.err.push('Email: ' + e.message); } }
  const tk = prop_('TELEGRAM_TOKEN'), ch = prop_('TELEGRAM_CHAT');
  if (tk && ch) {
    try {
      const r = UrlFetchApp.fetch('https://api.telegram.org/bot' + tk + '/sendMessage', { method: 'post', contentType: 'application/json', payload: JSON.stringify({ chat_id: ch, text: teks.slice(0, 3900) }), muteHttpExceptions: true });
      if (r.getResponseCode() === 200) h.telegram = true; else h.err.push('Telegram: kode ' + r.getResponseCode());
    } catch (e) { h.err.push('Telegram: ' + String(e.message).split(tk).join('***')); }
  }
  return h;
}
function ringkasHarian_() {
  const L = []; (H.notif({}, {}) || []).forEach(x => L.push(x[1]));
  try { const pk = prakiraan_(7); if (pk.items.length) L.push('Prakiraan belanja 7 hari: ' + pk.items.length + ' barang (≈Rp ' + f_(pk.total) + '): ' + pk.items.slice(0, 8).map(x => x.nama + ' ' + x.beli + ' ' + x.satuan).join(', ') + (pk.items.length > 8 ? ', dst.' : '')); } catch (e) {}
  return L;
}
function notifHarian() { _C = {}; _AL = null; const L = ringkasHarian_(); if (L.length) kirimNotif_('Ringkasan dapur ' + today_(), L); }
function notifCek() {
  _C = {}; _AL = null; let a; try { a = H.cekAlert({}, {}); } catch (e) { return; }
  const L = []; if (!a.pagi) L.push('Cek pagi dapur hari ini belum diisi.'); if (a.baru) L.push(a.baru + ' kendala/cek bermasalah baru belum ditangani.');
  if (L.length) kirimNotif_('Pengingat dapur ' + today_(), L);
}

// Peringatan langsung saat ada kendala dilaporkan
(function () {
  const f = H.saveCek; if (!f) return;
  H.saveCek = function (p, u) {
    const r = f(p, u);
    try { if (r && r.hasil === 'PERHATIAN') kirimNotif_('Kendala dapur dilaporkan', [txt_(p.jenis) + ': ' + (txt_(p.catatan).slice(0, 300) || '(tanpa catatan)'), 'Dilaporkan oleh ' + u.nama]); } catch (e) {}
    return r;
  };
})();

reg_('ujiNotif', ['admin'], () => kirimNotif_('Uji notifikasi', ['Jika pesan ini sampai, notifikasi SABS Kitchen sudah aktif.']));
reg_('statusOtomatis', ['admin'], () => { const t = ScriptApp.getProjectTriggers().map(x => x.getHandlerFunction()), o = {}; PEMICU.forEach(h => o[h] = t.indexOf(h) >= 0); return o; });
reg_('pasangOtomatis', ['admin'], (p, u) => {
  ScriptApp.getProjectTriggers().filter(t => PEMICU.indexOf(t.getHandlerFunction()) >= 0).forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('notifHarian').timeBased().everyDays(1).atHour(6).create();
  ScriptApp.newTrigger('notifCek').timeBased().everyDays(1).atHour(10).create();
  ScriptApp.newTrigger('arsipLogOtomatis').timeBased().onMonthDay(1).atHour(3).create();
  log_(u, 'OTOMASI', 'jadwal dipasang'); return true;
}, { write: true });
reg_('hapusOtomatis', ['admin'], (p, u) => {
  ScriptApp.getProjectTriggers().filter(t => PEMICU.indexOf(t.getHandlerFunction()) >= 0).forEach(t => ScriptApp.deleteTrigger(t));
  log_(u, 'OTOMASI', 'jadwal dimatikan'); return true;
}, { write: true });
