// HP sebagai alat scan untuk web yang terbuka di komputer. Komputer menampilkan QR; HP membukanya, lalu setiap hasil scan masuk ke komputer: resi ke daftar scan marketplace, atau barang ke keranjang kasir.
// Penghubungnya pindaiKomputer dan pindaiHp di Code.gs. HP menyimpan setiap hasil sampai komputer menjawabnya.
{
const{$,esc,N,nk,ik,btn,pill,aksi,form,st,panggil}=ERP;
const ALAMAT='https://becuandabagjasejahtera.github.io/erp-becuanda/'+(globalThis.PT?PT.kode+'/':''), TANDA=/^#hp=([a-z0-9]{16})$/, SEHAT=15000;
const acak=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>'abcdefghijklmnopqrstuvwxyz012345'[x%32]).join('');
const pesanGalat=e=>e?.pesan||'Koneksi terputus. Mencoba lagi…';

// ---- komputer ----
let PC=null, jalan=false;   // {t, kode, jawab, sudah, tahap, umur, qr, galat, akhir}. t: tujuan scan
// setiap tujuan: hidup() halamannya masih terbuka, siap() boleh menerima scan sekarang, terima(kode) mengembalikan [ok|gg, pesan], gambar() memperbarui tampilan
const T={mp:{hidup:()=>st.F?.k==='mpscan',siap:()=>!st.F.muat&&!st.F.kirim,terima:k=>{form.mpscan.scan(k);return form.mpscan.hsl},gambar:()=>gambar(),putus:()=>form.mpscan.fokus()}};
const titip=()=>{try{PC?.t==='pos'&&PC.umur!=null?sessionStorage.setItem('erp-hp-kasir',JSON.stringify({kode:PC.kode,sudah:[...PC.sudah].slice(-60)})):sessionStorage.removeItem('erp-hp-kasir')}catch{}};   // sambungan kasir tetap ada kalau halamannya dimuat ulang
const alamat=()=>(globalThis.serverWeb?location.origin+location.pathname:ALAMAT)+'#hp='+PC.kode, hidup=()=>T[PC.t].hidup(), tersambung=()=>PC?.umur!=null&&PC.umur<SEHAT;
const keadaan=()=>!PC?'':tersambung()?'ya':PC.umur!=null?'jauh':'tunggu';
function gambar(){const w=$('sc-hp'),b=$('sc-hpb'),lain=PC&&PC.t!=='mp';if(!w)return;if(lain){w.hidden=true;return}if(b)b.hidden=!!PC;w.hidden=!PC;if(!PC)return;const s=keadaan(),cap=[s,PC.qr?1:0,PC.galat].join('|');if(w.dataset.s===cap&&w.innerHTML)return;w.dataset.s=cap;const pt=btn('hp-putus','Putuskan','l');
  w.innerHTML=s==='ya'?`<p class="hpst">${pill('HP tersambung','hijau')}<span>Scan dengan HP, hasilnya masuk ke daftar di bawah.</span>${pt}</p>`:s==='jauh'?`<p class="hpst">${pill('HP tidak aktif','kuning')}<span>Buka lagi halaman scan di HP. Kalau halamannya sudah tertutup, putuskan lalu hubungkan ulang.</span>${pt}</p>`
  :`<div class="hpqr"><div class="hpk">${PC.qr||'<span class="mut">Membuat QR…</span>'}</div><div><b>Hubungkan HP</b><ol><li>Buka kamera HP, arahkan ke QR ini, lalu buka alamatnya.</li><li>Tekan Mulai scan di HP.</li></ol>${PC.galat?`<p class="neg">${esc(PC.galat)}</p>`:''}${btn('hp-putus','Batal','l')}</div></div>`}
