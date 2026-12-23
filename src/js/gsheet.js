// Dipakai di versi Apps Script: mengganti penyimpanan bawaan dengan Google Sheets (lihat apps-script/Code.gs).
(()=>{
const panggil=(f,...a)=>new Promise((ok,gagal)=>google.script.run.withSuccessHandler(ok).withFailureHandler(e=>gagal({code:'gsheet',pesan:String(e?.message||e).replace(/^(Exception|Error):\s*/,'')}))[f](...a));
let data=null,kapan=0,dengar=[];const potret=()=>({exists:true,data:()=>({}),metadata:{fromCache:false}});
const terima=async s=>{data=JSON.parse(s);kapan=Date.now();await ERP.halaman.coa.muat();dengar.forEach(f=>f(potret()))};
const asli=globalThis.fetch;globalThis.fetch=async(u,...x)=>u==='data/coa.json'?(data||(data=JSON.parse(await panggil('muatCoa')),kapan=Date.now()),{ok:true,json:async()=>data}):asli(u,...x);
const dok={get:async()=>potret(),onSnapshot:f=>{dengar.push(f);setTimeout(()=>f(potret()),0)},async update(isi){await terima(await panggil('simpanCoa',JSON.stringify(isi)))}};dok.set=dok.update;
const unduh={async save({filename,data}){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),9e3)}};
globalThis.claude={use:async k=>k==='db'?{doc:()=>dok}:k==='downloads'?unduh:null};
// kembali ke tab ini: ambil perubahan yang diketik langsung di sheet
addEventListener('focus',async()=>{if(!data||Date.now()-kapan<20000||document.getElementById('dlg').open)return;kapan=Date.now();try{const s=await panggil('muatCoa');if(!document.getElementById('dlg').open)await terima(s)}catch{}});
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a){e.preventDefault();location.hash=a.getAttribute('href')}});
})();
