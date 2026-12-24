// Bahasa tampilan dan tema di perangkat ini. Kode halaman tetap menulis bahasa Indonesia; tulisan yang tampil diganti di layar
// menurut en.json ("¤" = bagian yang berubah). Yang disimpan ke Google Sheets, isi kolom, cetakan, dan CSV tidak ikut diganti.
{
const{st,halaman}=ERP,ALAMAT='https://becuandabagjasejahtera.github.io/erp-becuanda/en.json';
const baca=k=>{try{return localStorage.getItem('erp-'+k)||''}catch{return''}}, tulis=(k,v)=>{try{v?localStorage.setItem('erp-'+k,v):localStorage.removeItem('erp-'+k)}catch{}};
const tema=t=>{const r=document.documentElement;t?r.dataset.theme=t:delete r.dataset.theme};tema(baca('tema'));
const BL={Januari:'January',Februari:'February',Maret:'March',April:'April',Mei:'May',Juni:'June',Juli:'July',Agustus:'August',September:'September',Oktober:'October',November:'November',Desember:'December',Jan:'Jan',Feb:'Feb',Mar:'Mar',Apr:'Apr',Jun:'Jun',Jul:'Jul',Agu:'Aug',Agt:'Aug',Sep:'Sep',Okt:'Oct',Nov:'Nov',Des:'Dec'},HR={Minggu:'Sunday',Senin:'Monday',Selasa:'Tuesday',Rabu:'Wednesday',Kamis:'Thursday',Jumat:'Friday',Sabtu:'Saturday'};
const B1=Object.keys(BL).join('|'),TGL=new RegExp(`^(?:(?:${Object.keys(HR).join('|')}), )?(?:\\d{1,2} )?(?:${B1})(?: \\d{2,4})?$`),SATU={jt:'mn',rb:'k',M:'bn',T:'tn'};
let K=null,POLA=new Map(),ingat=new Map(),akun=null,versi=-1;
const kata=s=>s.match(/[A-Za-z]{2,}/g)||[], aman=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function pasang(d){K=new Map(Object.entries(d));POLA=new Map();ingat=new Map();
  for(const[k,v]of K){if(!k.includes('¤'))continue;const w=kata(k).sort((a,b)=>b.length-a.length)[0];if(!w)continue;let i=0;const p=k.split('¤'),x={re:new RegExp('^'+p.map(aman).join('([^]*?)')+'$'),v:/¤\d/.test(v)?v:v.replace(/¤/g,()=>'¤'+ ++i),n:k.replace(/[^A-Za-z]/g,'').length,j:p.length,kt:kata(k).length};POLA.set(w,[...(POLA.get(w)||[]),x])}
  for(const l of POLA.values())l.sort((a,b)=>b.n-a.n||a.j-b.j)}
// nama akun di COA tetap seperti yang ditulis pengguna
const namaAkun=s=>{if(versi!==st.versi){versi=st.versi;try{akun=new Set((halaman.coa?.akunSub?.()||[]).map(a=>a.nama));for(const n of halaman.coa?.namaSemua?.()||[])akun.add(n)}catch{akun=null}}return!!akun?.has(s)};
const kecil=s=>s[0]?.toUpperCase()+s.slice(1);
const DATA='td,option,.ddb,.op,.dga li';
function pasti(s){let v=K.get(s);if(v!==undefined)return v;const b=kecil(s);if(b!==s&&(v=K.get(b))!==undefined)return/^[A-Z][a-z]/.test(v)?v[0].toLowerCase()+v.slice(1):v;
  if(/ ×$/.test(s)){const x=inti(s.slice(0,-2));return x&&x+' ×'}
  if(/^[A-Z][a-z]{2}\*$/.test(s))return BL[s.slice(0,3)]&&BL[s.slice(0,3)]+'*';
  if(TGL.test(s)||/^(\d{1,2} )?[a-z]+( \d{4})?$/.test(s)&&TGL.test(s.replace(/[a-z]+/,kecil)))return s.replace(/[A-Za-z]+/g,w=>BL[w]||HR[w]||BL[kecil(w)]||w);
  if(/^[-+(]*(Rp)?[-\d.,]+ (jt|rb|M|T)\)?$/.test(s))return s.replace(/(jt|rb|M|T)(\)?)$/,(_,a,z)=>SATU[a]+z)}
const dikenal=s=>!s||/\d/.test(s)||!/[A-Za-z]{2}/.test(s)||pasti(s)!==undefined;
function cocok(s,longgar){const L=new Set;for(const w of kata(s))for(const x of POLA.get(w)||[])L.add(x);
  for(const x of[...L].sort((a,b)=>b.n-a.n||a.j-b.j)){const m=x.re.exec(s);if(!m)continue;const c=m.slice(1);if(!longgar&&(x.kt<3||x.n<14)&&!c.every(y=>dikenal(y.trim())))continue;return x.v.replace(/¤(\d+)/g,(_,i)=>dalam(c[i-1]))}}
