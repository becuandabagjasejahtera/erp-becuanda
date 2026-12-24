// Alat scan yang bisa dipasang di form mana pun: kamera perangkat ini, atau HP yang disambungkan (pindai.js).
// Pemakai: pasang html() di form, panggil gambar() saat formnya hidup, dan daftarkan tujuan(nama,{hash,siap,terima}).
{
const{$,esc,ik,btn,pill,aksi,st}=ERP;let U=null,kode='',kapan=0,asing='',sejak=0;   // U: tujuan yang sedang dipakai {n,hash,siap,terima}
const html=()=>`<div class="alsc"><div class="aksi sca">${btn('as-kamera',ik('kamera')+'Pakai kamera','','id="as-kam"')}${ERP.pindai?.ada?.()||globalThis.panggilServer?btn('as-hp',ik('hp')+'Scan dari HP','','id="as-hpb"'):''}</div><p id="as-ket" class="scket" role="status" aria-live="assertive" hidden></p><div class="pvd" id="as-vid" hidden><video id="as-v" playsinline muted></video><i></i></div><div id="as-hp" hidden></div></div>`;
const ket=(t,k='')=>{const w=$('as-ket');if(w){w.hidden=!t;w.textContent=t;w.className='scket '+k}};
const hasil=s=>{const h=U.terima(s);ERP.bunyi?.(h[0]==='ok');if($('as-ket'))ket(h[1],h[0]);else ERP.pesan(h[1]);return h};
// kode yang sama dibaca lagi setelah lepas dari kamera; yang tidak dikenal baru ditegur kalau terus terlihat
function lihat(l){const t=Date.now();if(!$('as-v'))return ERP.kamera.stop();if(!l.length){asing='';return}if(l.includes(kode)&&t-kapan<1500){kapan=t;return}const s=l.find(U.kenal)||l[0];if(!U.kenal(s)){if(asing!==s){asing=s;sejak=t;return}if(t-sejak<700)return;sejak=t+4000}kode=s;kapan=t;hasil(s)}
const mati=()=>{ERP.kamera.stop();if($('as-vid')){$('as-vid').hidden=true;$('as-kam').innerHTML=ik('kamera')+'Pakai kamera'}};
aksi['as-kamera']=async b=>{if(ERP.kamera.nyala())return mati();const F=st.F;b.disabled=true;ERP.bunyi?.siap?.();$('as-vid').hidden=false;ket('Menyalakan kamera…');
  try{await ERP.kamera.mulai($('as-v'),lihat);if(st.F!==F)return ERP.kamera.stop();b.innerHTML=ik('kamera')+'Matikan kamera';ket('Arahkan ke barcode atau QR.')}
  catch(e){if(st.F!==F)return;mati();ket(e?.message==='lib'?'Pembaca barcode gagal dimuat. Periksa koneksi internet.':e?.name==='NotFoundError'?'Kamera tidak ditemukan di perangkat ini.':e?.name==='NotReadableError'?'Kamera sedang dipakai aplikasi lain.':'Kamera tidak diizinkan di browser ini. Izinkan kamera untuk halaman ini.','gg')}finally{if(b.isConnected)b.disabled=false}};
function gambar(){const w=$('as-hp'),b=$('as-hpb');if(!w||!U)return;const P=ERP.pindai.pc(U.n),s=ERP.pindai.keadaan(U.n);if(b)b.hidden=!!P;w.hidden=!P;if(!P)return;const c=[s,P.qr?1:0,P.galat].join('|');if(w.dataset.s===c&&w.innerHTML)return;w.dataset.s=c;const pt=btn('hp-putus','Putuskan','l');
  w.innerHTML=s==='ya'?`<p class="hpst">${pill('HP tersambung','hijau')}<span>Hasil scan di HP langsung masuk ke sini.</span>${pt}</p>`:s==='jauh'?`<p class="hpst">${pill('HP tidak aktif','kuning')}<span>Buka lagi halaman scan di HP. Kalau sudah tertutup, putuskan lalu sambungkan ulang.</span>${pt}</p>`
  :`<div class="hpqr"><div class="hpk">${P.qr||'<span class="mut">Membuat QR…</span>'}</div><div><b>Hubungkan HP</b><ol><li>Buka kamera HP, arahkan ke QR ini, lalu buka alamatnya.</li><li>Tekan Mulai scan di HP.</li></ol>${P.galat?`<p class="neg">${esc(P.galat)}</p>`:''}${btn('hp-putus','Batal','l')}</div></div>`}
aksi['as-hp']=()=>ERP.pindai.hubung(U.n);
ERP.alatScan={html,ket,gambar,tujuan(n,x){U={n,kenal:()=>true,...x};},daftar(){if(U)ERP.pindai.tujuan(U.n,{hidup:()=>location.hash===U.hash,siap:U.siap,terima:hasil,gambar})}};   // daftar dipanggil pindai.js, yang dimuat belakangan
}
