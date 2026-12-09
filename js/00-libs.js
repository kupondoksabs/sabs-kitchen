/* Chart.js dimuat defer; halaman baru dirender setelah pustaka siap. Bila CDN gagal, grafik dilewati (bukan layar kosong). */
window.LIBS=new Promise(function(r){document.addEventListener('DOMContentLoaded',function(){
 if(!window.Chart){window.Chart=function(){this.destroy=function(){}};window.__noChart=1}
 else{try{Chart.defaults.animation=false}catch(e){}}
 if(window.applyTheme)try{applyTheme()}catch(e){}r()})});
/* xlsx (±900 KB) hanya dimuat saat fitur Excel dipakai */
window.needXLSX=function(){if(window.XLSX)return Promise.resolve();if(window.__xp)return window.__xp;
 return window.__xp=new Promise(function(ok,no){var t=document.createElement('script');t.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';t.onload=ok;
 t.onerror=function(){window.__xp=null;no(new Error('Pustaka Excel gagal dimuat. Periksa koneksi internet.'))};document.head.appendChild(t)})};
