// HP sebagai alat scan untuk web yang terbuka di komputer. Komputer menampilkan QR; HP membukanya, lalu setiap resi yang discan masuk ke daftar scan di komputer.
// Penghubungnya pindaiKomputer dan pindaiHp di Code.gs. HP menyimpan setiap hasil sampai komputer menjawabnya.
{
const{$,esc,N,nk,ik,btn,pill,aksi,form,st,panggil}=ERP;
const ALAMAT='https://becuandabagjasejahtera.github.io/erp-becuanda/', TANDA=/^#hp=([a-z0-9]{16})$/, SEHAT=15000;
const acak=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>'abcdefghijklmnopqrstuvwxyz012345'[x%32]).join('');
const pesanGalat=e=>e?.pesan||'Koneksi terputus. Mencoba lagi…';

// ---- komputer ----
let PC=null, jalan=false;   // {kode, jawab, sudah, tahap, umur, qr, galat}
const alamat=()=>(globalThis.serverWeb?location.origin+location.pathname:ALAMAT)+'#hp='+PC.kode, hidup=()=>st.F?.k==='mpscan', tersambung=()=>PC?.umur!=null&&PC.umur<SEHAT;
function gambar(){const w=$('sc-hp'),b=$('sc-hpb');if(!w)return;if(b)b.hidden=!!PC;w.hidden=!PC;if(!PC)return;const s=tersambung()?'ya':PC.umur!=null?'jauh':'tunggu',cap=[s,PC.qr?1:0,PC.galat].join('|');if(w.dataset.s===cap&&w.innerHTML)return;w.dataset.s=cap;const pt=btn('hp-putus','Putuskan','l');
  w.innerHTML=s==='ya'?`<p class="hpst">${pill('HP tersambung','hijau')}<span>Scan dengan HP, hasilnya masuk ke daftar di bawah.</span>${pt}</p>`:s==='jauh'?`<p class="hpst">${pill('HP tidak aktif','kuning')}<span>Buka lagi halaman scan di HP. Kalau halamannya sudah tertutup, putuskan lalu hubungkan ulang.</span>${pt}</p>`
  :`<div class="hpqr"><div class="hpk">${PC.qr||'<span class="mut">Membuat QR…</span>'}</div><div><b>Hubungkan HP</b><ol><li>Buka kamera HP, arahkan ke QR ini, lalu buka alamatnya.</li><li>Masuk dengan akun Google yang punya akses.</li><li>Tekan Mulai scan di HP.</li></ol>${PC.galat?`<p class="neg">${esc(PC.galat)}</p>`:''}${btn('hp-putus','Batal','l')}</div></div>`}
async function putar(){if(jalan)return;jalan=true;try{while(PC&&hidup()){const S=PC;let r;try{r=JSON.parse(await panggil('pindaiKomputer',S.kode,JSON.stringify(S.jawab),S.tahap));S.tahap='';S.galat=''}catch(e){S.galat=pesanGalat(e)}
    if(PC!==S)break;if(r){S.umur=r.umur;const F=st.F;let ada=false;if(hidup()&&!F.muat&&!F.kirim){const jw={};for(const[id,kode]of r.l){if(!S.sudah.has(id)){form.mpscan.scan(kode);S.sudah.set(id,form.mpscan.hsl)}jw[id]=S.sudah.get(id);ada=true}S.jawab=jw}gambar();if(ada)continue}   // jawaban langsung dikirim balik
    await new Promise(k=>setTimeout(k,1500))}}finally{jalan=false}}
aksi['hp-hubung']=async()=>{PC={kode:acak(16),jawab:{},sudah:new Map(),tahap:'buka',umur:null,qr:'',galat:''};const S=PC;gambar();putar();try{S.qr=await ERP.gambarQr(alamat())}catch{S.galat='QR gagal dibuat. Periksa koneksi internet, lalu coba lagi.'}if(PC===S)gambar()};
aksi['hp-putus']=()=>{const k=PC?.kode;PC=null;gambar();form.mpscan.fokus();if(k)panggil('pindaiKomputer',k,'{}','putus').catch(()=>{})};

