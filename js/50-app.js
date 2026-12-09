(function(){
'use strict';
const mq=matchMedia('(max-width:800px)'),mob=()=>mq.matches;
const Q=(s,r)=>(r||document).querySelector(s);
const vib=n=>{try{navigator.vibrate&&navigator.vibrate(n||8)}catch(e){}};
const fd=s=>String(s||'').slice(0,10).split('-').reverse().join('/');
const isDark=()=>document.documentElement.style.getPropertyValue('--bg')==='#111512';

/* ---------- ikon & judul ---------- */
Object.assign(IC,{
 camera:'<path d="M14.5 4h-5L8 6H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3.5"/>',
 check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
 more:'<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 upload:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4"/>',
 moon:'<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
 prev:'<path d="m15 18-6-6 6-6"/>',
 repeat:'<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>'
});
TITLES.foto='Dokumentasi Foto';TITLES.cek='Cek & Kendala Dapur';
const SHORT={dash:'Beranda',belanja:'Belanja',stok:'Stok',menu:'Menu',foto:'Foto',cek:'Cek',kas:'Keuangan',analisis:'Analisis',laporan:'Laporan',set:'Setelan'};
const PRIM={admin:['dash','belanja','stok','kas'],kepala:['dash','belanja','stok','menu'],belanja:['belanja','stok','menu','dash'],gudang:['stok','belanja','cek','dash'],pimpinan:['dash','analisis','laporan','kas']};
let PRIMNOW=[],layers=[],ignorePop=0,fromBack=false,closing=false,modalOpen=false;
window.__cur=['dash'];

/* ---------- menu kiri: grup + halaman baru ---------- */
function decorate(){
 const nav=Q('#nav');if(!nav||!nav.children.length)return;
 nav.querySelectorAll('.ngrp,.nav[data-p="foto"],.nav[data-p="cek"]').forEach(e=>e.remove());
 const mk=(p,l,i)=>`<button class="nav" data-p="${p}" onclick="go('${p}')" title="${l}">${ic(i)}<span>${l}</span></button>`;
 const m=nav.querySelector('.nav[data-p="menu"]');
 if(m)m.insertAdjacentHTML('afterend',mk('foto','Dokumentasi','camera')+mk('cek','Cek & Kendala','check'));
 [['dash','Utama'],['belanja','Dapur'],['kas','Keuangan'],['set','Sistem']].forEach(g=>{const b=nav.querySelector('.nav[data-p="'+g[0]+'"]');if(b)b.insertAdjacentHTML('beforebegin','<div class="ngrp lb">'+g[1]+'</div>')});
 const cur=window.__cur[0];nav.querySelectorAll('.nav[data-p]').forEach(b=>b.classList.toggle('on',b.dataset.p===cur));
}

/* ---------- bar bawah (HP) ---------- */
function fabInfo(p){
 if(!USER)return null;
 if(p==='foto')return can('admin','kepala','belanja','gudang')?{ic:'camera',fn:()=>fotoModal()}:null;
 if(p==='cek')return can('admin','kepala','belanja','gudang')?{ic:'check',fn:()=>cekModal()}:null;
 if(can('admin','kepala','belanja'))return {ic:'plus',fn:()=>formB()};
 if(can('gudang'))return {ic:'plus',fn:()=>formK()};
 return null;
}
window.__fab=()=>{const a=fabInfo(window.__cur[0]);if(a)a.fn()};
function build(){
 if(!USER)return;
 if(!Q('#bnav'))document.body.insertAdjacentHTML('beforeend','<nav class="bnav" id="bnav"><div class="pillnav" id="pillnav"></div><button class="fabm" id="fabm" onclick="__fab()" aria-label="Aksi cepat"></button></nav>');
 const btn={};document.querySelectorAll('#nav .nav[data-p]').forEach(b=>{const s=b.querySelector('svg');btn[b.dataset.p]={svg:s?s.outerHTML:'',lb:b.title}});
 PRIMNOW=(PRIM[USER.role]||PRIM.admin).filter(k=>btn[k]);
 Q('#pillnav').innerHTML=PRIMNOW.map(k=>`<button data-p="${k}" aria-label="${esc(btn[k].lb)}" onclick="go('${k}')">${btn[k].svg}<span>${esc(SHORT[k]||btn[k].lb)}</span></button>`).join('')+`<button data-p="more" aria-label="Lainnya" onclick="__more()">${ic('more')}<span>Lainnya</span></button>`;
 syncNav(window.__cur[0]);
}
function syncNav(p){
 document.querySelectorAll('#pillnav button').forEach(b=>b.classList.toggle('active',b.dataset.p===p||(b.dataset.p==='more'&&PRIMNOW.indexOf(p)<0)));
 const f=Q('#fabm');if(!f)return;const a=fabInfo(p);f.style.display=a?'':'none';if(a)f.innerHTML=ic(a.ic,26);
}
window.__theme=()=>{setPref('mode',isDark()?'light':'dark');closeM()};
window.__more=()=>{
 const rest=[...document.querySelectorAll('#nav .nav[data-p]')].filter(b=>PRIMNOW.indexOf(b.dataset.p)<0);
 modal(`<h3 style="margin-top:0">Menu</h3><div class="notice-i">${esc(USER.nama)} · ${esc(ROLES[USER.role]||USER.role)}</div><div class="xbtns">${rest.map(b=>`<button class="tilebtn" onclick="closeM();go('${b.dataset.p}')">${b.querySelector('svg').outerHTML}<span>${esc(b.title)}</span></button>`).join('')}<button class="tilebtn" onclick="closeM();showNotif()">${ic('bell')}<span>Notifikasi</span></button><button class="tilebtn" onclick="__theme()">${ic(isDark()?'sun':'moon')}<span>Ganti tema terang / gelap</span></button><button class="tilebtn bad" onclick="closeM();logout()">${ic('logout')}<span>Keluar</span></button></div>`);
};

/* ---------- router: animasi + riwayat (tombol back = back di aplikasi) ---------- */
const _go=window.go;
window.go=function(p,a){
 const prev=window.__cur;
 if(!fromBack&&!modalOpen&&prev&&prev[0]!==p&&layers.length<40)pushL({t:'p',p:prev[0],a:prev[1]});
 window.__cur=[p,a];
 const r=_go(p,a);
 syncNav(p);
 const m=Q('#main');if(m){m.classList.remove('pgin');void m.offsetWidth;m.classList.add('pgin')}
 const bn=Q('#bnav');if(bn)bn.classList.remove('hide');
 return r;
};
function pushL(l){layers.push(l);try{history.pushState({s:layers.length},'')}catch(e){}}
function popLayer(){
 const l=layers.pop();if(!l)return;
 if(l.t==='l')hideLb();
 else if(l.t==='m'){closing=true;closeM();closing=false}
 else{fromBack=true;window.go(l.p,l.a);fromBack=false}
}
function back(){
 if(!layers.length){if(modalOpen){closeM();return true}return false}
 vib(8);try{history.back()}catch(e){popLayer()}return true;
}
addEventListener('popstate',()=>{if(ignorePop>0){ignorePop--;return}popLayer()});
const _st=window.start;
window.start=function(){const r=_st.apply(this,arguments);decorate();build();return r};

/* ---------- dialog: layer riwayat + tombol cepat ---------- */
const modalEl=Q('#modal');
new MutationObserver(()=>{
 const open=modalEl.style.display==='flex';
 document.body.classList.toggle('modal-open',open);
 if(open&&!modalOpen){modalOpen=true;pushL({t:'m'})}
 else if(!open&&modalOpen){
  modalOpen=false;const top=layers[layers.length-1];
  if(!closing&&top&&top.t==='m'){layers.pop();ignorePop++;try{history.back()}catch(e){ignorePop--}}
 }
}).observe(modalEl,{attributes:true,attributeFilter:['style']});
function quick(){
 const b=Q('#mbody');if(!b)return;
 b.querySelectorAll('input[type=date]').forEach(el=>{
  if(el.dataset.qd||el.disabled||el.readOnly||el.classList.contains('ie')||el.id==='e_e')return;
  el.dataset.qd='1';
  const w=document.createElement('div');w.className='qd';w.innerHTML='<button type="button" class="btn o sm">Hari ini</button>';
  w.firstChild.onclick=()=>{el.value=today();el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))};
  el.insertAdjacentElement('afterend',w);
 });
}
new MutationObserver(quick).observe(Q('#mbody'),{childList:true,subtree:true});

