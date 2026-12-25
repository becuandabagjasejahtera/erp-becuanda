// Hanya untuk versi web di GitHub Pages: meneruskan perintah ke apps-script/Code.gs. Karyawan cukup username dan password, tanpa akun Google.
// Tidak ada data atau kunci rahasia di sini. Setiap perintah diperiksa di server: tanpa sesi username yang sah, tidak ada data yang keluar.
// Akun Google hanya diminta saat pemilik mengatur password Superadmin.
(()=>{
const WEB=`https://script.google.com/macros/s/${globalThis.PT?PT.web:'AKfycbyojvrK_sgqDr4Vx7L0dSmpmq34b2bH50cCD_cixOkV66Uxc4KdtssXJqzbG4FBAmRq5w'}/exec`;
const CLIENT='71106138454-f4dnpneun4hnt2neq7fpqqeslkr0plos.apps.googleusercontent.com', DEPLOY='AKfycbxAR-Mo_tnA347L7a49XVEGA40fHF_6weGaMKrQ53PVSrV9mSW-KRdKan68lcUHr0XR4Q', SCOPE='https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/userinfo.email';
if(top!==self){document.documentElement.innerHTML='';throw Error('bingkai')}
try{sessionStorage.removeItem('erp-sesi');localStorage.removeItem('erp-email')}catch{}
const gagal=(pesan,kode='gsheet')=>({code:kode,pesan}), rapi=t=>String(t||'Terjadi kesalahan.').replace(/^(Exception|Error):\s*/,''), tunggu=ms=>new Promise(k=>setTimeout(k,ms));
// membaca boleh diulang sendiri kalau Google sedang sibuk. Menyimpan tidak, supaya tidak tercatat dua kali
const lewatWeb=async(f,a)=>{const baca=f==='masukAkun'||f==='merek'||f==='panggil'&&/^(muat|saya)/.test(a[1]);for(let n=0;;n++){let x,putus=false;
  try{const r=await fetch(WEB,{method:'POST',credentials:'omit',headers:{'content-type':'text/plain;charset=utf-8'},body:JSON.stringify({f,a})});x=JSON.parse(await r.text())}catch{x=null;putus=!navigator.onLine}
  if(x&&'ok'in x)return x.ok;if(x?.err)throw gagal(rapi(x.err));
  if(baca&&n<3&&!putus){await tunggu(700*2**n+Math.random()*500);continue}
  throw gagal(baca||f==='pindaiHp'?'Tidak bisa menghubungi server. Periksa koneksi internet, lalu coba lagi.':'Koneksi terputus saat menyimpan. Muat ulang halaman dan periksa apakah datanya sudah masuk, sebelum mengisi lagi.','putus')}};

// ---- akun Google pemilik, hanya untuk mengatur password Superadmin ----
const el=i=>document.getElementById(i);let pustaka=null;
const muatPustaka=()=>pustaka??=new Promise((ok,g)=>{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=ok;s.onerror=()=>{pustaka=null;g(Error('gsi'))};document.head.append(s)});
const token=()=>new Promise((ok,batal)=>{const K=document.createElement('dialog');K.id='masuk';K.setAttribute('aria-labelledby','msk-j');K.innerHTML='<h2 id="msk-j">Buktikan Anda pemiliknya</h2><p>Masuk dengan akun Google pemilik file database. Ini hanya diminta saat mengatur password Superadmin.</p><button type="button" class="u" id="msk-b" disabled>Masuk dengan Google</button><button type="button" class="l" id="msk-x">Batal</button><p class="salah" id="msk-s" role="alert"></p>';document.body.append(K);
  const salah=t=>{el('msk-s').textContent=t;el('msk-b').disabled=false},tutup=()=>{K.close();K.remove()},mundur=e=>{e?.preventDefault?.();tutup();batal(gagal('Dibatalkan.'))};K.addEventListener('cancel',mundur);el('msk-x').onclick=mundur;K.showModal();
  const siap=()=>muatPustaka().then(()=>el('msk-b')&&(el('msk-b').disabled=false),()=>el('msk-s')&&salah('Halaman login Google tidak bisa dimuat. Periksa koneksi, lalu coba lagi.'));siap();
  const terima=r=>{if(r.error)return salah(r.error==='access_denied'?'Akses tidak diberikan.':'Gagal masuk ('+r.error+'). Coba lagi.');if(!google.accounts.oauth2.hasGrantedAllScopes(r,...SCOPE.split(' ')))return salah('Izin ke Google Sheets belum dicentang. Masuk lagi, lalu centang semua izin.');tutup();ok(r.access_token)};
  el('msk-b').onclick=()=>{el('msk-s').textContent='';if(!globalThis.google?.accounts)return siap();el('msk-b').disabled=true;google.accounts.oauth2.initTokenClient({client_id:CLIENT,scope:SCOPE,callback:terima,error_callback:e=>salah(e.type==='popup_failed_to_open'?'Jendela login diblokir browser. Izinkan pop-up untuk halaman ini, lalu coba lagi.':'Jendela login tertutup sebelum selesai. Coba lagi.')}).requestAccessToken()}});
let kunciG=null;   // dipakai untuk memeriksa pemiliknya, lalu sekali lagi saat password disimpan
const lewatGoogle=async(f,a)=>{const t=kunciG&&Date.now()-kunciG.s<15*6e4?kunciG.t:await token();kunciG={t,s:kunciG?.t===t?kunciG.s:Date.now()};let r,x;try{r=await fetch(`https://script.googleapis.com/v1/scripts/${DEPLOY}:run`,{method:'POST',headers:{authorization:'Bearer '+t,'content-type':'application/json'},body:JSON.stringify({function:f,parameters:a})});x=await r.json()}catch{throw gagal('Tidak bisa menghubungi Google. Periksa koneksi internet.')}
  if(!r.ok||x.error)kunciG=null;
  if(!r.ok)throw gagal(r.status===403||r.status===404?'Akun Google ini tidak punya akses. Pakai akun pemilik file database.':'Google sedang bermasalah (kode '+r.status+'). Coba lagi sebentar.');
  if(x.error){const d=x.error.details?.[0]||{};throw gagal(rapi(d.errorMessage||x.error.message))}return x.response?.result};
globalThis.serverWeb=(f,...a)=>f==='aturSuper'||f==='cekPemilik'?lewatGoogle(f,a):lewatWeb(f,a);
})();
