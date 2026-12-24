// Dipakai di versi Apps Script: mengganti penyimpanan bawaan dengan Google Sheets (lihat apps-script/Code.gs).
(()=>{
const panggil=(f,...a)=>globalThis.serverWeb?serverWeb(f,...a):new Promise((ok,gagal)=>google.script.run.withSuccessHandler(ok).withFailureHandler(e=>gagal({code:'gsheet',pesan:String(e?.message||e).replace(/^(Exception|Error):\s*/,'')}))[f](...a));
globalThis.panggilMentah=panggil;globalThis.tokenAkun='';globalThis.dataAkun=null;   // dataAkun: data yang boleh dimuat, null = semua
// setiap permintaan membawa sesi username; kalau sesinya habis, minta masuk lagi lalu diulang
const aman=async(f,...a)=>{for(;;){const t=tokenAkun;try{return await panggil('panggil',t,f,JSON.stringify(a))}catch(e){if(!/^SESI/.test(e?.pesan||''))throw e;if(t===tokenAkun)await ERP.gerbang.masuk()}}};
globalThis.panggilServer=aman;
const M={coa:'Coa',proses:'Proses',sub:'Sub',produk:'Produk',customer:'Customer',vendor:'Vendor',material:'Material',pr:'Pr',po:'Po',so:'So',masuk:'Masuk',keluar:'Keluar',retur:'Retur',kas:'Kas',manual:'Manual',kodepos:'Kodepos',pos:'Pos'},data={},kapan={},dengar={};       // halaman -> akhiran nama fungsi muat/simpan di Code.gs
// TUNDA: perubahan yang sudah tampil di layar tetapi masih dikirim ke Google
const TUNDA={},gabung=l=>{const o={};for(const{isi}of l)for(const[g,x]of Object.entries(isi)){o[g]??={};for(const[id,v]of Object.entries(x))o[g][id]={...o[g][id],...v}}return o};
const potret=k=>{const isi=gabung(TUNDA[k]||[]);return{exists:true,data:()=>isi,metadata:{fromCache:false}}}, kabari=k=>(dengar[k]||[]).forEach(f=>f(potret(k)));
const terima=async(k,s)=>{const x=JSON.parse(s);if(x.produk&&k!=='produk'){data.produk=x.produk;kapan.produk=Date.now();delete x.produk}data[k]=x;kapan[k]=Date.now();await ERP.halaman[k].muat();if(k==='proses'||k==='sub')await ERP.halaman.produk.muat();kabari(k)};
let rantai=Promise.resolve();const kirim=(k,isi)=>rantai=rantai.catch(()=>{}).then(()=>aman('simpan'+M[k],JSON.stringify(isi)));   // satu per satu, sesuai urutan
const cepat=(k,isi)=>{const t={isi},l=TUNDA[k]??=[];l.push(t);kabari(k);const lepas=()=>l.splice(l.indexOf(t),1);
  return kirim(k,isi).then(s=>{lepas();return terima(k,s)},async e=>{lepas();kabari(k);try{const s=await aman('muat'+M[k]);await terima(k,s)}catch{}throw e})};
addEventListener('beforeunload',e=>{if(Object.values(TUNDA).some(l=>l.length)){e.preventDefault();e.returnValue=''}});
// data yang diminta bersamaan dikirim dalam beberapa rombongan, supaya permintaan yang berjalan serentak sedikit
const ROMBONG=[['coa','proses','sub','produk'],['customer','vendor','material'],['pr','po','so'],['masuk','keluar','retur','kas','manual'],['kodepos'],['pos']];let antri=null;
const berangkat=()=>{const q=antri;antri=null;for(const g of ROMBONG){const l=g.filter(k=>q.has(k));if(!l.length)continue;const jawab=(k,r)=>q.get(k).forEach(([ok,g])=>r&&'ok'in r?ok(r.ok):g(r?.err?{code:'gsheet',pesan:String(r.err).replace(/^(Exception|Error):\s*/,'')}:r));
  if(l.length===1)aman('muat'+M[l[0]]).then(s=>jawab(l[0],{ok:s}),e=>jawab(l[0],e));else aman('muatBanyak',l).then(s=>{const o=JSON.parse(s);for(const k of l)jawab(k,o[k])},e=>{for(const k of l)jawab(k,e)})}};
const ambil=k=>new Promise((ok,g)=>{if(!antri){antri=new Map();setTimeout(berangkat,0)}antri.set(k,[...(antri.get(k)||[]),[ok,g]])});
const asli=globalThis.fetch;globalThis.fetch=async(u,...x)=>{const k=/^data\/(\w+)\.json$/.exec(u)?.[1];if(!M[k])return asli(u,...x);if(dataAkun&&!dataAkun.has(k))throw{code:'izin',pesan:'Akun ini tidak punya akses ke data ini.'};if(!data[k]){data[k]=JSON.parse(await ambil(k));kapan[k]=Date.now()}return{ok:true,json:async()=>data[k]}};
const dok=p=>{const k=p.split('/')[1],tulis=async isi=>terima(k,await kirim(k,isi));return{get:async()=>potret(k),onSnapshot:f=>{(dengar[k]??=[]).push(f);setTimeout(()=>f(potret(k)),0)},update:tulis,set:tulis,...(k==='sub'?{}:{cepat:isi=>cepat(k,isi)})}};
const unduh={async save({filename,data}){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),9e3)}};
globalThis.claude={use:async k=>k==='db'?{doc:dok}:k==='downloads'?unduh:null};
// kembali ke tab ini: ambil perubahan yang diketik langsung di sheet
const PERLU={'dash-jual':['keluar','retur','so','masuk'],'dash-keu':['kas','masuk','keluar','retur','manual'],'dash-gudang':['masuk','keluar','retur','po'],jurnal:['masuk','keluar','retur','kas','manual'],'laba-rugi':['masuk','keluar','retur','kas','coa','manual'],neraca:['masuk','keluar','retur','kas','coa','manual'],'arus-kas':['kas','coa'],pos:[],so:['so','masuk','keluar','retur'],marketplace:['masuk','keluar','retur'],stok:['masuk','keluar','retur'],keluar:['keluar','masuk','retur','so'],'keluar-produksi':['keluar','masuk','retur'],retur:['retur','masuk','keluar']};   // halaman gudang membaca beberapa sheet
addEventListener('focus',()=>{const h=location.hash.slice(1);for(const k of PERLU[h]||[M[h]?h:'coa'])segarkan(k)});
// data yang berubah karena penjualan POS diambil ulang saat pindah dari halaman kasir
globalThis.basikan=l=>{for(const k of l)if(data[k]){kapan[k]=0;segarkan(k)}};
const segarkan=async k=>{const buka=()=>document.getElementById('dlg').open||TUNDA[k]?.length;if(!data[k]||Date.now()-kapan[k]<20000||buka())return;kapan[k]=Date.now();try{const s=await aman('muat'+M[k]);if(!buka())await terima(k,s)}catch{}};
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a){e.preventDefault();location.hash=a.getAttribute('href')}});
})();
