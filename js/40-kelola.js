(function(){
const D='d',N='n',T='t',KATS=['Protein','Sayur & Buah','Bahan Pokok','Bumbu & Dapur','Minuman & Snack','Perlengkapan','Operasional','Lain-lain'];
/* ===== definisi template: [key, judul kolom, tipe, nama-lain] — key harus sama dengan backend (Tambahan3.gs) ===== */
const TPL={
 belanja:{n:'Belanja',desc:'Catatan belanja / pengeluaran.',req:['tanggal','nama'],pos:[],
  cols:[['tanggal','Tanggal',D,[]],['nama','Nama Barang',T,['barang','nama','item']],['satuan','Satuan',T,[]],['qty','Jumlah',N,['qty','kuantitas']],['harga','Harga',N,['hargasatuan','hargaitem']],['total','Total',N,['jumlahharga','subtotal']],['jenis','Jenis',T,['menu']],['kategori','Kategori',T,[]],['supplier','Supplier',T,['toko','pemasok']],['nota','No Nota',T,['nota','nomornota']],['status','Status',T,[]],['exp','Kedaluwarsa',D,['exp','expired']],['ket','Keterangan',T,['catatan']]],
  ex:[['2026-11-24','Beras premium','kg',50,14000,'','Menu','Bahan Pokok','Toko Makmur','NT-001','Diterima','',''],['2026-11-24','Telur ayam','kg',20,'',640000,'Menu','Protein','Toko Makmur','NT-001','Diterima','2026-12-10','Harga satuan dihitung dari total']],
  tips:['Tanggal: yyyy-mm-dd atau dd/mm/yyyy (boleh format tanggal Excel).','Isi Harga ATAU Total; yang kosong dihitung otomatis (perlu Jumlah).','Jenis: Menu / Di Luar Menu. Kosong = "Belum dikategorikan" dan baris ditandai "periksa".','Kategori: '+KATS.join(', ')+'. Kosong = ditebak otomatis dari nama barang.','Status: Selesai (default, hanya pengeluaran) / Diterima (menambah stok) / Direncanakan.','No Nota kosong = seluruh baris import memakai satu nomor nota otomatis.','Kedaluwarsa hanya berguna untuk status Diterima.','Baris yang identik dengan data yang sudah ada dilewati.']},
 kas:{n:'Uang masuk',desc:'Catatan uang masuk / dana kas.',req:['tanggal','jumlah'],pos:['jumlah'],
  cols:[['tanggal','Tanggal',D,[]],['jumlah','Jumlah',N,['nominal','uangmasuk']],['sumber','Sumber Dana',T,['sumber']],['ket','Keterangan',T,['catatan']]],
  ex:[['2026-11-01',5000000,'Yayasan','Dana dapur November']],tips:['Jumlah dalam Rupiah dan harus lebih dari 0.','Baris identik dengan data yang sudah ada dilewati.']},
 keluar:{n:'Barang keluar',desc:'Pemakaian barang dari gudang.',req:['tanggal','nama','qty'],pos:['qty'],
  cols:[['tanggal','Tanggal',D,[]],['nama','Nama Barang',T,['barang','nama']],['satuan','Satuan',T,[]],['qty','Jumlah',N,['qty']],['tujuan','Tujuan',T,[]],['menu','Menu Terkait',T,['menu']]],
  ex:[['2026-11-25','Beras premium','kg',8,'Makan siang','Nasi putih']],tips:['Barang harus sudah ada di gudang.','Satuan boleh kosong bila nama barang hanya punya satu satuan.','Baris yang melebihi stok ditolak (kecuali opsi izinkan dicentang).']},
 stokawal:{n:'Stok awal / atur stok',desc:'Daftarkan barang baru atau atur stok jadi angka tertentu.',req:['nama','satuan'],pos:[],
  cols:[['nama','Nama Barang',T,['barang','nama']],['satuan','Satuan',T,[]],['jumlah','Jumlah Stok',N,['jumlah','stok','qty']],['kategori','Kategori',T,[]],['lokasi','Lokasi',T,[]],['min','Stok Min',N,['min','minimum']],['maks','Stok Maks',N,['maks','maksimum']],['supplier','Supplier',T,[]]],
  ex:[['Beras premium','kg',120,'Bahan Pokok','Gudang A',50,200,'Toko Makmur']],tips:['Barang baru didaftarkan; barang lama stoknya disesuaikan ke Jumlah Stok (tercatat seperti opname).','Kolom selain Nama Barang dan Satuan opsional; yang dikosongkan tidak mengubah data.','Harga dan nilai persediaan terisi dari belanja berstatus Diterima.']},
 resep:{n:'Resep',desc:'Bahan per porsi untuk setiap menu.',req:['menu','nama','qty'],pos:['qty'],
  cols:[['menu','Menu',T,[]],['nama','Bahan',T,['namabarang','barang']],['satuan','Satuan',T,[]],['qty','Jumlah per Porsi',N,['qtyperporsi','jumlah','qty']]],
  ex:[['Ayam Kecap','Ayam','kg',0.1],['Ayam Kecap','Kecap manis','liter',0.01]],tips:['Satu baris per bahan; baris dengan menu sama dikelompokkan.','Menu yang sudah ada di aplikasi DIGANTI seluruh bahannya.','Satuan kosong = diambil dari riwayat belanja.']},
 jadwal:{n:'Jadwal menu',desc:'Jadwal menu dan jumlah porsi.',req:['tanggal','menu','porsi'],pos:['porsi'],
  cols:[['tanggal','Tanggal',D,[]],['waktu','Waktu',T,['sesi']],['menu','Menu',T,[]],['porsi','Porsi',N,['jumlahporsi']]],
  ex:[['2026-11-30','Makan siang','Ayam Kecap',350]],tips:['Waktu: Sarapan / Makan siang / Makan malam (selain itu dianggap Makan siang).','Baris identik (tanggal, waktu, menu) dilewati.']}
};
const nk=s=>String(s==null?'':s).toLowerCase().replace(/[^a-z0-9]/g,'');
const ser=s=>Date.parse(s+'T00:00:00Z')/864e5+25569;
const isoOk=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s));
const dcell=s=>isoOk(s)?{t:'n',v:ser(s),z:'yyyy-mm-dd'}:{t:'s',v:String(s==null?'':s)};
function mkSheet(head,rows,dcols){const ws={};head.forEach((h,c)=>{ws[XLSX.utils.encode_cell({r:0,c})]={t:'s',v:h}});
 rows.forEach((row,r)=>row.forEach((v,c)=>{if(v===''||v==null)return;ws[XLSX.utils.encode_cell({r:r+1,c})]=dcols.includes(c)?dcell(v):(typeof v==='number'?{t:'n',v}:{t:'s',v:String(v)})}));
 ws['!ref']=XLSX.utils.encode_range({s:{r:0,c:0},e:{r:rows.length,c:head.length-1}});ws['!cols']=head.map(h=>({wch:Math.max(13,h.length+4)}));return ws}