/* ---------- lightbox ---------- */
const lb=Q('#lb'),lbImg=Q('#lb img');
function hideLb(){lb.classList.remove('show');lbImg.classList.remove('z');lbImg.removeAttribute('src')}
const bigSrc=s=>String(s).replace(/([?&]sz=)w\d+/,'$1w1600');
document.addEventListener('click',e=>{
 const im=e.target;
 if(!im||im.tagName!=='IMG'||im.closest('#lb,button,label')||!im.getAttribute('src'))return;
 e.preventDefault();e.stopPropagation();
 lbImg.src=bigSrc(im.currentSrc||im.src);lb.classList.add('show');vib(6);pushL({t:'l'});
},true);
let lastTap=0,ly0=null;
lb.addEventListener('click',e=>{
 if(e.target.classList.contains('x')){back();return}
 if(e.target===lbImg){const n=Date.now();if(n-lastTap<300){const r=lbImg.getBoundingClientRect();lbImg.style.transformOrigin=((e.clientX-r.left)/r.width*100)+'% '+((e.clientY-r.top)/r.height*100)+'%';lbImg.classList.toggle('z')}lastTap=n}
 else back();
});
lb.addEventListener('touchstart',e=>{ly0=e.touches.length===1?e.touches[0].clientY:null},{passive:true});
lb.addEventListener('touchend',e=>{if(ly0===null||lbImg.classList.contains('z'))return;const dy=e.changedTouches[0].clientY-ly0;ly0=null;if(Math.abs(dy)>90)back()},{passive:true});

