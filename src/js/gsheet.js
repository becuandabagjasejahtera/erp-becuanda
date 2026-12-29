// Dipakai di versi Apps Script: mengganti penyimpanan bawaan dengan Google Sheets (lihat apps-script/Code.gs).
(()=>{
const panggil=(f,...a)=>globalThis.serverWeb?serverWeb(f,...a):new Promise((ok,gagal)=>google.script.run.withSuccessHandler(ok).withFailureHandler(e=>gagal({code:'gsheet',pesan:String(e?.message||e).replace(/^(Exception|Error):\s*/,'')}))[f](...a));
globalThis.panggilMentah=panggil;globalThis.tokenAkun='';globalThis.dataAkun=null;   // dataAkun: data yang boleh dimuat, null = semua
// setiap permintaan membawa sesi username; kalau sesinya habis, minta masuk lagi lalu diulang. punya: potongan data yang sudah ada di sini
const mintaP=async(f,a,punya)=>{if(punya)punya={...punya,_:1};for(;;){const t=tokenAkun;try{return await panggil('panggil',t,f,JSON.stringify(a),...(punya?[punya]:[]))}catch(e){if(!/^SESI/.test(e?.pesan||''))throw e;if(t===tokenAkun)await ERP.gerbang.masuk()}}};
const aman=(f,...a)=>mintaP(f,a);
globalThis.panggilServer=aman;
const M={coa:'Coa',proses:'Proses',sub:'Sub',produk:'Produk',customer:'Customer',vendor:'Vendor',material:'Material',pr:'Pr',po:'Po',so:'So',masuk:'Masuk',keluar:'Keluar',retur:'Retur',kas:'Kas',manual:'Manual',aset:'Aset',gudang:'Gudang',pindah:'Pindah',struktur:'Struktur',produksi:'Produksi',karyawan:'Karyawan',rekap:'Rekap',settle:'Settle',kodepos:'Kodepos',pos:'Pos'},data={},kapan={},dengar={};       // halaman -> akhiran nama fungsi muat/simpan di Code.gs
// TUNDA: perubahan yang sudah tampil di layar tetapi masih dikirim ke Google
const TUNDA={},gabung=l=>{const o={};for(const{isi}of l)for(const[g,x]of Object.entries(isi)){o[g]??={};for(const[id,v]of Object.entries(x))o[g][id]={...o[g][id],...v}}return o};
const potret=k=>{const isi=gabung(TUNDA[k]||[]);return{exists:true,data:()=>isi,metadata:{fromCache:false}}}, kabari=k=>(dengar[k]||[]).forEach(f=>f(potret(k)));
// ---- potongan data ----
// Data yang barisnya banyak dikirim per 1.000 transaksi (lihat potong_ di Code.gs). Yang diunduh hanya potongan yang berubah, sisanya memakai yang sudah ada.
const POTONG=new Set(['kas','manual','masuk','keluar','retur','so','po','pr','rekap','settle','aset','pindah','produksi']), punyaku={}, seri={};   // punyaku[k]: {h:[sidik], m:Map sidik -> isi}
// potongan yang dikirim padat (padat_ di Code.gs) dibuka menjadi daftar transaksi seperti biasa
const bukaPadat=x=>{if(!x?.padat)return x;const S=x.s,T=t=>{const L=Array.from({length:t.n},()=>t.a?[]:{});t.k.forEach((k,j)=>{const c=t.v[j];if(c.t===1)c.v.forEach((i,r)=>{if(i>=0)L[r][k]=S[i]});else if(c.t===2){const B=T(c.v);let p=0;c.n.forEach((n,r)=>{L[r][k]=B.slice(p,p+=n)})}else{const u=new Set(c.u);c.v.forEach((v,r)=>{if(!u.has(r))L[r][k]=v})}});return L};return T(x.t)};
const pasang=async(k,s,lama)=>{let x=JSON.parse(s),p=x.potong,m;if(!p)return x;const kenal=new Map(lama?.m);
  for(;;){p.h.forEach((h,i)=>{if(p.isi[i])kenal.set(h,bukaPadat(p.isi[i]))});if(!p.isi.includes(0))break;p=JSON.parse(await mintaP('muat'+M[k],[],{[k]:[...kenal.keys()]})).potong}   // terlalu besar untuk satu kiriman: minta sisanya
  m=new Map(p.h.map(h=>{if(!kenal.has(h))throw{code:'gsheet',pesan:'Data tidak lengkap. Muat ulang halaman.'};return[h,kenal.get(h)]}));punyaku[k]={h:p.h,m};titip(k);return rakit(k,p.h.map(h=>m.get(h)))};
// Database Produk yang isinya puluhan ribu dikirim ringkas per 1.000 baris (lihat bacaBesar_ di Code.gs); potongan pertama berisi keterangannya
const rakit=(k,l)=>{const m=l[0];return k==='produk'&&m?.besar?{proses:m.proses,produk:l.slice(1).flatMap(x=>x.map(r=>({kode:r[0],nama:r[1],jual:r[2],hpp:r[3],mp:r[4],am:m.akun[r[5]],ak:m.akun[r[6]],...(r[7]>=0?{sub:m.sub[r[7]]}:{}),...r[8]})))}:POTONG.has(k)?{[k]:l.flat()}:m};
const sama=(a,b)=>a&&b&&a.h.length===b.h.length&&a.h.every((h,i)=>h===b.h[i]);
const muatK=async k=>{const l=punyaku[k];return pasang(k,await mintaP('muat'+M[k],[],{[k]:l?.h||[]}),l)};
const terima=async(k,x)=>{seri[k]=(seri[k]||0)+1;if(x.produk&&k!=='produk'){data.produk=x.produk;kapan.produk=Date.now();delete x.produk}data[k]=x;kapan[k]=Date.now();await ERP.halaman[k].muat();if(k==='proses'||k==='sub')await ERP.halaman.produk.muat();ERP.st.versi++;kabari(k);if(!dengar[k]?.length)ERP.render()};
let rantai=Promise.resolve();const kirim=(k,isi)=>rantai=rantai.catch(()=>{}).then(async()=>{const l=punyaku[k],q=POTONG.has(k)||k==='produk';return pasang(k,await mintaP('simpan'+M[k],[JSON.stringify(isi)],q?{[k]:l?.h||[]}:null),l)});   // satu per satu, sesuai urutan

// ---- salinan di browser ini ----
// Data terakhir disimpan di perangkat supaya web langsung terbuka, lalu dicocokkan dengan Google Sheets di belakang.
// Isinya dikunci (AES) dengan kunci yang hanya diberikan server setelah username dan password benar, jadi tidak terbaca tanpa masuk.
let gudangku=null,siapaku='',kunciku=null;const TITIP={};
const buka=()=>gudangku??=new Promise((ok,g)=>{const r=indexedDB.open('erp-simpanan'+(globalThis.PT?'-'+PT.kode:''),1);r.onupgradeneeded=()=>r.result.createObjectStore('d');r.onsuccess=()=>ok(r.result);r.onerror=()=>g(r.error)});
const kerjakan=async(mode,f)=>{const d=await buka();return new Promise((ok,g)=>{const t=d.transaction('d',mode),h=f(t.objectStore('d'));t.oncomplete=()=>ok(h?.result??h);t.onerror=t.onabort=()=>g(t.error)})};
globalThis.hapusSimpanan=()=>kerjakan('readwrite',o=>{o.clear()});
globalThis.bukaSimpanan=a=>{siapaku=a.u;kunciku=a.kunci&&globalThis.crypto?.subtle&&globalThis.indexedDB?crypto.subtle.importKey('raw',Uint8Array.from(a.kunci.match(/../g),x=>parseInt(x,16)),'AES-GCM',false,['encrypt','decrypt']).catch(()=>null):null};
const titip=k=>{if(!kunciku)return;clearTimeout(TITIP[k]);TITIP[k]=setTimeout(async()=>{delete TITIP[k];try{const K=await kunciku,p=punyaku[k],aw=`${siapaku}|${k}|`;if(!K||!p)return;const ada=new Set(await kerjakan('readonly',o=>o.getAllKeys(IDBKeyRange.bound(aw,aw+'\uffff')))),baru=[];
  for(const[h,isi]of p.m)if(!ada.has(aw+h)){const iv=crypto.getRandomValues(new Uint8Array(12));baru.push([aw+h,{iv,c:await crypto.subtle.encrypt({name:'AES-GCM',iv},K,new TextEncoder().encode(JSON.stringify(isi)))}])}
  await kerjakan('readwrite',o=>{for(const[n,v]of baru)o.put(v,n);for(const n of ada)if(!p.m.has(n.slice(aw.length)))o.delete(n);o.put(p.h,`${siapaku}|${k}`)})}catch{}},1500)};
const dariAlat=async k=>{if(!kunciku)return null;try{const K=await kunciku,aw=`${siapaku}|${k}|`;if(!K)return null;let h,n,v;await kerjakan('readonly',o=>{const R=IDBKeyRange.bound(aw,aw+'\uffff');o.get(`${siapaku}|${k}`).onsuccess=e=>h=e.target.result;o.getAllKeys(R).onsuccess=e=>n=e.target.result;o.getAll(R).onsuccess=e=>v=e.target.result});if(!h)return null;
  const m=new Map(await Promise.all(n.map(async(x,i)=>[x.slice(aw.length),JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:v[i].iv},K,v[i].c)))])));return h.every(x=>m.has(x))?{h,m}:null}catch{return null}};