function saveWb(wb,name){const o=XLSX.write(wb,{bookType:'xlsx',type:'array'}),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([o],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}
const heads=t=>t.cols.map(c=>c[1]),dcs=t=>t.cols.map((c,i)=>c[2]===D?i:-1).filter(i=>i>=0);

/* ===== unduh template ===== */
window.tplDl=k=>act(async()=>{await needXLSX();const t=TPL[k],wb=XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(wb,mkSheet(heads(t),[],dcs(t)),'Data');
 XLSX.utils.book_append_sheet(wb,mkSheet(heads(t),t.ex,dcs(t)),'Contoh');
 const pet=['PETUNJUK — Template '+t.n,'','1. Isi data di sheet "Data" mulai baris 2. Baris 1 (judul kolom) jangan diubah atau dihapus.','2. Sheet "Contoh" hanya contoh dan TIDAK ikut diimport.'].concat(t.tips.map((x,i)=>(i+3)+'. '+x),['','Kolom wajib: '+t.req.map(r=>t.cols.find(c=>c[0]===r)[1]).join(', ')+'.','Di aplikasi: Pengaturan → Kelola Data → Import → pilih jenis, pilih file, cek pratinjau, lalu Import.']);
 const ps=XLSX.utils.aoa_to_sheet(pet.map(x=>[x]));ps['!cols']=[{wch:120}];XLSX.utils.book_append_sheet(wb,ps,'Petunjuk');
 saveWb(wb,'Template_Import_'+t.n.replace(/[^A-Za-z0-9]+/g,'_')+'.xlsx');snack('Template '+t.n+' diunduh')});

/* ===== baca & validasi file ===== */
const fmt=(y,m,d)=>{const o=new Date(Date.UTC(+y,+m-1,+d));return o.getUTCFullYear()==+y&&o.getUTCMonth()==+m-1&&o.getUTCDate()==+d?o.toISOString().slice(0,10):'x'};
function pd(v){if(v==null||v==='')return '';if(v instanceof Date)return isNaN(v)?'x':v.toISOString().slice(0,10);
 if(typeof v==='number'){if(v<20000||v>80000)return 'x';return new Date(Math.round((v-25569)*864e5)).toISOString().slice(0,10)}
 const s=String(v).trim();let m;if(m=s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/))return fmt(m[1],m[2],m[3]);if(m=s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/))return fmt(m[3],m[2],m[1]);return 'x'}
