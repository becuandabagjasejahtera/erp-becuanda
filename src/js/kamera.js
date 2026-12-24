// Membaca barcode dan QR code dari kamera atau dari foto. Chrome Android punya pembaca bawaan; browser lain (iPhone, laptop) memakai pustaka zxing.
{
// pdf417: label Honda Genuine Parts. Pembaca bawaan yang tidak mengenalnya tidak dipakai
const LIB='https://cdn.jsdelivr.net/npm/barcode-detector@3.2.6/dist/iife/ponyfill.js', MAU=['code_128','qr_code','code_39','code_93','codabar','itf','ean_13','ean_8','upc_a','upc_e','data_matrix','pdf417'];
let janji=null, aliran=null, putar=0;
const muat=src=>new Promise((ok,g)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>g(Error('lib'));document.head.append(s)});
const pembaca=()=>janji??=(async()=>{const N=globalThis.BarcodeDetector;if(N)try{const ada=await N.getSupportedFormats();if(['code_128','qr_code','pdf417'].every(f=>ada.includes(f)))return new N({formats:MAU.filter(f=>ada.includes(f))})}catch{}
  await muat(LIB);return new globalThis.BarcodeDetectionAPI.BarcodeDetector({formats:MAU})})().catch(e=>{janji=null;throw e});
const teks=l=>[...new Set(l.map(x=>x.rawValue.trim()).filter(Boolean))];
const stop=()=>{putar++;aliran?.getTracks().forEach(t=>t.stop());aliran=null};
ERP.kamera={stop,nyala:()=>!!aliran,
  // baca(daftar teks) dipanggil untuk setiap gambar kamera, juga saat tidak ada barcode
  async mulai(video,baca){stop();const no=putar;if(!navigator.mediaDevices?.getUserMedia)throw Error('blokir');
    const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}});if(no!==putar){s.getTracks().forEach(t=>t.stop());return}
    aliran=s;video.srcObject=s;await video.play();const t=s.getVideoTracks()[0];try{if(t.getCapabilities?.().focusMode?.includes('continuous'))await t.applyConstraints({advanced:[{focusMode:'continuous'}]})}catch{}
    const D=await pembaca();(async()=>{while(no===putar){if(video.readyState>=2)try{const l=teks(await D.detect(video));if(no===putar)baca(l)}catch{}await new Promise(r=>setTimeout(r,120))}})()},
  senter(on){const t=aliran?.getVideoTracks()[0];return t?.getCapabilities?.().torch?t.applyConstraints({advanced:[{torch:on}]}).then(()=>true,()=>false):Promise.resolve(false)},
  bisaSenter:()=>!!aliran?.getVideoTracks()[0]?.getCapabilities?.().torch,
  async foto(file){const D=await pembaca(),b=await createImageBitmap(file);let l=teks(await D.detect(b));
    if(!l.length&&Math.max(b.width,b.height)>1600){const k=1600/Math.max(b.width,b.height),c=document.createElement('canvas');c.width=b.width*k;c.height=b.height*k;c.getContext('2d').drawImage(b,0,0,c.width,c.height);l=teks(await D.detect(c))}return l}};   // foto besar yang agak buram lebih mudah terbaca kalau dikecilkan
}