async function putar(){if(jalan)return;jalan=true;try{while(PC&&hidup()){const S=PC;let r;try{r=JSON.parse(await panggil('pindaiKomputer',S.kode,JSON.stringify(S.jawab),S.tahap));S.tahap=S.t==='mp'?'':S.t;S.galat=''}catch(e){S.galat=pesanGalat(e)}
    if(PC!==S)break;if(r){S.umur=r.umur;let ada=false;if(hidup()&&T[S.t].siap()){const jw={};for(const[id,kode]of r.l){if(!S.sudah.has(id))S.sudah.set(id,T[S.t].terima(kode));jw[id]=S.sudah.get(id);ada=true}S.jawab=jw}if(ada)S.akhir=Date.now();titip();T[S.t].gambar();if(ada)continue}   // jawaban langsung dikirim balik
    await new Promise(k=>setTimeout(k,S.t==='pos'&&Date.now()-S.akhir>180000?4000:1500))}}finally{jalan=false}}   // kasir yang lama tidak scan diperiksa lebih jarang
const putus=()=>{const k=PC?.kode,t=PC?.t;PC=null;titip();if(k)panggil('pindaiKomputer',k,'{}','putus').catch(()=>{});return t};
async function hubung(t){putus();PC={t,kode:acak(16),jawab:{},sudah:new Map(),tahap:t==='mp'?'buka':'buka-'+t,umur:null,qr:'',galat:'',akhir:Date.now()};const S=PC;T[t].gambar();putar();try{S.qr=await ERP.gambarQr(alamat())}catch{S.galat='QR gagal dibuat. Periksa koneksi internet, lalu coba lagi.'}if(PC===S)T[t].gambar()}
aksi['hp-hubung']=()=>hubung('mp');
aksi['hp-putus']=()=>{const t=putus()||'mp';T[t].gambar();T[t].putus?.()};
function lanjut(){if(PC||!panggil)return;try{const x=JSON.parse(sessionStorage.getItem('erp-hp-kasir'));if(x?.kode)PC={t:'pos',kode:x.kode,jawab:{},sudah:new Map(x.sudah),tahap:'pos',umur:9e9,qr:'',galat:'',akhir:Date.now()}}catch{}}

// ---- HP ----
let HP=null;
const TX={mp:{judul:'Scan resi',arah:'Arahkan kamera ke barcode resi.',foto:'Foto resi',buka:'Buka lagi Scan resi di komputer',lanjut:'Lanjut ke paket berikutnya.',asing:'Mungkin belum diimport, batal, atau sudah dicatat keluar.',kosong:'Tidak ada pesanan yang menunggu dikirim. Resi tetap bisa discan untuk didata dulu.',selesai:'Selesai. Halaman ini boleh ditutup. Simpan pesanannya di komputer.'},
  so:{judul:'Scan pesanan',arah:'Arahkan kamera ke barcode barang atau nomor pesanan.',foto:'Foto barcode',buka:'Buka lagi Pesanan Non Marketplace di komputer',lanjut:'Scan lagi untuk menambah jumlahnya.',asing:'Kodenya belum ada di Database Produk.',kosong:'Database Produk masih kosong.',selesai:'Selesai. Halaman ini boleh ditutup. Simpan pesanannya di komputer.'},
  opname:{judul:'Scan stock opname',arah:'Arahkan kamera ke barcode barang.',foto:'Foto barcode',buka:'Buka lagi isian Stock Opname di komputer',lanjut:'Scan lagi untuk menambah hitungannya.',asing:'Kodenya belum ada di Database Produk.',kosong:'Database Produk masih kosong.',selesai:'Selesai. Halaman ini boleh ditutup. Simpan hitungannya di komputer.'},
  pindah:{judul:'Scan pindah gudang',arah:'Arahkan kamera ke barcode barang.',foto:'Foto barcode',buka:'Buka lagi Pindah Gudang di komputer',lanjut:'Scan lagi untuk menambah jumlahnya.',asing:'Kodenya belum ada di Database Produk.',kosong:'Database Produk masih kosong.',selesai:'Selesai. Halaman ini boleh ditutup. Simpan kirimannya di komputer.'},
  produksi:{judul:'Scan No SO',arah:'Arahkan kamera ke barcode No SO.',foto:'Foto barcode',buka:'Buka lagi isian Laporan Produksi di komputer',lanjut:'Lanjut ke SO berikutnya.',asing:'Nomor SO itu belum tercatat.',kosong:'Belum ada nomor SO yang tercatat.',selesai:'Selesai. Halaman ini boleh ditutup. Simpan laporannya di komputer.'},
  kirim:{judul:'Scan No SO',arah:'Arahkan kamera ke barcode No SO.',foto:'Foto barcode',buka:'Buka lagi isian Kirim ke Gudang di komputer',lanjut:'Isi jumlahnya di komputer.',asing:'Nomor SO itu belum tercatat.',kosong:'Belum ada nomor SO yang tercatat.',selesai:'Selesai. Halaman ini boleh ditutup. Simpan kirimannya di komputer.'},
  cari:{judul:'Scan barcode',arah:'Arahkan kamera ke barcode No SO, FG, PO, atau barang.',foto:'Foto barcode',buka:'Buka lagi tombol scan di komputer',lanjut:'Lihat hasilnya di komputer.',asing:'',kosong:'Siap. Tekan Mulai scan.',selesai:'Selesai. Halaman ini boleh ditutup.'},
  pos:{judul:'Scan kasir',arah:'Arahkan kamera ke barcode atau QR barang.',foto:'Foto barcode',buka:'Buka lagi menu Kasir di komputer',lanjut:'Scan lagi untuk menambah jumlahnya.',asing:'Kodenya belum ada di Database Produk.',kosong:'Database Produk masih kosong.',selesai:'Selesai. Halaman ini boleh ditutup.'}};