// Data besar yang diminta per halaman (pesanan marketplace, wilayah) juga disalin di browser ini. pakai(isi, lama) dipanggil langsung dengan salinannya, lalu sekali lagi hanya kalau isinya di Google Sheets berubah.
// Isinya jangan diubah oleh pemakainya. Yang disimpan paling banyak 24 rentang tanggal per data.
globalThis.muatIngat=async(nama,args,pakai,{baru,tanpaSalinan,umur,giliran}={})=>{const d=nama.replace(/^muat/,'').toLowerCase(),k=[d,...args].join(' ');let l=punyaku[k];const dulu=!l;if(dulu)l=await dariAlat(k);if(l&&!tanpaSalinan)pakai(l.m.get(l.h[0]),true);
  // umur: salinan yang baru saja diperiksa tidak ditanyakan lagi. giliran: menunggu antrean sebelum bertanya ke server, supaya permintaan serentak sedikit
  const nc='erp-cek-'+(globalThis.PT?.kode||'')+'-'+siapaku,cekL=()=>{try{return JSON.parse(localStorage.getItem(nc))||{}}catch{return{}}};if(l&&!tanpaSalinan&&!baru&&umur&&Date.now()-(cekL()[k]||0)<umur)return;const lepas=await giliran?.();
  const tampak=!!l&&!tanpaSalinan;let gagal=0;if(tampak){cocok++;kabarCocok()}
  try{const x=await pasang(k,await mintaP(nama,baru?[...args,baru===true?1:baru]:args,{[d]:l?.h||[]}),l);for(const o in punyaku)if(o!==k&&o.startsWith(d+' ')&&!TITIP[o])delete punyaku[o];sisakan(d,k);if(umur)try{const c=cekL();c[k]=Date.now();localStorage.setItem(nc,JSON.stringify(Object.fromEntries(Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,60))))}catch{}
    if(tampak&&sama(l,punyaku[k]))return;while(tampak&&document.getElementById('dlg').open)await new Promise(r=>setTimeout(r,400));pakai(x,false)}
  catch(e){if(!tampak)throw e;gagal=1;cocokGagal++}finally{lepas?.();if(tampak){cocok--;kabarCocok();cocokGagal-=gagal}}};