// ---- HP ----
let HP=null;
const IKON={tunggu:['Menunggu komputer','abu'],ok:['Masuk','hijau'],gg:['Ditolak','merah']};
function layar(){const l=HP.l,t=HP.l.filter(x=>x.s==='tunggu').length,o=l.filter(x=>x.s==='ok').length;$('hp-jml').textContent=`${N(o)} masuk`+(t?`, ${N(t)} menunggu`:'');$('hp-l').innerHTML=l.slice(0,60).map(x=>`<li><div><b>${esc(x.k)}</b>${x.t?`<small>${esc(x.t)}</small>`:''}</div>${pill(...IKON[x.s])}</li>`).join('')}
const ket=(t,k='')=>{$('hp-ket').textContent=t;$('hp-ket').className='scket '+k}, sambung=(t,w)=>{$('hp-sam').innerHTML=pill(t,w)};
let bangun=null;const tidur=ms=>new Promise(k=>{const t=setTimeout(k,ms);bangun=()=>{clearTimeout(t);k()}});
async function detak(){for(;;){if(HP.selesai)return;const kirim=HP.l.filter(x=>x.s==='tunggu').reverse();try{const r=JSON.parse(await panggilMentah('pindaiHp',HP.kode,HP.id,JSON.stringify(kirim.map(x=>[x.id,x.k])),false));
      for(const x of HP.l){const j=r.jawab[x.id];if(j&&x.s==='tunggu'){x.s=j[0]==='ok'?'ok':'gg';x.t=j[1].startsWith(x.k+", ")?j[1].slice(x.k.length+2):j[1];if(x.s==='gg'){ERP.bunyi(false);ket(x.t,'gg')}}}sambung(...(r.umur<SEHAT?['Tersambung','hijau']:['Buka lagi Scan resi di komputer','kuning']));layar()}
    catch(e){if(/berakhir|HP lain/.test(e?.pesan||''))return akhiri(e.pesan);sambung('Koneksi terputus, mencoba lagi','merah')}
    await tidur(HP.l.some(x=>x.s==='tunggu')?900:4000)}}
function akhiri(t){HP.selesai=true;ERP.kamera.stop();$('hp-vid').hidden=true;$('hp-mulai').hidden=true;$('hp-foto').parentElement.hidden=true;$('hp-tutup').hidden=true;sambung('Terputus','abu');ket(t,'gg')}
function kirim(k){if(HP.selesai)return;HP.l.unshift({id:acak(12),k,s:'tunggu',t:''});ERP.bunyi(true);ket(`${k} terbaca. Lanjut ke paket berikutnya.`,'ok');layar();bangun?.()}
// yang dikenal didahulukan karena label paket sering memuat beberapa barcode; yang tidak dikenal baru ditegur kalau terus terlihat
function lihat(l){const t=Date.now(),K=HP.kam;if(!l.length){K.asing='';return}const kenal=l.map(x=>HP.kenal.get(nk(x))).filter(Boolean),baru=n=>!HP.l.some(x=>x.k===n&&x.s!=='gg'),s=kenal.find(baru)||kenal[0];
  if(s){K.asing='';if(K.kode===s&&t-K.kapan<2500){K.kapan=t;return}K.kode=s;K.kapan=t;if(baru(s))kirim(s);else ket(`${s} sudah discan.`,'');return}
  if(K.kode&&t-K.kapan<2500)return;if(K.asing!==l[0]){K.asing=l[0];K.sejak=t}else if(K.sejak&&t-K.sejak>1200){K.sejak=0;ERP.bunyi(false);ket(`${l[0]} tidak ditemukan. Mungkin belum diimport, batal, atau sudah dicatat keluar.`,'gg')}}
aksi['hp-mulai']=async b=>{if(ERP.kamera.nyala()){ERP.kamera.stop();$('hp-vid').hidden=true;b.innerHTML=ik('kamera')+'Mulai scan';return}b.disabled=true;$('hp-vid').hidden=false;ket('Menyalakan kamera…');ERP.bunyi.siap();
  try{await ERP.kamera.mulai($('hp-v'),lihat);b.innerHTML=ik('kamera')+'Matikan kamera';$('hp-snt').hidden=!ERP.kamera.bisaSenter();ket('Arahkan kamera ke barcode resi.');navigator.wakeLock?.request('screen').catch(()=>{})}
  catch(e){ERP.kamera.stop();$('hp-vid').hidden=true;ket(e?.message==='lib'?'Pembaca barcode gagal dimuat. Periksa koneksi internet.':'Kamera tidak diizinkan atau sedang dipakai aplikasi lain. Izinkan kamera untuk halaman ini, atau pakai Foto resi.','gg')}b.disabled=false};