const rapat=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,''), kunci=s=>HP.m!=='mp'?rapat(s):nk(s), tx=()=>TX[HP.m]||TX.mp, sebut=k=>HP.nama.get(k)||k;
const IKON={tunggu:['Menunggu komputer','abu'],ok:['Masuk','hijau'],gg:['Ditolak','merah']};
function layar(){const l=HP.l,t=HP.l.filter(x=>x.s==='tunggu').length,o=l.filter(x=>x.s==='ok').length;$('hp-jml').textContent=`${N(o)} masuk`+(t?`, ${N(t)} menunggu`:'');$('hp-l').innerHTML=l.slice(0,60).map(x=>`<li><div><b>${esc(sebut(x.k))}</b>${x.t?`<small>${esc(x.t)}</small>`:''}</div>${pill(...IKON[x.s])}</li>`).join('')}
const ket=(t,k='')=>{$('hp-ket').textContent=t;$('hp-ket').className='scket '+k}, sambung=(t,w)=>{$('hp-sam').innerHTML=pill(t,w)};
let bangun=null;const tidur=ms=>new Promise(k=>{const t=setTimeout(k,ms);bangun=()=>{clearTimeout(t);k()}});
async function detak(){for(;;){if(HP.selesai)return;const kirim=HP.l.filter(x=>x.s==='tunggu').reverse();try{const r=JSON.parse(await panggilMentah('pindaiHp',HP.kode,HP.id,JSON.stringify(kirim.map(x=>[x.id,x.k])),false));
      for(const x of HP.l){const j=r.jawab[x.id];if(j&&x.s==='tunggu'){x.s=j[0]==='ok'?'ok':'gg';{const n=sebut(x.k)+", ";x.t=j[1].startsWith(n)?j[1].slice(n.length):j[1]}if(x.s==='gg'){ERP.bunyi(false);ket(j[1],'gg')}}}sambung(...(r.umur<SEHAT?['Tersambung','hijau']:[tx().buka,'kuning']));layar()}
    catch(e){if(/berakhir|HP lain/.test(e?.pesan||''))return akhiri(e.pesan);sambung('Koneksi terputus, mencoba lagi','merah')}
    await tidur(HP.l.some(x=>x.s==='tunggu')?900:4000)}}
