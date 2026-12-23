// Dipakai di versi Apps Script: mengganti penyimpanan bawaan dengan Google Sheets (lihat apps-script/Code.gs).
(()=>{
const panggil=(f,...a)=>new Promise((ok,gagal)=>google.script.run.withSuccessHandler(ok).withFailureHandler(e=>gagal({code:'gsheet',pesan:String(e?.message||e).replace(/^(Exception|Error):\s*/,'')}))[f](...a));
const M={coa:'Coa',proses:'Proses',sub:'Sub',produk:'Produk',customer:'Customer',kodepos:'Kodepos'},data={},kapan={},dengar={};       // halaman -> akhiran nama fungsi muat/simpan di Code.gs
const potret=()=>({exists:true,data:()=>({}),metadata:{fromCache:false}});
const terima=async(k,s)=>{data[k]=JSON.parse(s);kapan[k]=Date.now();if(k==='proses'||k==='sub'){if(k==='sub')await ERP.halaman.sub.muat();data.produk=JSON.parse(await panggil('muatProduk'));kapan.produk=Date.now();await ERP.halaman.produk.muat()}await ERP.halaman[k].muat();(dengar[k]||[]).forEach(f=>f(potret()))};
const asli=globalThis.fetch;globalThis.fetch=async(u,...x)=>{const k=/^data\/(\w+)\.json$/.exec(u)?.[1];if(!M[k])return asli(u,...x);if(!data[k]){data[k]=JSON.parse(await panggil('muat'+M[k]));kapan[k]=Date.now()}return{ok:true,json:async()=>data[k]}};
const dok=p=>{const k=p.split('/')[1],tulis=async isi=>terima(k,await panggil('simpan'+M[k],JSON.stringify(isi)));return{get:async()=>potret(),onSnapshot:f=>{(dengar[k]??=[]).push(f);setTimeout(()=>f(potret()),0)},update:tulis,set:tulis}};
const unduh={async save({filename,data}){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),9e3)}};
globalThis.claude={use:async k=>k==='db'?{doc:dok}:k==='downloads'?unduh:null};
// kembali ke tab ini: ambil perubahan yang diketik langsung di sheet
addEventListener('focus',async()=>{const k=M[location.hash.slice(1)]?location.hash.slice(1):'coa',buka=()=>document.getElementById('dlg').open;if(!data[k]||Date.now()-kapan[k]<20000||buka())return;kapan[k]=Date.now();try{const s=await panggil('muat'+M[k]);if(!buka())await terima(k,s)}catch{}});
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a){e.preventDefault();location.hash=a.getAttribute('href')}});
})();