aksi['hp-senter']=async b=>{const on=b.getAttribute('aria-pressed')!=='true';if(await ERP.kamera.senter(on))b.setAttribute('aria-pressed',on)};
aksi['hp-tutup']=()=>{const t=HP.l.filter(x=>x.s==='tunggu').length;if(t)return ket(`${N(t)} hasil scan belum diterima komputer. Tunggu sebentar, atau buka lagi Scan resi di komputer.`,'gg');akhiri('Selesai. Halaman ini boleh ditutup. Simpan pesanannya di komputer.');$('hp-ket').className='scket ok'};
async function hpMulai(){const kode=TANDA.exec(location.hash)[1];let id='';try{id=sessionStorage.getItem('erp-hp')||'';if(!id)sessionStorage.setItem('erp-hp',id=acak(12))}catch{id=acak(12)}HP={kode,id,l:[],kenal:new Map(),kam:{kode:'',kapan:0,asing:'',sejak:0},selesai:false};
  $('app').hidden=true;const m=document.createElement('main');m.id='hp';m.innerHTML=`<div class="hpa"><h1>Scan resi</h1><span id="hp-sam"></span></div><p id="hp-ket" class="scket" role="status" aria-live="assertive">Menyambungkan ke komputer…</p><div id="hp-vid" hidden><video id="hp-v" playsinline muted></video><i></i><button type="button" id="hp-snt" data-a="hp-senter" hidden>Senter</button></div>
  <div class="aksi sca">${btn('hp-mulai',ik('kamera')+'Mulai scan','u','id="hp-mulai" disabled')}<label class="tbl">${ik('kamera')}Foto resi<input type="file" id="hp-foto" accept="image/*" capture="environment" hidden></label></div><p class="hpj"><b id="hp-jml"></b>${btn('hp-tutup','Selesai','','id="hp-tutup"')}</p><ul id="hp-l"></ul>`;$('app').after(m);document.title='Scan resi, BECUANDA System';
  for(;;)try{const r=JSON.parse(await panggilMentah('pindaiHp',kode,id,'[]',true));for(const[n,re]of r.kenal){HP.kenal.set(nk(n),n);if(re)HP.kenal.set(nk(re),n)}break}catch(e){if(/berakhir|tidak benar/.test(e?.pesan||''))return akhiri(e.pesan);ket(pesanGalat(e),'gg');await new Promise(k=>setTimeout(k,3000))}
  sambung('Tersambung','hijau');$('hp-mulai').disabled=false;ket(HP.kenal.size?'Siap. Tekan Mulai scan.':'Tidak ada pesanan yang menunggu dikirim. Import pesanannya dulu di komputer.');layar();detak()}
document.addEventListener('change',async e=>{const t=e.target,f=t.files?.[0];if(t.id!=='hp-foto'||!f)return;t.value='';if(!HP.kenal.size)return;ket('Membaca foto…');let l;try{l=await ERP.kamera.foto(f)}catch{return ket('Foto tidak bisa dibaca.','gg')}if(!l.length){ERP.bunyi(false);return ket('Barcode tidak terbaca. Foto lebih dekat, lurus, dan tidak buram.','gg')}const n=l.map(x=>HP.kenal.get(nk(x))).find(Boolean);if(n)kirim(n);else{ERP.bunyi(false);ket(`${l[0]} tidak ditemukan.`,'gg')}});
document.addEventListener('visibilitychange',()=>{if(!HP||HP.selesai)return;if(document.hidden){if(ERP.kamera.nyala())aksi['hp-mulai']($('hp-mulai'))}else bangun?.()});
addEventListener('hashchange',()=>{if(TANDA.test(location.hash)&&panggil)location.reload()});
ERP.pindai={gambar,putar,ada:()=>!!panggil,hp:()=>!!panggil&&TANDA.test(location.hash),hpMulai};
}