function akhiri(t){HP.selesai=true;ERP.kamera.stop();$('hp-vid').hidden=true;$('hp-mulai').hidden=true;$('hp-foto').parentElement.hidden=true;$('hp-tutup').hidden=true;sambung('Terputus','abu');ket(t,'gg')}
function kirim(k){if(HP.selesai)return;HP.l.unshift({id:acak(12),k,s:'tunggu',t:''});ERP.bunyi(true);ket(`${sebut(k)} terbaca. ${tx().lanjut}`,'ok');layar();bangun?.()}
// yang dikenal didahulukan karena label paket sering memuat beberapa barcode; yang tidak dikenal baru ditegur kalau terus terlihat
function lihat(l){const t=Date.now(),K=HP.kam;if(!l.length){K.asing='';return}const kenal=l.map(x=>HP.kenal.get(kunci(x))).filter(Boolean),baru=n=>HP.m!=='mp'||!HP.l.some(x=>x.k===n&&x.s!=='gg'),s=kenal.find(baru)||kenal[0];
  if(s){K.asing='';if(K.kode===s&&t-K.kapan<(HP.m!=='mp'?1300:2500)){K.kapan=t;return}K.kode=s;K.kapan=t;if(baru(s))kirim(s);else ket(`${s} sudah discan.`,'');return}
  if(K.kode&&t-K.kapan<2500)return;if(K.asing!==l[0]){K.asing=l[0];K.sejak=t}else if(K.sejak&&t-K.sejak>(HP.m==='cari'?250:1200)){K.sejak=0;if(resiBaru(l))return;ERP.bunyi(false);ket(`${l[0]} tidak ditemukan. ${tx().asing}`,'gg')}}
// resi yang pesanannya belum diimport tetap dikirim; komputer mendatanya dulu
const resiBaru=l=>{const s=l[0],r=rapat(s);if(HP.m==='cari'){if(!r)return false;kirim(s);return true}if(HP.m!=='mp'||l.length!==1||r.length<8||r.length>40||(r.match(/\d/g)||[]).length<4||HP.l.some(x=>x.k===s&&x.s!=='gg'))return false;kirim(s);return true};
aksi['hp-mulai']=async b=>{if(ERP.kamera.nyala()){ERP.kamera.stop();$('hp-vid').hidden=true;b.innerHTML=ik('kamera')+'Mulai scan';return}b.disabled=true;$('hp-vid').hidden=false;ket('Menyalakan kamera…');ERP.bunyi.siap();
  try{await ERP.kamera.mulai($('hp-v'),lihat);b.innerHTML=ik('kamera')+'Matikan kamera';$('hp-snt').hidden=!ERP.kamera.bisaSenter();ket(tx().arah);navigator.wakeLock?.request('screen').catch(()=>{})}
  catch(e){ERP.kamera.stop();$('hp-vid').hidden=true;ket(e?.message==='lib'?'Pembaca barcode gagal dimuat. Periksa koneksi internet.':'Kamera tidak diizinkan atau sedang dipakai aplikasi lain. Izinkan kamera untuk halaman ini, atau pakai tombol Foto.','gg')}b.disabled=false};
