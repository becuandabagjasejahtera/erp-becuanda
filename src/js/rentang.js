// Rentang tanggal dari dan sampai, dipakai di dashboard dan semua daftar transaksi.
// Setiap halaman menyimpan pilihannya di ui.a (dari) dan ui.z (sampai), yyyy-mm-dd; kosong berarti tidak dibatasi.
{
const{$,esc,ik,render,keTgl,dariTgl,garisTgl}=ERP;
const BLN=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'], dua=n=>String(n).padStart(2,'0');
const kini=()=>{const d=new Date();return`${d.getFullYear()}-${dua(d.getMonth()+1)}-${dua(d.getDate())}`}, geser=(t,n)=>{const d=new Date(t+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}, jarak=(a,z)=>Math.round((Date.parse(z)-Date.parse(a))/864e5)+1;
const bulan=t=>{const y=+t.slice(0,4),b=+t.slice(5,7);return{a:`${y}-${dua(b)}-01`,z:`${y}-${dua(b)}-${dua(new Date(y,b,0).getDate())}`}}, bulanLalu=t=>bulan(geser(bulan(t).a,-1)), tahun=t=>({a:t.slice(0,4)+'-01-01',z:t.slice(0,4)+'-12-31'});
const CEPAT={hari:['Hari ini',()=>({a:kini(),z:kini()})],kemarin:['Kemarin',()=>({a:geser(kini(),-1),z:geser(kini(),-1)})],h7:['7 hari terakhir',()=>({a:geser(kini(),-6),z:kini()})],h30:['30 hari terakhir',()=>({a:geser(kini(),-29),z:kini()})],bulan:['Bulan ini',()=>bulan(kini())],lalu:['Bulan lalu',()=>bulanLalu(kini())],tahun:['Tahun ini',()=>tahun(kini())],semua:['Semua tanggal',()=>({a:'',z:''})]};
const sama=(u,r)=>u.a===r.a&&u.z===r.z, daftar={};
const kotak=(id,k,u,l)=>`<span class="tglx"><input id="rt-${id}-${k}" data-rt="${id}" data-k="${k}" inputmode="numeric" autocomplete="off" maxlength="10" placeholder="dd/mm/yyyy" aria-label="${l}" value="${keTgl(u[k])}"><input type="date" id="rk-${id}-${k}" data-rk="${id}" data-k="${k}" tabindex="-1" aria-label="${l}, pilih dari kalender" value="${u[k]}">${ik('kalender')}</span>`;
const pilih=(id,u,saat)=>{daftar[id]={u,saat};const c=Object.keys(CEPAT).find(k=>sama(u,CEPAT[k][1]()));return `<div class="rtg" role="group" aria-label="Rentang tanggal"><select id="rc-${id}" data-rc="${id}" aria-label="Pilihan tanggal">${c?'':'<option value="" selected>Pilih tanggal</option>'}${Object.entries(CEPAT).map(([k,[n]])=>`<option value="${k}" ${k===c?'selected':''}>${n}</option>`).join('')}</select>${kotak(id,'a',u,'Dari tanggal')}<span class="mut">sampai</span>${kotak(id,'z',u,'Sampai tanggal')}</div>`};
const terapkan=(id,r)=>{const{u,saat}=daftar[id];if(sama(u,{...u,...r}))return;Object.assign(u,r);if('hlm'in u)u.hlm=0;ERP.ulangAnim();saat?saat():render()};
// kalau tanggal awal melewati tanggal akhir, yang satunya ikut digeser
const isi=(id,k,v)=>{const u=daftar[id].u,r={[k]:v};if(v&&k==='a'&&u.z&&v>u.z)r.z=v;if(v&&k==='z'&&u.a&&v<u.a)r.a=v;terapkan(id,r)};
document.addEventListener('input',e=>{const t=e.target;if(!t.dataset?.rt)return;garisTgl(t,e);t.classList.remove('slh');const v=t.value.length===10?dariTgl(t.value):'';if(v)isi(t.dataset.rt,t.dataset.k,v)});
document.addEventListener('change',e=>{const t=e.target,d=t.dataset||{};if(d.rc){if(t.value)terapkan(d.rc,CEPAT[t.value][1]())}else if(d.rk)isi(d.rk,d.k,t.value);else if(d.rt){const s=t.value.trim(),v=dariTgl(s);if(s&&!v)t.classList.add('slh');else isi(d.rt,d.k,v)}});
const nama=(u)=>{const{a,z}=u;if(!a&&!z)return'semua tanggal';if(a&&z){if(a===z)return keTgl(a);if(sama(u,bulan(a)))return`${BLN[+a.slice(5,7)-1]} ${a.slice(0,4)}`;if(sama(u,tahun(a)))return`tahun ${a.slice(0,4)}`;return`${keTgl(a)} sampai ${keTgl(z)}`}return a?`sejak ${keTgl(a)}`:`sampai ${keTgl(z)}`};
// periode sebelumnya yang sama panjang, untuk perbandingan
const sebelum=({a,z})=>{if(!a||!z)return null;const u={a,z};if(sama(u,bulan(a)))return bulanLalu(a);if(sama(u,tahun(a)))return tahun(String(a.slice(0,4)-1));const n=jarak(a,z);return{a:geser(a,-n),z:geser(a,-1)}};
const kena=(u,t)=>(!u.a||t>=u.a)&&(!u.z||t<=u.z);
// potongan waktu untuk grafik dan laporan: harian, bulanan, atau tahunan menurut panjangnya
const kolom=(u,T=[],paksa)=>{const ada=T.filter(Boolean).sort(),a=u.a||ada[0]||bulan(kini()).a,z=u.z||[ada.at(-1)||kini(),kini()].sort().at(-1);let n=jarak(a,z)<=62?10:jarak(a,z)<=1100?7:4;if(paksa&&n===10)n=7;const H=[];let t=a;const satuBulan=a.slice(0,7)===z.slice(0,7),satuTahun=a.slice(0,4)===z.slice(0,4);
  while(t<=z&&H.length<400){const y=t.slice(0,4),b=+t.slice(5,7),k=t.slice(0,n),akhir=n===10?t:n===7?bulan(t).z:y+'-12-31',h=+t.slice(8);H.push({k,a:t,z:akhir<z?akhir:z,s:n===10?satuBulan?String(h):`${h}/${b}`:n===7?BLN[b-1].slice(0,3)+(satuTahun?'':' '+y.slice(2)):y,n:n===10?keTgl(t):n===7?`${BLN[b-1]} ${y}`:'Tahun '+y});t=geser(akhir,1)}return H};
ERP.rentang={geser,pilih,satu:(id,u,l,isi)=>{daftar[id]={u};return kotak(id,'z',{z:isi},l)},nama,Nama:u=>{const s=nama(u);return s[0].toUpperCase()+s.slice(1)},dalam:u=>x=>kena(u,x.tanggal),kena,sebelum,kolom,bulan,tahun,jarak,bulanIni:()=>bulan(kini()),awal:()=>tahun(kini()),berkas:u=>!u.a&&!u.z?'semua':[u.a||'awal',u.z||'sekarang'].join('_sd_')};
}
