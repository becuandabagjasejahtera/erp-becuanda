// Membaca barcode dan QR code dari kamera atau dari foto. Chrome Android punya pembaca bawaan; browser lain (iPhone, laptop) memakai pustaka zxing.
{
// pdf417: label Honda Genuine Parts. Pembaca bawaan yang tidak mengenalnya tidak dipakai
const LIB='https://cdn.jsdelivr.net/npm/barcode-detector@3.2.6/dist/iife/ponyfill.js', MAU=['code_128','qr_code','code_39','code_93','codabar','itf','ean_13','ean_8','upc_a','upc_e','data_matrix','pdf417'];
let janji=null, aliran=null, putar=0;
const muat=src=>new Promise((ok,g)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>g(Error('lib'));document.head.append(s)});
const pembaca=()=>janji??=(async()=>{const N=globalThis.BarcodeDetector;if(N)try{const ada=await N.getSupportedFormats();if(['code_128','qr_code','pdf417'].every(f=>ada.includes(f)))return new N({formats:MAU.filter(f=>ada.includes(f))})}catch{}
  await muat(LIB);return new globalThis.BarcodeDetectionAPI.BarcodeDetector({formats:MAU})})().catch(e=>{janji=null;throw e});
// Pembacaan ulang kalau gambar utuh tidak terbaca. Label Honda (PDF417) gagal terbaca kalau miring 6 derajat atau kecil, jadi bagian tengah gambar diperbesar, diputar sedikit, dan ditajamkan bergantian. Hanya format yang punya angka pemeriksa supaya tidak salah baca
let janji2=null;const pembaca2=()=>janji2??=muat2().then(()=>new globalThis.BarcodeDetectionAPI.BarcodeDetector({formats:['pdf417','code_128','qr_code','data_matrix']})).catch(e=>{janji2=null;throw e});
const muat2=()=>globalThis.BarcodeDetectionAPI?Promise.resolve():muat(LIB);
const CARA=[[0,1.6,0],[6,1.6,0],[-6,1.6,0],[0,2,1],[11,1.6,0],[-11,1.6,0],[0,1,1]];let kanvas=null;
function potong(g,W,H,[putaran,k,kontras],utuh){const c=kanvas??=document.createElement('canvas'),w=utuh?W:W>H?W*.6:W*.8,h=utuh?H:W>H?H*.8:H*.42,s=Math.min(k,1800/w,1800/h);c.width=w*s;c.height=h*s;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#888';x.fillRect(0,0,c.width,c.height);x.filter=kontras?'blur(.6px) grayscale(1) contrast(2)':'blur(.6px)';x.translate(c.width/2,c.height/2);x.rotate(putaran*Math.PI/180);x.drawImage(g,(W-w)/2,(H-h)/2,w,h,-c.width/2,-c.height/2,c.width,c.height);return c}
const teks=l=>[...new Set(l.map(x=>x.rawValue.trim()).filter(Boolean))];
const stop=()=>{putar++;aliran?.getTracks().forEach(t=>t.stop());aliran=null};
ERP.kamera={stop,nyala:()=>!!aliran,
  // baca(daftar teks) dipanggil untuk setiap gambar kamera, juga saat tidak ada barcode. Hasil baca ulang dianggap masih terlihat selama 2 detik supaya satu barang tidak terhitung dua kali saat pembacaannya putus-putus. sulit() dipanggil kalau beberapa detik belum ada yang terbaca
  async mulai(video,baca,sulit){stop();const no=putar;if(!navigator.mediaDevices?.getUserMedia)throw Error('blokir');
    const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}});if(no!==putar){s.getTracks().forEach(t=>t.stop());return}
    aliran=s;video.srcObject=s;await video.play();const t=s.getVideoTracks()[0];try{if(t.getCapabilities?.().focusMode?.includes('continuous'))await t.applyConstraints({advanced:[{focusMode:'continuous'}]})}catch{}
    const D=await pembaca();(async()=>{let n=0,akhir=Date.now(),ulang=[],kapan=0;while(no===putar){if(video.readyState>=2){let l=[];try{l=teks(await D.detect(video))}catch{}if(l.length)ulang=[];else if(ulang.length||Date.now()-akhir>500)try{const E=await pembaca2();l=teks(await E.detect(potong(video,video.videoWidth,video.videoHeight,CARA[n%CARA.length])));if(l.length){ulang=l;kapan=Date.now()}else{n++;if(ulang.length&&Date.now()-kapan<2000)l=ulang;else ulang=[]}}catch{}if(no!==putar)return;baca(l);if(l.length)akhir=Date.now();else if(sulit&&Date.now()-akhir>7000){akhir=Date.now()-600;sulit()}}await new Promise(r=>setTimeout(r,120))}})()},
  senter(on){const t=aliran?.getVideoTracks()[0];return t?.getCapabilities?.().torch?t.applyConstraints({advanced:[{torch:on}]}).then(()=>true,()=>false):Promise.resolve(false)},
  // barcode kecil: kamera diperbesar supaya HP bisa agak jauh. Terlalu dekat membuat gambarnya tidak fokus
  bisaBesar:()=>(aliran?.getVideoTracks()[0]?.getCapabilities?.().zoom?.max||1)>=1.8,
  async besar(on){const t=aliran?.getVideoTracks()[0],z=t?.getCapabilities?.().zoom;if(!z)return false;return t.applyConstraints({advanced:[{zoom:on?Math.min(2.5,z.max):Math.max(1,z.min)}]}).then(()=>true,()=>false)},
  // tombol Perbesar di layar kamera mana pun: menyala sendiri kalau beberapa detik belum terbaca
  async bantu(b,ket){const c='Belum terbaca. ';if(b&&!b.hidden&&b.getAttribute('aria-pressed')!=='true'&&await ERP.kamera.besar(true)){b.setAttribute('aria-pressed',true);return ket(c+'Kamera diperbesar. Jauhkan HP sampai tulisan di label terlihat tajam.')}ket(c+'Jauhkan atau dekatkan HP sampai garis barcode terlihat tajam dan lurus, atau ketik kodenya.')},
  bisaSenter:()=>!!aliran?.getVideoTracks()[0]?.getCapabilities?.().torch,
  async foto(file){const D=await pembaca(),b=await createImageBitmap(file);let l=teks(await D.detect(b));
    if(!l.length&&Math.max(b.width,b.height)>1600){const k=1600/Math.max(b.width,b.height),c=document.createElement('canvas');c.width=b.width*k;c.height=b.height*k;c.getContext('2d').drawImage(b,0,0,c.width,c.height);l=teks(await D.detect(c))}if(!l.length){const E=await pembaca2();for(const v of CARA){const m=1600/Math.max(b.width,b.height);l=teks(await E.detect(potong(b,b.width,b.height,[v[0],m,v[2]],true)));if(l.length)break;l=teks(await E.detect(potong(b,b.width,b.height,v)));if(l.length)break}}return l}};   // foto besar yang agak buram lebih mudah terbaca kalau dikecilkan
}
