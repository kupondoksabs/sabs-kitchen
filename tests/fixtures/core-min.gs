/* Salinan minimal inti Code.gs (konstanta, util, stok FEFO) hanya untuk uji. Jika backend/Code.gs ada, itu yang dipakai. */
const TZ='Asia/Jakarta';
const SH={T:'Transaksi_Belanja',K:'Kas_Dapur',O:'Barang_Keluar',U:'Pengguna',L:'Log_Aktivitas',M:'Master_Barang',P:'Pengaturan',A:'Alias_Barang',N:'Stok_Opname',R:'Resep',J:'Jadwal_Menu'};
const HD={
 Transaksi_Belanja:['ID','Tanggal','Nota','Barang','Kategori','Qty','Satuan','Harga','Total','Jenis','Supplier','Status','Petugas','Keterangan','Sumber','Catatan_Migrasi','Kedaluwarsa'],
 Kas_Dapur:['ID','Tanggal','Jumlah','Sumber','Keterangan','Petugas'],
 Barang_Keluar:['ID','Tanggal','Barang','Qty','Satuan','Tujuan','Menu_Terkait','Petugas'],
 Pengguna:['Username','Nama','Role','Salt','Hash','Aktif','PinHash'],
 Log_Aktivitas:['Waktu','Pengguna','Aksi','Detail'],
 Master_Barang:['Key','Barang','Satuan','StokMin','Lokasi','Kategori','StokMaks','Supplier'],
 Pengaturan:['Kunci','Nilai'],
 Alias_Barang:['Alias','Baku'],
 Stok_Opname:['ID','Tanggal','Key','Barang','Satuan','Sistem','Fisik','Selisih','Alasan','Petugas'],
 Resep:['Menu','Barang','Satuan','QtyPerPorsi'],
 Jadwal_Menu:['ID','Tanggal','Waktu','Menu','Porsi']};
const KATS=['Protein','Sayur & Buah','Bahan Pokok','Bumbu & Dapur','Minuman & Snack','Perlengkapan','Operasional','Lain-lain'];
const DEF={SaldoAwal:0,AnggaranMingguan:0,Santri:0,HariExp:7,Instansi:'Sulthon Aulia Boarding School',Alamat:'',Bendahara:'',Pimpinan:'',KepalaDapur:''};
const PERM={};
const ROLE_FOTO=['admin','kepala','belanja','gudang'];
let _C={},_AL=null;
const H={};
function sh_(n){return SpreadsheetApp.getActive().getSheetByName(n);}
function rows_(n){if(_C[n])return _C[n];const s=sh_(n);if(!s)throw new Error('Database belum siap. Jalankan menu SABS Kitchen > Setup.');const v=s.getDataRange().getValues(),h=v.shift();
  return _C[n]=v.map((r,i)=>{const o={_r:i+2};h.forEach((k,j)=>{let x=r[j];if(x instanceof Date)x=Utilities.formatDate(x,TZ,'yyyy-MM-dd');o[k]=x;});return o;});}