const sisakan=(d,k)=>{const n='erp-ingat-'+(globalThis.PT?.kode||'')+'-'+siapaku+'-'+d;let u=[];try{u=JSON.parse(localStorage.getItem(n))||[]}catch{}u=[k,...u.filter(x=>x!==k)];const buang=u.splice(24);try{localStorage.setItem(n,JSON.stringify(u))}catch{}
  if(buang.length)kerjakan('readwrite',o=>{for(const x of buang){o.delete(`${siapaku}|${x}`);o.delete(IDBKeyRange.bound(`${siapaku}|${x}|`,`${siapaku}|${x}|\uffff`))}}).catch(()=>{})};
// halaman sudah tampil dari salinan; di sini dicocokkan dengan Google Sheets
let cocok=0,cocokGagal=0;const jamKini=()=>new Date().toTimeString().slice(0,5).replace(':','.');
const kabarCocok=()=>{if(cocok)ERP.status('Menampilkan data terakhir, sedang diperbarui…');else if(cocokGagal)ERP.status('Data belum bisa diperbarui. Periksa koneksi internet, lalu muat ulang halaman.',1);else{jamData=jamKini();ERP.status(`Data diambil pukul ${jamData}`)}gambarSegar()};
globalThis.kabarSalinan=()=>{if(cocok||cocokGagal)kabarCocok()};
const cocokkan=async k=>{cocok++;setTimeout(gambarSegar,0);const n=seri[k]||0,l=punyaku[k];try{const x=await pasang(k,await ambil(k),l);kapan[k]=Date.now();while(document.getElementById('dlg').open||TUNDA[k]?.length)await new Promise(r=>setTimeout(r,400));if((seri[k]||0)===n&&!sama(l,punyaku[k]))await terima(k,x)}catch{cocokGagal++;kapan[k]=0}finally{cocok--;kabarCocok()}};
const cepat=(k,isi)=>{const t={isi},l=TUNDA[k]??=[];l.push(t);kabari(k);const lepas=()=>l.splice(l.indexOf(t),1);
  return kirim(k,isi).then(x=>{lepas();return terima(k,x)},async e=>{lepas();kabari(k);try{await terima(k,await muatK(k))}catch{}throw e})};
