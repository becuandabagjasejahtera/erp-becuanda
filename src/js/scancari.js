// Tombol scan di setiap kotak cari dan isian nomor atau barang. Hasil scan dimasukkan ke isiannya, sama seperti mengetik.
// Form yang sudah punya alat scan sendiri (Pesanan, Laporan Produksi, Kirim ke Gudang, Pindah Gudang) tidak ditambah lagi.
{
const{$,esc,ik,btn,aksi,st}=ERP;
const CARI=['q-al','q-br','q-bm','q-st','q-bk','q-rt','q-mp','q-mt','q-pg','q-po','q-pr','q-pd','q-sp','q-kbt','q-lp','q-kg','q-pn','q-op','q-se','q-so','q-sopr','q-tg','q-um','q-jr','q-as','q-an'],ISI=/^(i-(order|brg|asal|po|pd)|(bb|sb)-\d+)$/;
const tombol=e=>`<button type="button" class="scb" data-a="sc-cari" data-k="${e.id}" title="Scan barcode" aria-label="Scan barcode">${ik('kamera')}</button>`;
function pasang(){for(const e of document.querySelectorAll('main input[type=search]'))if(CARI.includes(e.id)&&e.nextElementSibling?.dataset?.a!=='sc-cari')e.insertAdjacentHTML('afterend',tombol(e));
  const d=$('dlg');if(!d?.open||d.querySelector('.alsc'))return;for(const e of d.querySelectorAll('input[id]')){if(!ISI.test(e.id)||e.disabled||e.parentElement.classList.contains('scw'))continue;const fokus=document.activeElement===e,w=document.createElement('span');w.className='scw';e.replaceWith(w);w.append(e);w.insertAdjacentHTML('beforeend',tombol(e));if(fokus)e.focus()}}
let antre=false;const nanti=()=>{if(antre)return;antre=true;queueMicrotask(()=>{antre=false;pasang()})};
let D=null,kunci='',kapan=0;
const buka=()=>!!D?.open;
function tampil(id){if(!D){D=document.createElement('dialog');D.id='scd';D.setAttribute('aria-labelledby','scd-j');document.body.append(D);D.addEventListener('close',()=>{ERP.kamera.stop();D.innerHTML='';const e=$(kunci);if(e&&!hasil)e.focus()});D.addEventListener('click',e=>{if(e.target===D)D.close()})}
  kunci=id;hasil=false;kapan=Date.now();D.innerHTML=`<div class="kepala"><h2 id="scd-j">Scan barcode</h2><button type="button" class="bulat" data-a="sc-tutup" aria-label="Tutup">×</button></div><p class="mut ket">Barcode No SO, FG, PO, surat jalan, atau label barang.</p>${ERP.alatScan.html('cari')}<label class="f">Atau pakai alat scan USB, atau ketik kodenya<span class="scw"><input id="scd-i" autocomplete="off" spellcheck="false" enterkeyhint="go">${btn('sc-pakai','Pakai','u')}</span></label>`;D.showModal();ERP.alatScan.gambar();if(ERP.pindai?.pc?.('cari'))ERP.pindai.putar();$('scd-i').focus()}
let hasil=false;
const isi=s=>{kapan=Date.now();s=String(s).trim();const e=$(kunci);if(!s||!e)return['gg','Isiannya sudah tertutup. Buka lagi, lalu scan ulang.'];hasil=true;if(buka())D.close();e.focus();e.value=s;e.dispatchEvent(new Event('input',{bubbles:true}));const y=$(kunci);if(y&&y.type!=='search'&&y.value){y.dispatchEvent(new Event('change',{bubbles:true}));const z=$(kunci);if(z?.value)z.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))}return['ok',`${s} terbaca.`]};
aksi['sc-cari']=b=>tampil(b.dataset.k);aksi['sc-tutup']=()=>D.close();aksi['sc-pakai']=()=>isi($('scd-i').value);
document.addEventListener('keydown',e=>{if(e.target.id==='scd-i'&&e.key==='Enter'){e.preventDefault();isi(e.target.value)}});
// HP tetap tersambung 3 menit setelah scan terakhir, jadi scan berikutnya masuk ke isian yang sama tanpa menekan tombolnya lagi
ERP.alatScan.tujuan('cari',{hidup:()=>buka()||Date.now()-kapan<180000,siap:()=>buka()||!!$(kunci),terima:isi,kenal:()=>true});
new MutationObserver(nanti).observe(document.body,{childList:true,subtree:true});
}