function pn(v){if(v==null||v==='')return '';if(typeof v==='number')return isFinite(v)?v:'x';let s=String(v).toLowerCase().replace(/rp|\s/g,'');if(!s)return '';
 if(s.includes('.')&&s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');else s=s.replace(',','.');
 const n=Number(s);return isFinite(n)?n:'x'}
async function readFile(f,k){await needXLSX();const t=TPL[k],wb=XLSX.read(await f.arrayBuffer(),{type:'array'}),want={};
 t.cols.forEach(c=>[c[1]].concat(c[3]).forEach(a=>{if(want[nk(a)]===undefined)want[nk(a)]=c[0]}));
 const skip=['petunjuk','contoh'],dn=wb.SheetNames.find(n=>nk(n)==='data'),names=(dn?[dn]:wb.SheetNames).filter(n=>!skip.includes(nk(n)));let pick=null;
 for(const name of names){const ws=wb.Sheets[name];if(!ws||!ws['!ref'])continue;const off=XLSX.utils.decode_range(ws['!ref']).s.r,aoa=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:null});
  for(let i=0;i<Math.min(30,aoa.length);i++){const map={};(aoa[i]||[]).forEach((cell,ci)=>{const key=want[nk(cell)];if(key&&map[key]===undefined)map[key]=ci});
   if(t.req.every(r=>map[r]!==undefined)){pick={aoa,hi:i,map,off,name};break}}
  if(pick)break}
 if(!pick)throw new Error('Judul kolom tidak ditemukan. Baris judul harus memuat: '+t.req.map(r=>t.cols.find(c=>c[0]===r)[1]).join(', ')+'. Gunakan template dari tombol Unduh.');
 const rows=[],errs=[];
 for(let i=pick.hi+1;i<pick.aoa.length;i++){const r=pick.aoa[i];if(!r||r.every(v=>v===null||v===''||(typeof v==='string'&&!v.trim())))continue;
  const o={_n:i+1+pick.off},bad=[];
  t.cols.forEach(c=>{const ci=pick.map[c[0]],raw=ci===undefined?null:r[ci];let v;
   if(c[2]===D){v=pd(raw);if(v==='x'){bad.push(c[1]+' tidak valid');v=''}}
   else if(c[2]===N){v=pn(raw);if(v==='x'){bad.push(c[1]+' bukan angka');v=''}}
   else v=raw==null?'':String(raw).trim();o[c[0]]=v});
  t.req.forEach(q=>{if(o[q]===''&&!bad.some(b=>b.startsWith(t.cols.find(c=>c[0]===q)[1])))bad.push(t.cols.find(c=>c[0]===q)[1]+' kosong')});
  t.pos.forEach(q=>{if(o[q]!==''&&o[q]<=0)bad.push(t.cols.find(c=>c[0]===q)[1]+' harus > 0')});
  if(bad.length)errs.push('Baris '+o._n+': '+bad.join('; '));else rows.push(o)}
 return {rows,errs,sheet:pick.name}}