aksi['hp-senter']=async b=>{const on=b.getAttribute('aria-pressed')!=='true';if(await ERP.kamera.senter(on))b.setAttribute('aria-pressed',on)};
aksi['hp-tutup']=()=>{const t=HP.l.filter(x=>x.s==='tunggu').length;if(t)return ket(`${N(t)} hasil scan belum diterima komputer. Tunggu sebentar. ${tx().buka}.`,'gg');akhiri(tx().selesai);$('hp-ket').className='scket ok'};
async function hpMulai(){const kode=TANDA.exec(location.hash)[1];let id='';try{id=sessionStorage.getItem('erp-hp')||'';if(!id)sessionStorage.setItem('erp-hp',id=acak(12))}catch{id=acak(12)}HP={kode,id,m:'mp',l:[],kenal:new Map(),nama:new Map(),kam:{kode:'',kapan:0,asing:'',sejak:0},selesai:false};
  $('app').hidden=true;const m=document.createElement('main');m.id='hp';m.innerHTML=`<div class="hpa"><h1 id="hp-jd">Scan barcode</h1><span id="hp-sam"></span></div><p id="hp-ket" class="scket" role="status" aria-live="assertive">Menyambungkan ke komputer…</p><div id="hp-vid" hidden><video id="hp-v" playsinline muted></video><i></i><button type="button" id="hp-snt" data-a="hp-senter" hidden>Senter</button></div>
  <div class="aksi sca">${btn('hp-mulai',ik('kamera')+'Mulai scan','u','id="hp-mulai" disabled')}<label class="tbl">${ik('kamera')}<span id="hp-ft">Foto</span><input type="file" id="hp-foto" accept="image/*" capture="environment" hidden></label></div><p class="hpj"><b id="hp-jml"></b>${btn('hp-tutup','Selesai','','id="hp-tutup"')}</p><ul id="hp-l"></ul>`;$('app').after(m);document.title='Scan barcode, BECUANDA System';
  const mulai=Date.now();   // QR bisa discan sebelum komputer selesai mendaftarkan sambungannya
  for(;;)try{const r=JSON.parse(await panggilMentah('pindaiHp',kode,id,'[]',true));HP.m=r.m||'mp';for(const[n,re]of r.kenal){if(HP.m!=='mp'){if(!HP.kenal.has(kunci(n)))HP.kenal.set(kunci(n),n);HP.nama.set(n,re||n);continue}HP.kenal.set(nk(n),n);if(re)HP.kenal.set(nk(re),n)}$('hp-jd').textContent=tx().judul;$('hp-ft').textContent=tx().foto;break}catch(e){const p=e?.pesan||'',awal=/berakhir/.test(p)&&Date.now()-mulai<12000;if(/berakhir|tidak benar/.test(p)&&!awal)return akhiri(p);if(!awal)ket(pesanGalat(e),'gg');await new Promise(k=>setTimeout(k,3000))}
  sambung('Tersambung','hijau');$('hp-mulai').disabled=false;ket(HP.kenal.size?'Siap. Tekan Mulai scan.':tx().kosong);layar();detak()}
document.addEventListener('change',async e=>{const t=e.target,f=t.files?.[0];if(t.id!=='hp-foto'||!f)return;t.value='';if(!HP.kenal.size&&!['mp','cari'].includes(HP.m))return;ket('Membaca foto…');let l;try{l=await ERP.kamera.foto(f)}catch{return ket('Foto tidak bisa dibaca.','gg')}if(!l.length){ERP.bunyi(false);return ket('Barcode tidak terbaca. Foto lebih dekat, lurus, dan tidak buram.','gg')}const n=l.map(x=>HP.kenal.get(kunci(x))).find(Boolean);if(n)kirim(n);else if(!resiBaru(l)){ERP.bunyi(false);ket(`${l[0]} tidak ditemukan.`,'gg')}});
document.addEventListener('visibilitychange',()=>{if(!HP||HP.selesai)return;if(document.hidden){if(ERP.kamera.nyala())aksi['hp-mulai']($('hp-mulai'))}else bangun?.()});
addEventListener('hashchange',()=>{if(TANDA.test(location.hash)&&panggil)location.reload()});
ERP.pindai={gambar,putar,tujuan:(n,x)=>{T[n]=x},hubung,putus:()=>aksi['hp-putus'](),lanjut,keadaan:t=>PC?.t===t?keadaan():'',pc:t=>PC?.t===t?PC:null,ada:()=>!!panggil,hp:()=>!!panggil&&TANDA.test(location.hash),hpMulai};
ERP.alatScan?.daftar();
}
