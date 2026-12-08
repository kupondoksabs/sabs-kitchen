/* SABS Kitchen - PWA shim.
 * Meniru google.script.run agar Index.html yang sama bisa dihosting di GitHub Pages
 * dan berbicara dengan backend Apps Script lewat Web App (doPost).
 * Bila halaman dibuka dari Apps Script (google.script.run sudah ada), file ini tidak melakukan apa pun. */
(function () {
  'use strict';
  if (window.google && google.script && google.script.run) return;

  var API = String(window.SABS_API_URL || '').trim();
  var TIMEOUT = 150000;

  function Runner(ok, no) { this._ok = ok; this._no = no; }
  Runner.prototype.withSuccessHandler = function (f) { return new Runner(f, this._no); };
  Runner.prototype.withFailureHandler = function (f) { return new Runner(this._ok, f); };
  Runner.prototype.api = function (token, a, p) {
    var ok = this._ok, no = this._no;
    var fail = function (e) {
      var err = e instanceof Error ? e : new Error(String(e));
      if (err.name === 'AbortError') err = new Error('Server terlalu lama merespons. Coba lagi.');
      else if (err instanceof TypeError) err = new Error('Tidak ada koneksi internet atau server tidak dapat dihubungi.');
      if (no) no(err); else console.error(err);
    };
    if (!API) return fail(new Error('Alamat server belum diatur. Isi SABS_API_URL di config.js.'));
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var tm = ctl ? setTimeout(function () { ctl.abort(); }, TIMEOUT) : null;
    // text/plain = "simple request" sehingga tidak ada preflight CORS (Apps Script tidak mendukung OPTIONS)
    fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ token: token || '', a: a, p: p || {} }),
      redirect: 'follow',
      signal: ctl ? ctl.signal : undefined
    }).then(function (r) { return r.text(); }).then(function (t) {
      if (tm) clearTimeout(tm);
      var j;
      try { j = JSON.parse(t); }
      catch (e) { throw new Error('Respons server tidak valid. Pastikan URL Web App benar dan akses diatur "Siapa saja (Anyone)".'); }
      if (!j.ok) throw new Error(j.error || 'Terjadi kesalahan di server.');
      if (ok) ok(j.data);
    }).catch(function (e) { if (tm) clearTimeout(tm); fail(e); });
  };

  window.google = { script: { run: new Runner() } };

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();