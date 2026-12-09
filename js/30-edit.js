(function(){
const nrp=v=>+String(v||'').replace(/\D/g,'')||0,frp=n=>n?Math.round(n).toLocaleString('id-ID'):'';
const KT=['Protein','Sayur & Buah','Bahan Pokok','Bumbu & Dapur','Minuman & Snack','Perlengkapan','Operasional','Lain-lain'];
const SEL={jenis:['Menu','Di Luar Menu','Belum dikategorikan'],status:['Selesai','Diterima','Direncanakan'],kategori:KT},NUM={qty:1,harga:1,total:1,min:1,stok:1},MONEY={harga:1,total:1};
const jchip=v=>`<span class="chip ${v==='Belum dikategorikan'?'bad':'Aman'}">${esc(v)}</span>`;
const KEY={tanggal:'Tanggal',nota:'Nota',nama:'Barang',kategori:'Kat',qty:'Qty',satuan:'Satuan',harga:'Harga',total:'Total',jenis:'Jenis',status:'Status',supplier:'Supplier'};
const DISP={tanggal:v=>v,nota:v=>esc(v||'-'),nama:v=>esc(v),kategori:v=>esc(v),qty:v=>v===''?'-':v,satuan:v=>esc(v||'-'),harga:v=>v===''?'-':rp(v),total:v=>v===''?'-':rp(v),jenis:jchip,status:v=>`<span class="chip ${v}">${v}</span>`,supplier:v=>esc(v||'-')};

/* ---- mesin edit sel ---- */
document.addEventListener('click',e=>{const s=e.target.closest('.ed');if(s&&!s.querySelector('input,select'))startEd(s)});
function startEd(s){const f=s.dataset.f,v=s.dataset.v,old=s.innerHTML;let el,done=false;
 if(SEL[f]){el=document.createElement('select');const op=(s.dataset.h==='s'&&f==='kategori'?[['','Otomatis']]:[]).concat(SEL[f].map(o=>[o,o]));el.innerHTML=op.map(o=>`<option value="${esc(o[0])}" ${o[0]===v?'selected':''}>${esc(o[1])}</option>`).join('')}
 else{el=document.createElement('input');el.type=(f==='tanggal'||f==='exp')?'date':(NUM[f]&&!MONEY[f]?'number':'text');if(el.type==='number')el.step='any';if(MONEY[f]){el.inputMode='numeric';el.className='rp';el.value=v===''?'':frp(+v)}else el.value=v;if(f==='nama')el.style.minWidth='170px'}
 const val=()=>MONEY[f]?(el.value.trim()===''?'':String(nrp(el.value))):el.value;
 const fin=()=>{if(done)return;done=true;const n=val(),same=n===String(v)||(NUM[f]&&n!==''&&v!==''&&+n===+v);if(same)s.innerHTML=old;else commit(s,n,old)};
 el.onkeydown=ev=>{if(ev.key==='Enter')el.blur();if(ev.key==='Escape'){done=true;s.innerHTML=old}};
 el.onblur=fin;if(SEL[f])el.onchange=fin;
 s.innerHTML='';s.appendChild(el);el.focus();if(el.select&&el.type!=='date')try{el.select()}catch(_){}if(SEL[f]&&el.showPicker)try{el.showPicker()}catch(_){}}
function flash(s,c){s.classList.add(c);setTimeout(()=>s.classList.remove(c),1200)}
async function commit(s,val,old){s.innerHTML='<span class="hint">menyimpan…</span>';
 try{if(s.dataset.h==='b'){const r=await call('inlineBelanja',{id:s.dataset.id,field:s.dataset.f,value:val});applyB(s,r.row)}else await commitS(s,val,old);flash(s,'ok')}
 catch(e){s.innerHTML=old;flash(s,'err');snack(String(e.message||e).replace(/^Error:\s*/,''))}}

/* ---- Belanja ---- */
function applyB(s,row){const x=(LAST.rows||[]).find(z=>z.ID===s.dataset.id);if(x)Object.assign(x,row);const tr=s.closest('tr');
 tr.querySelectorAll('.ed[data-h="b"]').forEach(e=>{const v=row[KEY[e.dataset.f]];e.dataset.v=v==null?'':v;e.innerHTML=DISP[e.dataset.f](v==null?'':v)});
 const n=tr.querySelector('.ed[data-f="nama"]'),c=n&&n.parentElement.querySelector('.chip.bad');if(c&&!row.Catatan_Migrasi)c.remove();
 const b=document.getElementById('bsum');if(b)b.textContent=rp(LAST.rows.reduce((a,r)=>a+(+r.Total||0),0))}
P.belanja=async function(flag){const F=window.BF||{},rs=await call('listBelanja',{flag:!!flag,from:flag?'':(F.from||''),to:flag?'':(F.to||'')});LAST.flag=!!flag;LAST.rows=rs;
 const A=can('admin'),E=can('admin','kepala','belanja'),B=[];
 if(E)B.push(['Ubah jenis',"bkB('t_b','jenis')"],['Ubah kategori',"bkB('t_b','kategori')"]);if(can('admin','gudang','kepala'))B.unshift(['Ubah status',"bkB('t_b','status')"]);if(A)B.push(['Hapus',"bkB('t_b','hapus')",'w']);
 const sum=rs.reduce((a,r)=>a+(+r.Total||0),0),nn=new Set(rs.map(r=>r.Nota)).size,
 SO=(E||A||can('gudang','kepala'))?0:-1,ce=(r,f,v,h)=>E?`<span class="ed" data-h="b" data-id="${esc(r.ID)}" data-f="${f}" data-v="${esc(v)}" title="Klik untuk mengubah">${h}</span>`:h;
 $('#main').innerHTML=`<div class="card noprint"><div class="row"><div><label>Dari tanggal</label><input type="date" id="bf1" value="${F.from||''}"></div><div><label>Sampai tanggal</label><input type="date" id="bf2" value="${F.to||''}"></div><button class="btn" onclick="bfSet($('#bf1').value,$('#bf2').value)">Terapkan</button><button class="btn o" onclick="bfQ('hari')">Hari ini</button><button class="btn o" onclick="bfQ('minggu')">Minggu ini</button><button class="btn o" onclick="bfQ('bulan')">Bulan ini</button><button class="btn o" onclick="bfQ('')">Semua</button></div>
 <div class="row" style="margin-top:8px"><button class="btn ${flag?'':'o'}" onclick="go('belanja',${!flag})">${flag?'Menampilkan: perlu diperiksa (klik untuk semua)':'Perlu diperiksa'}</button><button class="btn o" onclick="bExp()">Unduh CSV</button></div></div>
 <div class="grid"><div class="stat"><span>Total daftar ini</span><b id="bsum">${rp(sum)}</b></div><div class="stat"><span>Jumlah baris</span><b>${rs.length}</b></div><div class="stat"><span>Jumlah nota</span><b>${nn}</b></div></div>
 <div class="card">${tbl('t_b',['Tanggal','No. Nota','Barang','Kategori','Jumlah>','Satuan','Harga>','Total>','Jenis','Status','Supplier','Aksi'],rs.map(r=>[ce(r,'tanggal',r.Tanggal,r.Tanggal),ce(r,'nota',r.Nota||'',esc(r.Nota||'-')),ce(r,'nama',r.Barang,esc(r.Barang))+(r.Catatan_Migrasi?` <span class="chip bad" title="${esc(r.Catatan_Migrasi)}">periksa</span>`:''),ce(r,'kategori',r.Kat,esc(r.Kat)),ce(r,'qty',r.Qty,DISP.qty(r.Qty)),ce(r,'satuan',r.Satuan,DISP.satuan(r.Satuan)),ce(r,'harga',r.Harga,DISP.harga(r.Harga)),ce(r,'total',r.Total,DISP.total(r.Total)),ce(r,'jenis',r.Jenis,jchip(r.Jenis)),ce(r,'status',r.Status,DISP.status(r.Status)),ce(r,'supplier',r.Supplier,DISP.supplier(r.Supplier)),
 (E?`<button class="btn sm o" onclick="formE('${r.ID}')">Edit</button> `:'')+(r.Status==='Direncanakan'&&can('admin','gudang','kepala')?`<button class="btn sm" onclick="setSt('${r.ID}','Diterima')">Terima</button> `:'')+(A?`<button class="btn sm w" onclick="delB('${r.ID}')">Hapus</button>`:'')]),
 {sel:E||A||can('gudang','kepala'),ids:rs.map(r=>r.ID),bulk:B,f:sel('t_b',10+SO,['Selesai','Diterima','Direncanakan'],'Semua status')+sel('t_b',9+SO,['Menu','Di Luar Menu','Belum dikategorikan'],'Semua jenis')+sel('t_b',4+SO,KT,'Semua kategori')})}<p class="hint">${E?'<b>Klik sel mana pun</b> (tanggal, nota, barang, kategori, jumlah, satuan, harga, total, jenis, status, supplier) untuk mengubahnya langsung; tekan Enter atau klik di luar untuk menyimpan, Esc untuk batal. Mengubah jumlah/harga menghitung total otomatis; mengubah total menghitung harga satuan. ':''}Centang baris lalu Shift + klik untuk memilih rentang.</p></div>`+(E?`<button class="btn fab" onclick="formB()">＋ Catat Belanja</button>`:'')};

/* ---- Stok ---- */
async function commitS(s,val,old){const key=s.dataset.k,f=s.dataset.f,x=(LAST.s||[]).find(z=>z.key===key);if(!x)throw new Error('Data tidak ditemukan, muat ulang halaman.');
 if(f==='stok'){if(val==='')throw new Error('Isi jumlah stok fisik.');const al=prompt('Alasan penyesuaian stok '+x.nama+' ('+x.stok+' → '+val+') — wajib diisi:');if(!al||!al.trim())throw new Error('Dibatalkan: alasan wajib diisi.');
  await call('opname',{key,fisik:val,alasan:al});snack('Stok disesuaikan (tercatat di Riwayat Opname)');go('stok');return}
 if(f==='nama'&&!val.trim())throw new Error('Nama barang wajib diisi.');
 const fm={nama:x.nama,kategori:x.kategori||'',lokasi:x.lokasi||'',supplier:x.supplier||'',min:x.min,maks:x.maks};fm[f]=val;
 await call('editBarang',{key,f:fm});
 if(f==='nama'||(f==='kategori'&&val==='')){go('stok');return}
 x[f]=f==='min'?+val:val;if(f==='kategori')x.kat=val;
 s.dataset.v=val;s.innerHTML=f==='lokasi'?esc(val||'-'):esc(val);
 if(f==='min'){const c=s.closest('tr').querySelector('.chip');if(c&&['Aman','Menipis','Habis'].includes(x.status)){x.status=x.stok<=0?'Habis':x.stok<=x.min?'Menipis':'Aman';c.className='chip '+cls(x.status);c.textContent=x.status}}}
function mkStok(){if(!can('admin','gudang'))return;const t=document.getElementById('t_s');if(!t)return;
 [...t.tBodies[0].rows].forEach(tr=>{const ck=tr.querySelector('.ck');if(!ck)return;const key=ck.value,x=(LAST.s||[]).find(z=>z.key===key);if(!x)return;
  const w=(i,f,v)=>{const c=tr.cells[i];c.innerHTML=`<span class="ed" data-h="s" data-k="${esc(key)}" data-f="${f}" data-v="${esc(v)}" title="Klik untuk mengubah">${c.innerHTML}</span>`};
  w(2,'nama',x.nama);w(3,'kategori',x.kategori||'');w(4,'lokasi',x.lokasi||'');w(5,'stok',x.stok);w(6,'min',x.min)});
 document.getElementById('main').insertAdjacentHTML('beforeend','<p class="hint"><b>Klik sel</b> Barang, Kategori, Lokasi, Stok, atau Min untuk mengubah langsung. Mengubah <b>Stok</b> tercatat sebagai stok opname dan meminta alasan. Harga dan nilai berasal dari data belanja; kedaluwarsa, supplier, dan stok maksimum diubah lewat tombol Edit.</p>')}
const _st=P.stok;P.stok=async function(tab){await _st(tab);if(!tab||tab==='daftar')mkStok()};
})();