addEventListener('beforeunload',e=>{if(Object.values(TUNDA).some(l=>l.length)){e.preventDefault();e.returnValue=''}});
// data yang diminta bersamaan dikirim dalam beberapa rombongan, supaya permintaan yang berjalan serentak sedikit
const ROMBONG=[['coa','proses','sub','produk'],['customer','vendor','material','struktur','produksi','karyawan'],['pr','po','so'],['masuk','keluar','retur','pindah','gudang'],['kas','manual','settle','aset'],['rekap'],['kodepos'],['pos']];let antri=null;
const berangkat=()=>{const q=antri;antri=null;for(const g of ROMBONG){const l=g.filter(k=>q.has(k));if(!l.length)continue;const jawab=(k,r)=>q.get(k).forEach(([ok,g])=>r&&'ok'in r?ok(r.ok):g(r?.err?{code:'gsheet',pesan:String(r.err).replace(/^(Exception|Error):\s*/,'')}:r));
  const punya=Object.fromEntries(l.map(k=>[k,punyaku[k]?.h||[]]));if(l.length===1)mintaP('muat'+M[l[0]],[],punya).then(s=>jawab(l[0],{ok:s}),e=>jawab(l[0],e));else mintaP('muatBanyak',[l],punya).then(s=>{const o=JSON.parse(s);for(const k of l)jawab(k,o[k])},e=>{for(const k of l)jawab(k,e)})}};