/* ---------- gestur sentuh ---------- */
const ptr=Q('#ptr'),bk=Q('#bk');ptr.innerHTML=ic('repeat',20);bk.innerHTML=ic('prev',20);
function step(d){
 const bs=[...document.querySelectorAll('#nav .nav[data-p]')],i=bs.findIndex(b=>b.classList.contains('on')),n=i+d;
 if(i<0||n<0||n>=bs.length)return;vib(8);bs[n].click();
}
function refresh(){
 vib(12);ptr.classList.add('spin');
 const c=window.__cur;try{bustCache();window.go(c[0],c[1])}catch(e){}
 setTimeout(()=>{ptr.classList.remove('spin');ptr.style.transition='transform .2s,opacity .2s';ptr.style.transform='translateY(-90px)';ptr.style.opacity='0';setTimeout(()=>ptr.style.transition='',250)},900);
}
function inScrollX(el){
 while(el&&el!==document.body){
  if(el.nodeType===1){const tg=el.tagName;if(tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT')return true;
   const cs=getComputedStyle(el);if((cs.overflowX==='auto'||cs.overflowX==='scroll')&&el.scrollWidth>el.clientWidth+2)return true}
  el=el.parentNode;
 }
 return false;
}
let T=null;
document.addEventListener('touchstart',e=>{
 if(!mob()||e.touches.length!==1||lb.classList.contains('show')){T=null;return}
 const p=e.touches[0],dlg=modalOpen&&e.target.closest?e.target.closest('#mbody'):null;
 if(modalOpen&&!dlg){T=null;return}
 T={x:p.clientX,y:p.clientY,t:Date.now(),m:null,dx:0,dy:0,el:e.target,modal:modalOpen,dlg,edge:p.clientX<26};
},{passive:true});
document.addEventListener('touchmove',e=>{
 if(!T)return;
 const p=e.touches[0],dx=p.clientX-T.x,dy=p.clientY-T.y,ax=Math.abs(dx),ay=Math.abs(dy);T.dx=dx;T.dy=dy;
 if(!T.m){
  if(ax<10&&ay<10)return;
  if(T.modal)T.m=(T.dlg.scrollTop<=0&&dy>0&&ay>ax)?'sheet':'x';
  else if(T.edge&&dx>0&&ax>ay)T.m='back';
  else if(dy>0&&ay>ax*1.2&&window.scrollY<=0&&!inScrollX(T.el))T.m='ptr';
  else if(ax>14&&ax>ay*2.2&&!inScrollX(T.el))T.m='tab';
  else T.m='x';
 }
 if(T.m==='sheet'){if(e.cancelable)e.preventDefault();T.dlg.style.transition='none';T.dlg.style.transform='translateY('+Math.max(0,dy)+'px)'}
 else if(T.m==='back'){if(e.cancelable)e.preventDefault();if(layers.length){bk.style.transition='none';bk.style.transform='translate('+(Math.min(dx,100)-50)+'px,-50%)';bk.style.opacity=Math.min(dx/70,1)}}
 else if(T.m==='ptr'){if(e.cancelable)e.preventDefault();const pull=Math.min(dy*.5,90);ptr.style.transition='none';ptr.style.transform='translateY('+(pull-90)+'px)';ptr.style.opacity=Math.min(pull/60,1);ptr.firstElementChild.style.transform='rotate('+(pull*4)+'deg)'}
},{passive:false});
document.addEventListener('touchend',()=>{
 if(!T)return;
 const m=T.m,dx=T.dx,dy=T.dy,dt=Math.max(Date.now()-T.t,1),dlg=T.dlg;T=null;
 if(m==='sheet'){
  dlg.style.transition='transform .2s ease';
  if(dy>110||(dy>50&&dy/dt>.5)){dlg.style.transform='translateY(100%)';setTimeout(back,160);setTimeout(()=>{dlg.style.transition='';dlg.style.transform=''},420)}
  else{dlg.style.transform='';setTimeout(()=>dlg.style.transition='',220)}
 }else if(m==='back'){bk.style.transition='transform .2s,opacity .2s';bk.style.transform='translate(-60px,-50%)';bk.style.opacity='0';if(dx>70)back()}
 else if(m==='ptr'){
  ptr.firstElementChild.style.transform='';
  if(dy*.5>=64){ptr.style.transition='transform .2s';ptr.style.transform='translateY(0)';refresh()}
  else{ptr.style.transition='transform .2s,opacity .2s';ptr.style.transform='translateY(-90px)';ptr.style.opacity='0'}
 }else if(m==='tab'&&dt<700){if(dx<-80)step(1);else if(dx>80)step(-1)}
},{passive:true});
document.addEventListener('touchcancel',()=>{T=null},{passive:true});
let ly=0;
addEventListener('scroll',()=>{
 const bn=Q('#bnav');if(!mob()||!bn)return;
 const y=scrollY,d=y-ly;if(Math.abs(d)<8)return;
 if(y>80&&d>0)bn.classList.add('hide');else bn.classList.remove('hide');ly=y;
},{passive:true});

/* ---------- kamera ---------- */
const CAMX={};
function img(file,maxW,q){return new Promise((ok,no)=>{const fr=new FileReader();fr.onerror=()=>no(new Error('Gagal membaca foto.'));fr.onload=()=>{const im=new Image();im.onerror=()=>no(new Error('Foto tidak dapat dibuka.'));im.onload=()=>{const sc=Math.min(1,maxW/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);c.getContext('2d').drawImage(im,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',q))};im.src=fr.result};fr.readAsDataURL(file)})}
function camField(id,label,max){
 CAMX[id]={max:max||1,list:[]};
 return `<div class="field camf"><label>${label}</label><div class="camrow"><label class="camb">${ic('camera',18)} Ambil foto<input type="file" accept="image/*" capture="environment" onchange="camPick('${id}',this)"></label><label class="camb sec">${ic('upload',18)} Galeri<input type="file" accept="image/*" onchange="camPick('${id}',this)"></label></div><div class="camprev" id="${id}_p"></div></div>`;
}
window.camPick=async(id,inp)=>{
 const f=inp.files&&inp.files[0];inp.value='';const c=CAMX[id];if(!f||!c)return;
 if(c.list.length>=c.max){if(c.max===1)c.list=[];else return snack('Maksimal '+c.max+' foto.')}
 try{c.list.push(await img(f,id==='camNota'?1800:1280,id==='camNota'?.82:.72));camRender(id)}catch(e){snack(e.message||'Foto gagal diproses.')}
};
function camRender(id){const c=CAMX[id],el=Q('#'+id+'_p');if(!c||!el)return;el.innerHTML=c.list.map((d,i)=>`<div class="camth"><img src="${d}" alt="foto ${i+1}"><button type="button" onclick="camDel('${id}',${i})" aria-label="Hapus foto">✕</button></div>`).join('')}
window.camDel=(id,i)=>{if(CAMX[id]){CAMX[id].list.splice(i,1);camRender(id)}};
async function upList(list,name){const urls=[];for(const d of list){const r=await call('uploadFoto',{name:name,data:d});if(!r||!r.url)throw new Error('Foto gagal diunggah.');urls.push(r.url)}return urls}
function photoGrid(u){
 const L=String(u||'').split(/\s+/).filter(Boolean);if(!L.length)return '';
 return '<div class="phgrid">'+L.map(x=>{const m=x.match(/[-\w]{25,}/);return '<a href="'+esc(x)+'" target="_blank" rel="noopener">'+(m?'<img loading="lazy" src="https://drive.google.com/thumbnail?sz=w400&id='+m[0]+'" alt="foto" onerror="this.replaceWith(document.createTextNode(\'Lihat foto\'))">':'Lihat foto')+'</a>'}).join('')+'</div>';
}

/* ---------- foto nota di Catat Belanja ---------- */
const _fb=window.formB;
window.formB=async function(items,st){
 CAMX.camNota=undefined;await _fb(items,st);
 const t=Q('#ftot');if(t)t.insertAdjacentHTML('beforebegin',camField('camNota','Foto nota / struk (opsional, kamera langsung)',2));
};
const _call=window.call;
window.call=function(a,p){
 if(a==='addBelanja'&&CAMX.camNota&&CAMX.camNota.list.length){
  const L=CAMX.camNota.list.slice();
  return _call(a,p).then(r=>{
   CAMX.camNota.list=[];snack('Mengunggah foto nota…');
   upList(L,'nota').then(urls=>_call('saveDok',{items:[{jenis:'Nota / struk',nota:r.nota,ket:'Belanja '+p.tanggal,fotos:urls}]})).then(()=>snack('Foto nota tersimpan di Dokumentasi.')).catch(()=>snack('Belanja tersimpan, tetapi foto nota gagal diunggah. Tambahkan lewat menu Dokumentasi.'));
   return r;
  });
 }
 return _call(a,p);
};

/* ---------- halaman Dokumentasi ---------- */
const FJ=['Nota / struk','Barang diterima','Kondisi gudang','Kebersihan dapur','Hidangan / menu','Kerusakan / keluhan','Lainnya'];
let FM=today().slice(0,7),FF='',FL=60;
const range=m=>{const y=+m.slice(0,4),mo=+m.slice(5,7);return {from:m+'-01',to:m+'-'+String(new Date(y,mo,0).getDate()).padStart(2,'0')}};
P.foto=async function(){const d=await call('listDok',range(FM));LAST.dok=d;FL=60;renderFoto()};
window.fotoMonth=v=>{if(v){FM=v;go('foto')}};
function renderFoto(){
 const L=(LAST.dok||[]).filter(x=>!FF||x.Jenis===FF),W=can('admin','kepala','belanja','gudang');
 const card=x=>{const m=String(x.URL_Foto||'').match(/[-\w]{25,}/),mine=can('admin','kepala')||(x.Petugas===USER.nama&&x.Tanggal===today());
  return `<div class="dcard"><a href="${esc(x.URL_Foto)}" target="_blank" rel="noopener">${m?'<img loading="lazy" src="https://drive.google.com/thumbnail?sz=w400&id='+m[0]+'" alt="" onerror="this.replaceWith(document.createTextNode(\'Lihat foto\'))">':'Lihat foto'}</a><div class="dmeta"><b>${esc(x.Jenis)}</b><div class="hint">${fd(x.Tanggal)} ${esc(x.Jam)} · ${esc(x.Petugas)}</div>${x.Nota?'<div class="hint">Nota: '+esc(x.Nota)+'</div>':''}${x.Barang?'<div class="hint">Barang: '+esc(x.Barang)+'</div>':''}${x.Keterangan?'<div class="hint">'+esc(x.Keterangan)+'</div>':''}${mine?`<button class="btn w sm" style="margin-top:8px" onclick="fotoDel('${esc(x.ID)}')">Hapus</button>`:''}</div></div>`};
 Q('#main').innerHTML=`<div class="row noprint" style="margin-bottom:12px">${W?`<button class="btn" style="flex:none" onclick="fotoModal()">${ic('camera',18)} Ambil foto</button>`:''}<div><label>Bulan</label><input type="month" value="${FM}" onchange="fotoMonth(this.value)"></div><div><label>Jenis</label><select onchange="FF_(this.value)"><option value="">Semua jenis</option>${FJ.map(j=>`<option ${j===FF?'selected':''}>${j}</option>`).join('')}</select></div></div>
 <div class="dgrid">${L.slice(0,FL).map(card).join('')||'<div class="card emp" style="grid-column:1/-1">Belum ada foto pada periode ini.</div>'}</div>${L.length>FL?`<p style="text-align:center"><button class="btn o" onclick="FL_()">Tampilkan lebih banyak (${L.length-FL})</button></p>`:''}`;
}
window.FF_=v=>{FF=v;renderFoto()};window.FL_=()=>{FL+=60;renderFoto()};
window.fotoModal=()=>{
 ensureNB().catch(()=>{});
 modal(`<h3 style="margin-top:0">Dokumentasi Foto</h3><div class="row"><div><label>Jenis *</label><select id="fj">${FJ.map(j=>`<option>${j}</option>`).join('')}</select></div><div><label>No. nota (opsional)</label><input id="fn_"></div><div><label>Barang (opsional)</label><input id="fb_" list="dl"></div></div>${camField('camDok','Foto (kamera langsung, maks. 6)',6)}<label>Keterangan</label><input id="fk_" placeholder="Contoh: telur retak 3 butir"><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn o" onclick="closeM()">Batal</button><button class="btn" id="fgo" onclick="fotoGo()">Simpan dokumentasi</button></div>`);
};
window.fotoGo=()=>act(async()=>{
 const L=CAMX.camDok?CAMX.camDok.list:[];if(!L.length)return snack('Ambil minimal satu foto.');
 const b=Q('#fgo');b.disabled=true;let urls;
 try{snack('Mengunggah foto…');urls=await upList(L,'dok')}catch(e){b.disabled=false;throw e}
 try{await call('saveDok',{items:[{jenis:Q('#fj').value,nota:Q('#fn_').value,barang:Q('#fb_').value,ket:Q('#fk_').value,fotos:urls}]})}
 catch(e){b.disabled=false;snack('Foto sudah terunggah tetapi pencatatan gagal. Jangan unggah ulang agar tidak dobel.');return}
 closeM();snack(urls.length+' foto tersimpan');go('foto');
});
window.fotoDel=id=>{if(confirm('Hapus dokumentasi ini dari daftar? File di Drive tidak ikut terhapus.'))act(async()=>{await call('delDok',{ids:[id]});snack('Dihapus');go('foto')})};

/* ---------- halaman Cek & Kendala ---------- */
const CEKJ=['Cek pagi','Cek sore','Penerimaan barang','Laporan kendala'];
const CEKI={
 'Cek pagi':['Kebersihan dapur & peralatan','Suhu kulkas / freezer normal','Gas LPG & kompor aman','Air bersih & listrik berfungsi','Bahan segar masih layak','Alat pelindung tersedia (celemek, sarung tangan, penutup kepala)'],
 'Cek sore':['Peralatan dicuci & disimpan rapi','Sisa makanan & sampah sudah dibuang','Kompor & gas dimatikan','Bahan tersimpan tertutup / di kulkas','Lantai & meja dibersihkan','Pintu & jendela dikunci'],
 'Penerimaan barang':['Jumlah sesuai nota','Kualitas / kesegaran baik','Kemasan utuh & bersih','Tanggal kedaluwarsa aman','Suhu barang beku / dingin sesuai'],
 'Laporan kendala':[]};
let CM=today().slice(0,7),CF='';
P.cek=async function(){const [d,al]=await Promise.all([call('listCek',range(CM)),call('cekAlert')]);LAST.cek=d;LAST.cekAl=al;renderCek()};
window.cekMonth=v=>{if(v){CM=v;go('cek')}};window.CF_=v=>{CF=v;renderCek()};
function renderCek(){
 const al=LAST.cekAl||{n:0},all=LAST.cek||[],W=can('admin','kepala','belanja','gudang'),F=can('admin','kepala');
 const L=all.filter(x=>!CF||(CF==='open'?(x.Hasil==='PERHATIAN'&&x.Status!=='SELESAI'):CF==='done'?(x.Hasil==='PERHATIAN'&&x.Status==='SELESAI'):x.Hasil==='BAIK'));
 const SL={BARU:'Baru',DITANGANI:'Ditangani',SELESAI:'Selesai'},SC={BARU:'bad',DITANGANI:'warn',SELESAI:'Selesai'};
 const cc=x=>{const bad=x.Hasil==='PERHATIAN';
  return `<div class="tcard"><div class="thd"><div><b>${esc(x.Jenis)}</b><div class="hint">${fd(x.Tanggal)} ${esc(x.Jam)} · ${esc(x.Petugas)}</div></div><span class="chip ${bad?(SC[x.Status]||'bad'):'Aman'}">${bad?(SL[x.Status]||esc(x.Status)):'Baik'}</span></div>
  ${bad?`<div style="margin-top:8px">${(x.items||[]).filter(i=>!i.ok).map(i=>'• '+esc(i.k)).join('<br>')}</div>${x.Catatan?'<div class="hint">'+esc(x.Catatan)+'</div>':''}`:'<div class="hint" style="margin-top:6px">Semua butir dalam kondisi baik.</div>'}
  ${photoGrid(x.URL_Foto)}${x.TindakLanjut?`<div class="hint" style="margin-top:6px"><b>Tindak lanjut:</b> ${esc(x.TindakLanjut)}${x.Ditangani_Oleh?' · '+esc(x.Ditangani_Oleh):''}</div>`:''}
  ${(bad&&F)||can('admin')?`<div class="row">${bad&&F?`<button class="btn o" onclick="cekFollow('${esc(x.ID)}')">Tindak lanjut</button>`:''}${can('admin')?`<button class="btn w" onclick="cekDel('${esc(x.ID)}')">Hapus</button>`:''}</div>`:''}</div>`};
 Q('#main').innerHTML=`<div class="grid"><div class="stat"><span>Perlu ditangani</span><b style="color:${al.n?'var(--er)':'var(--p)'}">${al.n||0}</b></div><div class="stat"><span>Cek pagi hari ini</span><b>${al.pagi?'Sudah':'Belum'}</b></div><div class="stat"><span>Cek sore hari ini</span><b>${al.sore?'Sudah':'Belum'}</b></div><div class="stat"><span>Catatan bulan ini</span><b>${all.filter(x=>x.Tanggal.slice(0,7)===CM).length}</b></div></div>
 <div class="row noprint" style="margin-bottom:12px">${W?`<button class="btn" style="flex:none" onclick="cekModal()">${ic('check',18)} Isi cek</button><button class="btn o" style="flex:none" onclick="cekModal('Laporan kendala')">Lapor kendala</button>`:''}<div><label>Bulan</label><input type="month" value="${CM}" onchange="cekMonth(this.value)"></div><div><label>Tampilkan</label><select onchange="CF_(this.value)">${[['','Semua'],['open','Perlu ditangani'],['done','Sudah selesai'],['baik','Semua baik']].map(o=>`<option value="${o[0]}" ${o[0]===CF?'selected':''}>${o[1]}</option>`).join('')}</select></div></div>
 <p class="hint">Masalah yang belum selesai dari bulan sebelumnya tetap ditampilkan agar tidak terlewat.</p>${L.map(cc).join('')||'<div class="card emp">Belum ada catatan.</div>'}`;
}
window.cekModal=jenis=>{
 jenis=typeof jenis==='string'?jenis:'Cek pagi';
 modal(`<h3 style="margin-top:0">Cek & Kendala Dapur</h3><label>Jenis</label><select id="cj" onchange="cekRender()">${CEKJ.map(j=>`<option ${j===jenis?'selected':''}>${j}</option>`).join('')}</select><div id="cki"></div><label>Catatan <span class="hint">(wajib bila ada yang Perhatian / kendala)</span></label><textarea id="ckc" rows="2"></textarea>${camField('camCek','Foto (opsional, kamera langsung)',3)}<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn o" onclick="closeM()">Batal</button><button class="btn" id="ckb" onclick="cekGo()">Simpan</button></div>`);
 cekRender();
};
window.cekRender=()=>{
 const j=Q('#cj').value,it=CEKI[j]||[];
 Q('#cki').innerHTML=it.length?'<div style="margin-top:8px">'+it.map((t,i)=>`<div class="lrow"><span>${esc(t)}</span><span class="seg"><label><input type="radio" name="ck${i}" value="1" checked> Baik</label><label class="bad"><input type="radio" name="ck${i}" value="0"> Perhatian</label></span></div>`).join('')+'</div>':'<p class="hint">Jelaskan kendala pada catatan (mis. kulkas mati, kompor bocor, bahan basi, pasokan air terhenti).</p>';
};
window.cekGo=()=>act(async()=>{
 const j=Q('#cj').value,its=(CEKI[j]||[]).map((t,i)=>({k:t,ok:(document.querySelector('input[name="ck'+i+'"]:checked')||{}).value!=='0'})),bad=j==='Laporan kendala'||its.some(x=>!x.ok),cat=Q('#ckc').value.trim();
 if(bad&&!cat)return snack('Isi catatan untuk item bermasalah / kendala.');
 const b=Q('#ckb');b.disabled=true;
 try{
  const L=CAMX.camCek?CAMX.camCek.list:[];let urls=[];if(L.length){snack('Mengunggah foto…');urls=await upList(L,'cek')}
  const r=await call('saveCek',{jenis:j,items:its,catatan:cat,fotos:urls});
  closeM();snack(r.hasil==='PERHATIAN'?'Tersimpan. Ada hal yang perlu ditangani.':'Cek tersimpan. Semua baik.');go('cek');
 }finally{b.disabled=false}
});
window.cekFollow=id=>{
 const x=(LAST.cek||[]).find(a=>a.ID===id);if(!x)return;
 modal(`<h3 style="margin-top:0">Tindak lanjut</h3><div class="notice-i">${esc(x.Jenis)} · ${fd(x.Tanggal)}</div><label>Status</label><select id="tf_s">${[['BARU','Baru'],['DITANGANI','Ditangani'],['SELESAI','Selesai']].map(o=>`<option value="${o[0]}" ${o[0]===x.Status?'selected':''}>${o[1]}</option>`).join('')}</select><label>Tindak lanjut</label><textarea id="tf_t" rows="3" placeholder="Contoh: teknisi dipanggil, gas diganti">${esc(x.TindakLanjut||'')}</textarea><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn o" onclick="closeM()">Batal</button><button class="btn" onclick="act(async()=>{await call('tindakCek',{id:'${esc(id)}',status:Q('#tf_s').value,tindak:Q('#tf_t').value});closeM();snack('Tindak lanjut disimpan');go('cek')})">Simpan</button></div>`);
};
window.Q=Q;
window.cekDel=id=>{if(confirm('Hapus catatan ini?'))act(async()=>{await call('delCek',{ids:[id]});snack('Dihapus');go('cek')})};

/* ---------- Beranda: pengingat cek ---------- */
const _pd=P.dash;
P.dash=async function(b){
 const pa=call('cekAlert').catch(()=>null);
 await _pd(b);
 try{
  if(window.__cur[0]!=='dash')return;
  const a=await pa,root=Q('#main');if(!root||!a)return;
  const old=root.querySelector('.cekban');if(old)old.remove();
  const h=new Date().getHours();let s='';
  if(a.n)s+=`<div class="warn er cekban"><b>Perlu ditangani:</b> ${a.n} cek / kendala dapur belum selesai${a.baru?' ('+a.baru+' baru)':''}. ${a.top.map(t=>esc(t.jenis)+(t.catatan?' – '+esc(t.catatan):'')).join('; ')}. <a href="#" onclick="go('cek');return false">Tinjau</a></div>`;
  if(can('admin','kepala','gudang')&&!a.pagi&&h>=5&&h<17)s+=`<div class="warn cekban">Cek pagi dapur hari ini belum diisi. <a href="#" onclick="cekModal();return false">Isi sekarang</a></div>`;
  else if(can('admin','kepala','gudang')&&!a.sore&&h>=16)s+=`<div class="warn cekban">Cek sore dapur hari ini belum diisi. <a href="#" onclick="cekModal('Cek sore');return false">Isi sekarang</a></div>`;
  if(s)root.insertAdjacentHTML('afterbegin',s);
 }catch(e){}
};

/* ---------- mulai ---------- */
if(USER&&Q('#nav')&&Q('#nav').children.length){decorate();build()}
})();