function dalam(s){const m=/^(\s*)([^]*?)(\s*)$/.exec(s);return m[1]+(inti(m[2])??m[2])+m[3]}
function inti(s,longgar){if(!s||!/[A-Za-z]{2}/.test(s)||/^[\w.-]+ \| /.test(s))return;const kn=longgar?'\u0001'+s:s;if(ingat.has(kn))return ingat.get(kn);let v=pasti(s)??cocok(s,longgar);
  if(v===undefined)for(const p of[/((?<=[.!?…]) )/,/(, )/,/( [·–] )/,/( dan )/,/(: )/]){const a=s.split(p);if(a.length<3)continue;const h=a.map((x,i)=>i%2?(x===' dan '?' and ':x):inti(x,longgar)),k=a.filter((x,i)=>!(i%2));const kena=h.filter((x,i)=>!(i%2)&&x!==undefined).length;if(p.source.startsWith('((')||longgar&&!p.source.includes('dan')?kena:kena&&k.every(dikenal2)){v=a.map((x,i)=>h[i]??x).join('');break}}
  if(ingat.size>20000)ingat.clear();if(v)v=v.replace(/(^|[ (>])1 ((?:[a-z-]+ )?)(order|item|invoice|day|PO|PR|variant|account|transaction|product|customer|vendor|receipt|request|shipment|movement|month|row|label|model|process)(?:e?s)\b/g,'$11 $2$3');ingat.set(kn,v);return v}
const dikenal2=s=>dikenal(s)||inti(s)!==undefined;
const LEWAT='#fk-p,#ctk,#lb-prv,#ctk-p,#ctk-s,.logo.merek,.gbl,[translate=no],textarea,style,script';
const hasil=new WeakMap(), ATR=['placeholder','title','aria-label'], hAtr=new WeakMap();
const rapi=s=>s.replace(/\s+/g,' ');
function teks(n){const d=n.data;if(hasil.get(n)===d||!/[A-Za-z]{2}/.test(d))return;const p=n.parentElement;if(!p||p.closest(LEWAT))return;
  if(p.tagName==='OPTION'&&!p.hasAttribute('value'))p.setAttribute('value',p.value);   // yang tersimpan tetap tulisan aslinya
  const m=/^(\s*)([^]*?)(\s*)$/.exec(d),s=rapi(m[2]);if(namaAkun(s)&&p.closest(DATA))return;const e=p.closest('[data-a]'),v=(e&&K.get(s+'@'+e.dataset.a))??(p.closest('#gerbang')?K.get(s+'@gb'):undefined)??inti(s,p.tagName!=='OPTION'&&!!p.closest('button:not(.nmb,.op,.ddb),h1,h2,h3,label,th,legend,#toast,#sapa,.salah,.mut'));if(v===undefined||v===s)return;const x=m[1]+v+m[3];hasil.set(n,x);n.data=x}
function atribut(e){for(const a of ATR){const d=e.getAttribute(a);if(!d||hAtr.get(e)?.[a]===d)continue;const v=inti(rapi(d),true);if(v===undefined||v===d)continue;hAtr.set(e,{...hAtr.get(e),[a]:v});e.setAttribute(a,v)}}
function semua(r){if(r.nodeType===3)return teks(r);if(r.nodeType!==1||r.closest(LEWAT))return;const w=document.createTreeWalker(r,5);for(let n=r;n;n=w.nextNode())n.nodeType===3?teks(n):atribut(n)}
let mata=null;const amati=()=>{if(mata)return;document.documentElement.lang='en';mata=new MutationObserver(l=>{for(const m of l)if(m.type==='childList')m.addedNodes.forEach(semua);else if(m.type==='characterData')teks(m.target);else atribut(m.target)});mata.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATR})};
let jalan=false;
async function nyala(){if(jalan)return;jalan=true;const mulai=t=>{pasang(JSON.parse(t));semua(document.body);amati()};let lama=baca('kamus-en');if(lama)try{mulai(lama)}catch{lama=''}
  try{const r=await fetch(ALAMAT);if(!r.ok)throw 0;const t=await r.text();if(t!==lama){mulai(t);tulis('kamus-en',t)}}catch{if(!lama)jalan=false}}
// pilihan sendiri didahulukan, lalu bawaan perusahaan
const kini=()=>baca('bahasa')||baca('bahasa-pt')||'id';
ERP.bahasa={kini,baca,tulis,tema,pasang(b){tulis('bahasa',b);location.reload()},perusahaan(b){tulis('bahasa-pt',b==='en'?'en':'');if(kini()==='en')nyala()},uji:s=>inti(s)};
if(kini()==='en')nyala();
}