const ambil=k=>new Promise((ok,g)=>{if(!antri){antri=new Map();setTimeout(berangkat,25)}antri.set(k,[...(antri.get(k)||[]),[ok,g]])});
const asli=globalThis.fetch;globalThis.fetch=async(u,...x)=>{const k=/^data\/(\w+)\.json$/.exec(u)?.[1];if(!M[k])return asli(u,...x);if(dataAkun&&!dataAkun.has(k))throw{code:'izin',pesan:'Akun ini tidak punya akses ke data ini.'};if(!data[k]){const c=k==='pos'?null:await dariAlat(k);if(c){punyaku[k]=c;data[k]=rakit(k,c.h.map(h=>c.m.get(h)));kapan[k]=Date.now();cocokkan(k)}else{const l=punyaku[k];data[k]=await pasang(k,await ambil(k),l);kapan[k]=Date.now();jamData=jamKini();gambarSegar()}}return{ok:true,json:async()=>data[k]}};
const dok=p=>{const k=p.split('/')[1],tulis=async isi=>terima(k,await kirim(k,isi));return{get:async()=>potret(k),onSnapshot:f=>{(dengar[k]??=[]).push(f);setTimeout(()=>f(potret(k)),0)},update:tulis,set:tulis,...(k==='sub'?{}:{cepat:isi=>cepat(k,isi)})}};
const unduh={async save({filename,data}){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),9e3)}};
globalThis.claude={use:async k=>k==='db'?{doc:dok}:k==='downloads'?unduh:null};
// kembali ke tab ini: ambil perubahan yang diketik langsung di sheet
const PERLU={struktur:['struktur','so','masuk','produk'],kebutuhan:['struktur','so','masuk','keluar','retur','po'],produksi:['produksi','karyawan','struktur','so','keluar','retur'],'dash-jual':['keluar','retur','so','masuk','rekap'],'dash-keu':['kas','settle','masuk','keluar','retur','manual','aset','rekap'],'dash-gudang':['pindah','masuk','keluar','retur','po','rekap'],jurnal:['masuk','keluar','retur','kas','settle','manual','aset','rekap'],'laba-rugi':['masuk','keluar','retur','kas','settle','coa','manual','aset','rekap'],'buku-besar':['masuk','keluar','retur','kas','settle','coa','manual','aset','rekap'],neraca:['masuk','keluar','retur','kas','settle','coa','manual','aset','rekap'],'uang-muka':['kas','settle','so','po','keluar','masuk','retur','manual','aset','rekap'],piutang:['so','keluar','retur','masuk','kas','settle','manual','aset','rekap'],settle:['settle','kas','keluar','retur','rekap'],kas:['kas','settle'],hutang:['masuk','keluar','retur','kas','settle','manual','aset','rekap'],'analisa-keu':['masuk','keluar','retur','kas','settle','coa','manual','aset','rekap'],'arus-kas':['kas','settle','coa'],pos:[],produk:['produk','sub'],material:['material','produk'],so:['so','masuk','keluar','retur','rekap'],marketplace:['pindah','masuk','keluar','retur','rekap'],siapkan:['material'],packing:['pindah','masuk','keluar','retur','rekap'],stok:['pindah','masuk','keluar','retur','rekap'],keluar:['pindah','keluar','masuk','retur','so','rekap'],'keluar-produksi':['keluar','masuk','retur','rekap'],retur:['pindah','retur','masuk','keluar','rekap'],manual:['manual','aset'],aset:['aset','manual','vendor'],'batal-retur':['retur','keluar','masuk','pindah','rekap'],masuk:['masuk','pindah'],gudang:['gudang','pindah','masuk','keluar','retur'],pindah:['pindah','gudang','masuk','keluar','retur']};   // halaman gudang membaca beberapa sheet
const perluSini=()=>{const h=location.hash.slice(1);return PERLU[h]||[M[h]?h:'coa']};
addEventListener('focus',()=>{for(const k of perluSini())segarkan(k)});
// pindah menu: data yang sudah lebih dari 2 menit diperiksa ulang
addEventListener('hashchange',()=>{for(const k of perluSini())if(Date.now()-kapan[k]>120000)segarkan(k)});
// tombol Perbarui di kanan atas, dengan jam data terakhir diambil
let periksa=0,periksaGagal=false,jamData='';
const gambarSegar=()=>{const b=document.getElementById('segar');if(!b)return;const j=periksa+cocok>0;b.hidden=false;b.disabled=j;b.className=j?'putar':'';b.title=jamData?`Data diambil pukul ${jamData}`:'Ambil data terbaru dari Google Sheets';b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 6.2M20 4v7h-7"/></svg><span>${j?'Memperbarui…':'Perbarui'}</span>`};
globalThis.segarData=async()=>{const l=perluSini().filter(k=>data[k]),h=ERP.halaman[location.hash.slice(1)];await Promise.all([h?.segar?.(),...l.map(k=>{kapan[k]=0;return segarkan(k)})]);ERP.pesan(periksaGagal?'Data belum bisa diperbarui. Periksa koneksi internet, lalu coba lagi.':`Data sudah terbaru, pukul ${jamData||jamKini()}.`)};
// data yang berubah karena penjualan POS diambil ulang saat pindah dari halaman kasir
globalThis.basikan=l=>{for(const k of l)if(data[k]){kapan[k]=0;segarkan(k)}};
const segarkan=async k=>{const terbuka=()=>document.getElementById('dlg').open||TUNDA[k]?.length;if(!data[k]||Date.now()-kapan[k]<20000||terbuka())return;kapan[k]=Date.now();periksa++;gambarSegar();const l=punyaku[k],n=seri[k]||0;try{const x=await muatK(k);periksaGagal=false;if(!sama(l,punyaku[k])&&!terbuka()&&(seri[k]||0)===n)await terima(k,x)}catch{periksaGagal=true}finally{periksa--;if(!periksa){if(periksaGagal)ERP.status('Data belum bisa diperbarui. Periksa koneksi internet, lalu klik Perbarui.',1);else{jamData=jamKini();ERP.status(`Data diambil pukul ${jamData}`)}}gambarSegar()}};
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a){e.preventDefault();location.hash=a.getAttribute('href')}});
})();