/* ===== import: pratinjau lalu kirim ===== */
let IMP=null;
window.impHint=()=>{const k=$('#imk').value,t=TPL[k];$('#imh').innerHTML='<b>'+esc(t.n)+'</b> — '+esc(t.desc)+'<ul style="margin:6px 0">'+t.tips.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';$('#imp_out').innerHTML='';IMP=null};
window.impPrev=()=>act(async()=>{const k=$('#imk').value,f=$('#imf2').files[0];if(!f)return snack('Pilih file Excel dulu.');
 const r=await readFile(f,k),t=TPL[k];IMP={k,rows:r.rows,errs:r.errs};
 const cols=t.cols.filter(c=>r.rows.some(x=>x[c[0]]!==''));
 $('#imp_out').innerHTML=`<p>Sheet <b>${esc(r.sheet)}</b>: <b>${r.rows.length}</b> baris siap diimport${r.errs.length?`, <b style="color:var(--er)">${r.errs.length}</b> baris bermasalah (akan dilewati)`:''}.</p>`+
  (r.errs.length?`<ul class="errl">${r.errs.slice(0,12).map(e=>'<li>'+esc(e)+'</li>').join('')}${r.errs.length>12?'<li>… dan '+(r.errs.length-12)+' lainnya</li>':''}</ul>`:'')+
  (r.rows.length?`<div class="prv"><table><thead><tr>${cols.map(c=>'<th>'+esc(c[1])+'</th>').join('')}</tr></thead><tbody>${r.rows.slice(0,8).map(x=>'<tr>'+cols.map(c=>'<td>'+esc(x[c[0]])+'</td>').join('')+'</tr>').join('')}</tbody></table></div><p class="hint">Pratinjau 8 baris pertama.</p>`:'')+
  (k==='keluar'?'<label style="font-size:1em;color:var(--tx)"><input type="checkbox" id="impz"> Izinkan pengeluaran melebihi stok</label>':'')+
  (r.rows.length?`<p><button class="btn" onclick="impGo()">Import ${r.rows.length} baris</button></p>`:'')});
window.impGo=()=>{if(!IMP||!IMP.rows.length)return;if(!confirm('Import '+IMP.rows.length+' baris '+TPL[IMP.k].n+'? Anda bisa membatalkannya dari Riwayat import.'))return;
 act(async()=>{const {k,rows}=IMP,batch='B'+Date.now().toString(36).toUpperCase(),paksa=!!($('#impz')&&$('#impz').checked);let b=0,l=0,errs=[],info='';
  for(let i=0;i<rows.length;i+=200){snack('Mengimport '+Math.min(i+200,rows.length)+' / '+rows.length+'…');
   const r=await call('importData',{tipe:k,batch,rows:rows.slice(i,i+200),paksa});b+=r.baru;l+=r.lewat;errs=errs.concat(r.err);if(r.info)info=r.info}
  IMP=null;NB=[];
  $('#imp_out').innerHTML=`<div class="warn">Selesai: <b>${b}</b> baris berhasil, <b>${l}</b> dilewati (duplikat atau bermasalah).${info?'<br>'+esc(info):''}</div>`+(errs.length?`<ul class="errl">${errs.slice(0,15).map(e=>'<li>'+esc(e)+'</li>').join('')}</ul>`:'');
  $('#imf2').value='';snack('Import selesai');impHist()})};
function histHtml(h){return tbl('t_ih',['Waktu','Jenis','Baru>','Dilewati>','Oleh','Status','Aksi'],h.map(x=>[esc(x.waktu),esc((TPL[x.tipe]||{}).n||x.tipe),x.baru,x.lewat,esc(x.pengguna),x.batal?'<span class="chip bad">dibatalkan</span>':x.undo?'<span class="chip Aman">aktif</span>':'<span class="chip">tetap</span>',x.undo&&!x.batal?`<button class="btn sm w" data-b="${esc(x.batch)}" onclick="impUndo(this.dataset.b)">Batalkan</button>`:'']),{empty:'Belum ada import.'})}
window.impHist=()=>act(async()=>{const h=await call('listImport');const e=$('#imp_hist');if(e)e.innerHTML=histHtml(h)});
window.impUndo=b=>{if(confirm('Batalkan import ini? Semua baris yang dibuat oleh import ini dihapus (perubahan manual sesudahnya ikut hilang).'))act(async()=>{const r=await call('undoImport',{batch:b});snack(r.n+' baris dibatalkan');impHist()})};

/* ===== ekspor ===== */
window.expGo=()=>act(async()=>{await needXLSX();const k=$('#exk').value,t=TPL[k],r=await call('exportData',{tipe:k,from:$('#exf').value,to:$('#ext').value}),wb=XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(wb,mkSheet(heads(t),r.rows,dcs(t)),'Data');saveWb(wb,'SABS_'+k+'_'+today()+'.xlsx');snack(r.rows.length+' baris diekspor')});

/* ===== alias ===== */
window.aliasSave=()=>act(async()=>{const r=await call('saveAlias',{alias:$('#al1').value,baku:$('#al2').value});NB=[];snack('Alias disimpan → '+r.baku);go('set','kelola')});
window.aliasDel=()=>{const a=selIds('t_al');if(a.length&&confirm('Hapus '+a.length+' alias?'))act(async()=>{const r=await call('delAlias',{aliases:a});NB=[];snack(r.n+' alias dihapus');go('set','kelola')})};

/* ===== hapus rentang ===== */
window.delRange=()=>act(async()=>{const o={tipe:$('#drt').value,from:$('#drf').value,to:$('#drx').value,konfirmasi:$('#drk').value};
 if(!confirm('Hapus semua data '+$('#drt').selectedOptions[0].text+' tanggal '+o.from+' s.d. '+o.to+'? Cadangan dibuat otomatis lebih dulu.'))return;
 const r=await call('hapusRentang',o);$('#drk').value='';snack(r.n?r.n+' baris dihapus (cadangan dibuat di folder SABS Backup)':'Tidak ada data pada rentang itu')});

/* ===== halaman Kelola Data (tab baru di Pengaturan) ===== */
const sTabs=a=>{const A=can('admin'),L=[['saya','Akun Saya'],['tampil','Tampilan'],['kelola','Kelola Data']].concat(A?[['org','Instansi & Keuangan'],['user','Pengguna'],['data','Data & Cadangan'],['log','Log']]:[]);
 return `<div class="tabs">${L.map(t=>`<button class="${t[0]===a?'on':''}" onclick="go('set','${t[0]}')">${t[1]}</button>`).join('')}</div>`};
async function kelola(){needXLSX().catch(()=>{});const A=can('admin'),W=can('admin','kepala','gudang'),ks=Object.keys(TPL);
 const [al,ih]=await Promise.all([call('listAlias'),A?call('listImport'):Promise.resolve([])]);if(W)ensureNB().catch(()=>{});
 const ops=ks.map(k=>`<option value="${k}">${esc(TPL[k].n)}</option>`).join('');
 $('#main').innerHTML=sTabs('kelola')+
 `<div class="card"><b>1. Template Excel untuk import</b><p class="hint">Unduh template, isi di Excel, lalu import. Setiap template berisi sheet Data (kosong), Contoh, dan Petunjuk.</p><div class="tplg">${ks.map(k=>`<div class="card"><b>${esc(TPL[k].n)}</b><p class="hint">${esc(TPL[k].desc)}</p><button class="btn sm" onclick="tplDl('${k}')">Unduh template</button></div>`).join('')}</div></div>`+
 (A?`<div class="card"><b>2. Import dari Excel</b><div class="row"><div><label>Jenis data</label><select id="imk" onchange="impHint()">${ops}</select></div><div><label>File template yang sudah diisi (.xlsx)</label><input type="file" id="imf2" accept=".xlsx,.xls"></div><button class="btn" onclick="impPrev()">Baca &amp; pratinjau</button></div><div id="imh" class="hint" style="margin-top:8px"></div><div id="imp_out"></div>
  <p class="hint">Import lama (format Excel migrasi) masih tersedia di tab Data &amp; Cadangan.</p></div>
  <div class="card"><b>Riwayat import</b> <span class="hint">(baris hasil import dapat dibatalkan; resep tidak)</span><div id="imp_hist">${histHtml(ih)}</div></div>`:'')+
 `<div class="card"><b>${A?'3':'2'}. Ekspor data ke Excel</b><p class="hint">File ekspor memakai kolom yang sama dengan template, sehingga bisa diedit lalu diimport kembali.</p><div class="row"><div><label>Jenis data</label><select id="exk">${ops}</select></div><div><label>Dari tanggal (opsional)</label><input type="date" id="exf"></div><div><label>Sampai tanggal (opsional)</label><input type="date" id="ext"></div><button class="btn" onclick="expGo()">Unduh Excel</button></div></div>`+
 (W?`<div class="card"><b>Alias nama barang</b><p class="hint">Samakan penulisan nama (mis. “Ayam potong” → “Ayam”) agar stok dan analisis harga tidak terpecah. Alias berlaku untuk pembacaan data; stok minimum/lokasi yang sudah diatur atas nama lama tidak ikut pindah (untuk menggabung beserta riwayat, pakai Gabungkan nama barang di Data &amp; Cadangan).</p>
  <div class="row"><div><label>Nama lain (alias)</label><input id="al1"></div><div><label>Nama baku</label><input id="al2" list="dl"></div><button class="btn" onclick="aliasSave()">Simpan alias</button></div>
  ${tbl('t_al',['Alias','Nama baku'],al.map(x=>[esc(x.alias),esc(x.baku)]),{sel:1,ids:al.map(x=>x.alias),bulk:[['Hapus','aliasDel()','w']],empty:'Belum ada alias.'})}</div>`:'')+
 (A?`<div class="card dng"><b style="color:var(--er)">Hapus data per rentang tanggal</b><p class="hint">Untuk membersihkan data uji coba atau salah import. Salinan Google Sheet dibuat otomatis di folder “SABS Backup” sebelum menghapus; jika cadangan gagal, tidak ada yang dihapus.</p>
  <div class="row"><div><label>Jenis data</label><select id="drt"><option value="belanja">Belanja</option><option value="kas">Uang masuk</option><option value="keluar">Barang keluar</option><option value="opname">Riwayat opname</option><option value="jadwal">Jadwal menu</option></select></div><div><label>Dari</label><input type="date" id="drf"></div><div><label>Sampai</label><input type="date" id="drx"></div><div><label>Ketik HAPUS untuk konfirmasi</label><input id="drk" autocomplete="off"></div><button class="btn w" onclick="delRange()">Hapus</button></div></div>`:'');
 if(A)impHint()}
const _set=P.set;
P.set=async function(tab){tab=tab||'saya';if(tab==='kelola')return kelola();await _set(tab);const t=document.querySelector('#main .tabs');if(t)t.outerHTML=sTabs(tab)};

/* ===== Stok: barang baru ===== */
window.formNB=()=>modal(`<h3 style="margin-top:0">Barang baru di gudang</h3><p class="hint">Daftarkan barang yang belum pernah dibeli lewat aplikasi (mis. stok awal). Stok awal tercatat di Riwayat Opname. Harga dan nilai persediaan terisi saat barang ini dibeli dengan status Diterima.</p>
 <div class="row"><div style="flex:2"><label>Nama barang</label><input id="nb_n"></div><div><label>Satuan</label><input id="nb_s" placeholder="kg, liter, pcs…"></div><div><label>Kategori</label><select id="nb_k"><option value="">Otomatis</option>${opt(KAT)}</select></div></div>
 <div class="row"><div><label>Stok awal</label><input id="nb_j" type="number" step="any" inputmode="decimal" value="0"></div><div><label>Stok minimum</label><input id="nb_m" type="number" step="any" value="0"></div><div><label>Stok maksimum (0 = bebas)</label><input id="nb_x" type="number" step="any" value="0"></div></div>
 <div class="row"><div><label>Lokasi</label><input id="nb_l"></div><div><label>Supplier utama</label><input id="nb_p"></div><div><label>Tanggal</label><input id="nb_t" type="date" value="${today()}"></div></div>
 <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn o" onclick="closeM()">Batal</button><button class="btn" onclick="nbSave()">Simpan</button></div>`);
window.nbSave=()=>act(async()=>{await call('tambahBarang',{nama:$('#nb_n').value,satuan:$('#nb_s').value,kategori:$('#nb_k').value,jumlah:$('#nb_j').value,min:$('#nb_m').value,maks:$('#nb_x').value,lokasi:$('#nb_l').value,supplier:$('#nb_p').value,tanggal:$('#nb_t').value});NB=[];done('Barang ditambahkan','stok')});
const _st=P.stok;
P.stok=async function(tab){await _st(tab);if((!tab||tab==='daftar')&&can('admin','gudang')){const r=document.querySelector('#main .row.noprint');if(r)r.insertAdjacentHTML('afterbegin','<button class="btn" onclick="formNB()">＋ Barang baru</button>')}};

/* ===== Belanja: kelola nota ===== */
const notaGrp=()=>{const g={};(LAST.rows||[]).forEach(r=>{const n=String(r.Nota||'');if(!n)return;const o=g[n]=g[n]||{n,t:r.Tanggal,s:r.Supplier||'',k:r.Keterangan||'',c:0,tot:0};o.c++;o.tot+=+r.Total||0;if(r.Tanggal>o.t)o.t=r.Tanggal});return g};
window.formNota=()=>{const L=Object.values(notaGrp()).sort((a,b)=>a.t<b.t?1:-1).slice(0,150),E=can('admin','kepala','belanja');
 modal(`<h3 style="margin-top:0">Kelola nota</h3><p class="hint">Dari daftar belanja yang sedang tampil (maks. 150 nota terbaru). Ubah filter tanggal di halaman Belanja untuk nota lain.</p>${tbl('t_nt',['Tanggal','No. Nota','Supplier','Barang>','Total>','Aksi'],L.map(o=>[o.t,esc(o.n),esc(o.s||'-'),o.c,rp(o.tot),
  (E?`<button class="btn sm o" data-n="${esc(o.n)}" onclick="ntDup(this.dataset.n)">Duplikat</button> <button class="btn sm o" data-n="${esc(o.n)}" onclick="ntEdit(this.dataset.n)">Ubah</button>`:'')+(can('admin')?` <button class="btn sm w" data-n="${esc(o.n)}" onclick="ntDel(this.dataset.n)">Hapus</button>`:'')]),{empty:'Tidak ada nota pada daftar ini.'})}<p class="row" style="justify-content:flex-end"><button class="btn" onclick="closeM()">Tutup</button></p>`)};
window.ntEdit=n=>{const o=notaGrp()[n];if(!o)return;modal(`<h3 style="margin-top:0">Ubah nota ${esc(n)}</h3><p class="hint">Berlaku untuk seluruh ${o.c} baris dalam nota ini.</p><div class="row"><div><label>Tanggal</label><input type="date" id="nt_t" value="${o.t}"></div><div><label>Nomor nota</label><input id="nt_n" value="${esc(n)}"></div><div><label>Supplier</label><input id="nt_s" value="${esc(o.s)}"></div></div><label>Keterangan</label><input id="nt_k" value="${esc(o.k)}">
 <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn o" onclick="closeM()">Batal</button><button class="btn" data-n="${esc(n)}" onclick="ntSave(this.dataset.n)">Simpan</button></div>`)};
window.ntSave=n=>act(async()=>{await call('editNota',{nota:n,tanggal:$('#nt_t').value,nomor:$('#nt_n').value,supplier:$('#nt_s').value,ket:$('#nt_k').value});done('Nota diperbarui','belanja',LAST.flag)});
window.ntDup=n=>{const o=notaGrp()[n];if(!o)return;modal(`<h3 style="margin-top:0">Duplikat nota ${esc(n)}</h3><p class="hint">Menyalin ${o.c} baris ke nota baru — berguna untuk belanja rutin. Jumlah dan harga bisa diubah setelahnya.</p><div class="row"><div><label>Tanggal nota baru</label><input type="date" id="nd_t" value="${today()}"></div><div><label>Status</label><select id="nd_s"><option value="Direncanakan">Direncanakan — belum dibeli</option><option value="Selesai">Selesai — pengeluaran saja</option><option value="Diterima">Diterima — pengeluaran + tambah stok</option></select></div></div>
 <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn o" onclick="closeM()">Batal</button><button class="btn" data-n="${esc(n)}" onclick="ntDupGo(this.dataset.n)">Duplikat</button></div>`)};
window.ntDupGo=n=>act(async()=>{const r=await call('dupNota',{nota:n,tanggal:$('#nd_t').value,status:$('#nd_s').value});done('Nota disalin: '+r.nota,'belanja',LAST.flag)});
window.ntDel=n=>{if(confirm('Hapus SELURUH nota '+n+'? Tercatat di log dan tidak dapat dibatalkan.'))act(async()=>{const r=await call('delNota',{nota:n});done(r.n+' baris dihapus','belanja',LAST.flag)})};
const _b=P.belanja;
P.belanja=async function(flag){await _b(flag);const c=document.querySelector('#main .card.noprint');if(c)c.insertAdjacentHTML('beforeend','<div class="row" style="margin-top:8px"><button class="btn o" onclick="formNota()">Kelola nota</button><button class="btn o" onclick="go(\'set\',\'kelola\')">Template / import / ekspor</button></div>')};
})();
