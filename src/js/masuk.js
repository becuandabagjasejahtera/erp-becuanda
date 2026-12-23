// Hanya untuk versi web di GitHub Pages: masuk dengan akun Google, lalu memanggil fungsi di apps-script/Code.gs lewat Apps Script API.
// Tidak ada data atau kunci rahasia di sini. Client ID memang bersifat publik; data hanya terbuka untuk akun yang punya akses ke file di Drive.
(()=>{
const CLIENT='71106138454-f4dnpneun4hnt2neq7fpqqeslkr0plos.apps.googleusercontent.com', DEPLOY='AKfycbxAR-Mo_tnA347L7a49XVEGA40fHF_6weGaMKrQ53PVSrV9mSW-KRdKan68lcUHr0XR4Q', SCOPE='https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/userinfo.email', SIMPAN='erp-sesi';
if(top!==self){document.documentElement.innerHTML='';throw Error('bingkai')}
let sesi=null, janji=null, klien=null;try{sesi=JSON.parse(sessionStorage.getItem(SIMPAN))}catch{}
const ingat=s=>{sesi=s;try{s?sessionStorage.setItem(SIMPAN,JSON.stringify(s)):sessionStorage.removeItem(SIMPAN)}catch{}}, sah=()=>sesi&&sesi.habis>Date.now()+60000, email=()=>{try{return localStorage.getItem('erp-email')||''}catch{return''}};
const pustaka=new Promise((ok,g)=>{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=ok;s.onerror=()=>g(Error('gsi'));document.head.append(s)});pustaka.catch(()=>{});
const kotak=document.createElement('dialog');kotak.id='masuk';kotak.setAttribute('aria-labelledby','msk-j');
kotak.innerHTML='<h2 id="msk-j">Sambungkan akun Google</h2><p id="msk-k"></p><button type="button" class="u" id="msk-b">Masuk dengan Google</button><p class="salah" id="msk-s" role="alert"></p>';document.body.append(kotak);kotak.addEventListener('cancel',e=>e.preventDefault());
const el=i=>document.getElementById(i), salah=t=>{el('msk-s').textContent=t;el('msk-b').disabled=false};
function token(){if(sah())return Promise.resolve(sesi.token);return janji??=new Promise(ok=>{
  el('msk-k').textContent=sesi?'Sesi Anda sudah habis. Masuk lagi untuk melanjutkan, isian yang sedang terbuka tidak hilang.':'Datanya tersimpan di Google Sheets. Pilih akun Google yang sudah diberi akses, sekali saja untuk setiap sesi.';el('msk-s').textContent='';el('msk-b').disabled=false;if(!kotak.open)kotak.showModal();
  const terima=r=>{if(r.error)return salah(r.error==='access_denied'?'Akses tidak diberikan. Pastikan akun ini sudah didaftarkan, lalu setujui izinnya.':'Gagal masuk ('+r.error+'). Coba lagi.');if(!google.accounts.oauth2.hasGrantedAllScopes(r,...SCOPE.split(' ')))return salah('Izin ke Google Sheets belum dicentang. Masuk lagi, lalu centang semua izin.');
    ingat({token:r.access_token,habis:Date.now()+r.expires_in*1000});kotak.close();janji=null;ok(sesi.token);siapa()};
  el('msk-b').onclick=()=>{el('msk-s').textContent='';el('msk-b').disabled=true;const buka=()=>{klien=google.accounts.oauth2.initTokenClient({client_id:CLIENT,scope:SCOPE,login_hint:email(),callback:terima,error_callback:e=>salah(e.type==='popup_failed_to_open'?'Jendela login diblokir browser. Izinkan pop-up untuk halaman ini, lalu coba lagi.':'Jendela login tertutup sebelum selesai. Coba lagi.')});klien.requestAccessToken({prompt:''})};
    globalThis.google?.accounts?buka():pustaka.then(buka,()=>salah('Halaman login Google tidak bisa dimuat. Periksa koneksi, lalu muat ulang.'))}})}
async function siapa(){try{const r=await fetch('https://www.googleapis.com/oauth2/v3/userinfo',{headers:{authorization:'Bearer '+sesi.token}}),x=await r.json();if(!x.email)return;try{localStorage.setItem('erp-email',x.email)}catch{}tampil(x.email)}catch{}}
function tampil(e){let d=el('akun-saya');if(!d){d=document.createElement('div');d.id='akun-saya';el('nav').after(d)}d.replaceChildren(Object.assign(document.createElement('span'),{textContent:e}),Object.assign(document.createElement('button'),{type:'button',className:'l',textContent:'Ganti akun Google',onclick:()=>{const t=sesi?.token;ingat(null);try{localStorage.removeItem('erp-email');sessionStorage.removeItem(SIMPAN)}catch{}const muat=()=>location.reload();t&&globalThis.google?.accounts?google.accounts.oauth2.revoke(t,muat):muat()}}))}
if(sah())siapa();
const gagal=(pesan,kode='gsheet')=>({code:kode,pesan});
globalThis.serverWeb=async(f,...a)=>{for(let ulang=0;;ulang++){const t=await token();let r,x;
  try{r=await fetch(`https://script.googleapis.com/v1/scripts/${DEPLOY}:run`,{method:'POST',headers:{authorization:'Bearer '+t,'content-type':'application/json'},body:JSON.stringify({function:f,parameters:a})})}catch{throw gagal('Tidak bisa menghubungi Google. Periksa koneksi internet.')}
  try{x=await r.json()}catch{x={}}
  if(r.status===401&&!ulang){ingat({...sesi,habis:0});continue}
  if(r.status===403||r.status===404){const m=String(x.error?.message||''),sebab=JSON.stringify(x.error?.details||'')+m;   // sebutkan penyebab yang tepat, beserta kode dari Google
    throw gagal((/SERVICE_DISABLED|has not been used|is disabled/i.test(sebab)?'Google Apps Script API belum aktif di proyek Google Cloud. Klik Enable dulu, lalu tunggu beberapa menit.':/SCOPE_INSUFFICIENT|insufficient authentication scopes/i.test(sebab)?'Izin belum lengkap. Klik Ganti akun Google di kiri bawah, masuk lagi, lalu centang semua izin.':r.status===404?'Alamat program tidak ditemukan oleh Google.':'Apps Script belum tersambung ke proyek 71106138454. Buka Project Settings di Apps Script, lalu Change project.')+` (Google ${r.status}: ${m.slice(0,160)||'tanpa keterangan'})`)}if(r.status===429)throw gagal('Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.');if(!r.ok)throw gagal('Google sedang bermasalah (kode '+r.status+'). Coba lagi sebentar.');
  if(x.error){const d=x.error.details?.[0]||{};throw gagal(String(d.errorMessage||x.error.message||'Terjadi kesalahan.').replace(/^(Exception|Error):\s*/,''))}return x.response?.result}};
})();