function append_(n,objs){if(!objs.length)return;const s=sh_(n),h=HD[n];s.getRange(s.getLastRow()+1,1,objs.length,h.length).setValues(objs.map(o=>h.map(k=>o[k]===undefined?'':o[k])));_C={};}
function norm_(s){return String(s==null?'':s).trim().toLowerCase().replace(/\s+/g,' ');}
function today_(){return Utilities.formatDate(new Date(),TZ,'yyyy-MM-dd');}
function num_(x){const n=Number(x);return isFinite(n)?n:0;}
function f_(n){return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'.');}
function log_(u,a,d){append_(SH.L,[{Waktu:Utilities.formatDate(new Date(),TZ,'yyyy-MM-dd HH:mm:ss'),Pengguna:u.username,Aksi:a,Detail:typeof d==='string'?d:JSON.stringify(d)}]);}
function confRaw_(){const o={};rows_(SH.P).forEach(r=>o[r.Kunci]=r.Nilai);return o;}
function addDays_(s,n){const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function canon_(n){
  if(!_AL){_AL={};rows_(SH.A).forEach(r=>{const a=norm_(r.Alias),b=String(r.Baku==null?'':r.Baku).trim();if(a&&b)_AL[a]=b;});}
  let v=String(n==null?'':n).trim(),k=norm_(v);const seen={};
  while(_AL[k]&&!seen[k]){seen[k]=1;v=_AL[k];k=norm_(v);}
  return v;}
function key_(n,s){return norm_(canon_(n))+'|'+norm_(s);}
const KR=[['Operasional',/ongkir|admin|biaya|jasa|transport|kurir|\btf\b|listrik|upah/],['Minuman & Snack',/yakult|susu|tropical|(^|\s)es(\s|$)|teh|kopi|sirup|cendol|jus|mineral|snack|biskuit|kerupuk|kue|puding|minuman/],
 ['Protein',/daging|ayam|ikan|cumi|teri|bakso|nugget|telur|sosis|udang|tempe|tahu|lele|patin|sapi|fillet|fillet/],['Sayur & Buah',/sayur|vegetable|wortel|kol|kentang|tomat|buah|jeruk|pisang|semangka|melon|timun|bayam|kangkung|jagung|brokoli|labu|apel|salak/],
 ['Bahan Pokok',/beras|tepung|gula|minyak|mie|bihun|sagu|tapioka|pasta|roti/],['Bumbu & Dapur',/bawang|cabai|cabe|garam|kecap|saus|mayo|knor|royco|bumbu|merica|kunyit|jahe|santan|penyedap|terasi|lada|cuka/]];
function kat_(r){if(KATS.indexOf(r.Kategori)>=0)return r.Kategori;const t=norm_(r.Barang),sat=norm_(r.Satuan);if(/^(jasa|tf|kali)$/.test(sat))return 'Operasional';for(let i=0;i<KR.length;i++)if(KR[i][1].test(t))return KR[i][0];return 'Lain-lain';}
function txt_(x){return String(x==null?'':x).trim();}
function tglOk_(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T00:00:00Z');return !isNaN(d.getTime())&&d.toISOString().slice(0,10)===s;}
function uid_(p,n){return p+Utilities.getUuid().slice(0,n||8).toUpperCase();}
function satDef_(nm){const t=norm_(canon_(nm));let s='';rows_(SH.T).forEach(r=>{if(r.Satuan&&norm_(canon_(r.Barang))===t)s=r.Satuan;});return s;}
function delRows_(n,rs){rs=rs.slice().sort((a,b)=>a-b);if(!rs.length)return 0;const s=sh_(n);
  if(s.getMaxRows()<=s.getLastRow())s.insertRowsAfter(s.getMaxRows(),1);
  let c=0,i=rs.length-1;while(i>=0){let j=i;while(j>0&&rs[j-1]===rs[j]-1)j--;s.deleteRows(rs[j],i-j+1);c+=i-j+1;i=j-1;}_C={};return c;}
function memo_(k,fn){return function(){if(_C[k]===undefined)_C[k]=fn.apply(this,arguments);return _C[k];};}
const conf_=memo_('#conf',confRaw_);
function stokRaw_(){
  const m={},td=today_(),d30=addDays_(td,-30),g=(n,s)=>{n=canon_(n);const k=norm_(n)+'|'+norm_(s);return m[k]=m[k]||{key:k,nama:n,satuan:String(s).trim(),masuk:0,keluar:0,adj:0,harga:0,min:0,maks:0,lokasi:'',kategori:'',supplier:'',supAkhir:'',b:[],rpBeli:0,masukN:0,keluarN:0,pakai30:0,lastOut:''};};
  rows_(SH.T).filter(r=>r.Status==='Diterima').sort((a,b)=>a.Tanggal<b.Tanggal?-1:1).forEach(r=>{const x=g(r.Barang,r.Satuan),q=num_(r.Qty),h=num_(r.Harga);x.masuk+=q;x.harga=h;x.rpBeli+=q*h;x.masukN++;if(r.Supplier)x.supAkhir=r.Supplier;x.b.push({exp:r.Kedaluwarsa||'',q:q,t:r.Tanggal});});
  rows_(SH.O).forEach(r=>{const x=g(r.Barang,r.Satuan),q=num_(r.Qty);x.keluar+=q;x.keluarN++;if(r.Tanggal>=d30)x.pakai30+=q;if(r.Tanggal>x.lastOut)x.lastOut=r.Tanggal;});
  rows_(SH.N).forEach(r=>{g(r.Barang,r.Satuan).adj+=num_(r.Selisih);});
  rows_(SH.M).forEach(r=>{const x=m[r.Key];if(x){x.min=num_(r.StokMin);x.maks=num_(r.StokMaks);x.lokasi=r.Lokasi||'';x.kategori=r.Kategori||'';x.supplier=r.Supplier||'';}});
  const lim=addDays_(td,num_(conf_().HariExp)||7);
  return Object.keys(m).map(k=>{const x=m[k];let out=x.keluar+(x.adj<0?-x.adj:0);if(x.adj>0)x.b.push({exp:'',q:x.adj,t:'9999'});
    x.b.sort((a,b)=>(a.exp||'9999')+a.t<(b.exp||'9999')+b.t?-1:1).forEach(b=>{const t=Math.min(b.q,out);b.q-=t;out-=t;});
    x.batches=x.b.filter(b=>b.q>0.0001);delete x.b;const e=x.batches.filter(b=>b.exp)[0];x.exp=e?e.exp:'';
    x.stok=Math.round((x.masuk-x.keluar+x.adj)*1000)/1000;x.nilai=Math.max(0,x.stok)*x.harga;x.rata=x.masuk?x.rpBeli/x.masuk:0;
    x.kat=x.kategori||kat_({Barang:x.nama,Satuan:x.satuan});x.supUtama=x.supplier||x.supAkhir;x.hariHabis=(x.pakai30>0&&x.stok>0)?Math.round(x.stok/(x.pakai30/30)):null;
    x.status=x.stok<=0?'Habis':(x.exp&&x.exp<td)?'Kedaluwarsa':(x.exp&&x.exp<=lim)?'Hampir Kedaluwarsa':x.stok<=x.min?'Menipis':'Aman';return x;}).sort((a,b)=>a.nama<b.nama?-1:1);
}
const stok_=memo_('#stok',stokRaw_);
function backupHarian(){ if(globalThis.__backupFail) throw new Error('simulasi gagal'); globalThis.__backups=(globalThis.__backups||0)+1; }
