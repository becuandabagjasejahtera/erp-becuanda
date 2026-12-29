// Pembaca mutasi rekening untuk semua bank. Tidak menghafal bentuk tiap bank: kolomnya dikenali dari judul dan letak angkanya,
// lalu hasilnya dibuktikan dengan total di file atau dengan saldo berjalan. Yang tidak terbukti ditandai, bukan didiamkan.
(()=>{
const r2=n=>Math.round(n*100)/100, rapi=s=>String(s??'').replace(/\s+/g,' ').trim();
const BLN={jan:1,feb:2,peb:2,mar:3,apr:4,mei:5,may:5,jun:6,jul:7,agu:8,ags:8,aug:8,agt:8,sep:9,okt:10,oct:10,nov:11,nop:11,des:12,dec:12};
// jenis kolom dari judulnya, bahasa Indonesia atau Inggris
const JK=s=>{const t=rapi(s).toLowerCase().replace(/_/g,' ').replace(/\((idr|rp\.?|rupiah|in idr)\)|\bidr\b|\brp\b/g,' ').replace(/[().:*'"]/g,' ').replace(/\s+/g,' ').trim();if(!t||t.length>45)return'';
  if(/^(db ?\/ ?cr|cr ?\/ ?db|db ?\/ ?kr|d ?\/ ?k|k ?\/ ?d|d ?\/ ?c|c ?\/ ?d|dr ?\/ ?cr|cr ?\/ ?dr|dbcr|dc|dk|tipe|type|tipe mutasi|jenis mutasi|debit credit indicator)$/.test(t))return'dk';
  if(/saldo|balance/.test(t))return/awal|opening|initial|beginning|previous/.test(t)?'':'saldo';
  const k=/\bdeb[ie]t\b|^dr$|\bkeluar\b|outgoing|withdraw|penarikan|pengeluaran|money out/.test(t),m=/\bkredit\b|\bcredit\b|^cr$|\bmasuk\b|incoming|deposit|penyetoran|pemasukan|money in/.test(t);if(k&&m)return'jumlah';if(k)return'keluar';if(m)return'masuk';
  if(/^(jumlah|mutasi|nominal|amount|nilai|total)( transaksi| transaction| mutasi| amount|\/amount)?$|^transaction amount$|^nominal ?\/ ?amount$|^jumlah ?\/ ?amount$/.test(t))return'jumlah';
  if(/valuta|value date|effective|efektif/.test(t))return'valuta';
  if(/^(no|nomor|number)$/.test(t))return'no';
  if(/tanggal|\btgl\b|\bdate\b|^waktu|^posting$/.test(t))return'tanggal';
  if(/cabang|\bcab\b|branch|teller|\bcbg\b|user id|journal|jurnal|referen|\bref\b|chq|cheque|\bcek\b|kode|\bcode\b|^no |^id\b/.test(t))return'lain';
  if(/^(jenis|tipe|type|kategori|category)/.test(t))return'jenis';
  if(/keterangan|uraian|desk|description|remark|rincian|detail|berita|narasi|narrative|catatan|notes?\b|^transaksi$|^transaction$|aktivitas|sumber|tujuan|source|destination|penerima|pengirim/.test(t))return'ket';return''};
const UANG=/^[+-]?(?:rp\.?|idr)?[+-]?\(?(?:\d{1,3}(?:([.,])\d{3})(?:\1\d{3})*(?:[.,]\d{1,2})?|\d+[.,]\d{2})\)?-?$/i, KECIL=/^[+-]?(?:rp\.?|idr)?[+-]?\d{1,3}$/i;
const nilai=s=>{let t=String(s).replace(/rp\.?|idr|[\s+()-]/gi,'');const a=/[.,](\d{1,2})$/.exec(t);if(a)t=t.slice(0,-a[0].length);t=t.replace(/[.,]/g,'');return r2(+(t+(a?'.'+a[1]:'')))};
const TANDA=/^(db|dr|d|debit|debet|keluar|out)\.?$/i, TANDAM=/^(cr|kr|k|c|kredit|credit|masuk|in)\.?$/i;
const arah=s=>TANDA.test(rapi(s))?-1:TANDAM.test(rapi(s))?1:0;
// tanggal di awal teks: {t:'yyyy-mm-dd'} atau {hb:[hari,bulan]} kalau tahunnya tidak ditulis, ditambah panjang teks yang terpakai
const HB=(y,b,h)=>{const d=new Date(Date.UTC(y,b-1,h));return d.getUTCMonth()===b-1&&d.getUTCDate()===h?d.toISOString().slice(0,10):''};
function tanggal(s){let m,y,b,h;if(m=/^(20\d{2})[-\/.](\d{1,2})[-\/.](\d{1,2})(?!\d)/.exec(s))[,y,b,h]=m;else if(m=/^(\d{1,2})([-\/.])(\d{1,2})\2(20\d{2}|\d{2})(?!\d{1,2}(?:\D|$))/.exec(s)){h=m[1];b=m[3];y=m[4]}
  else if(m=/^(\d{1,2})[ \/.-]?([a-z]{3})[a-z]*[ \/.,'-]*(20\d{2}|\d{2})(?![\d:.,])/i.exec(s)){[,h,b,y]=m;b=BLN[b.toLowerCase()]}
  else if(m=/^([a-z]{3})[a-z]* (\d{1,2}),? (20\d{2})\b/i.exec(s)){[,b,h,y]=m;b=BLN[b.toLowerCase()]}
  else if((m=/^(\d{1,2})\/(\d{1,2})(?![\d\/.,])/.exec(s))||(m=/^(\d{1,2})[ -]([a-z]{3,9})\b/i.exec(s))){h=+m[1];b=/\d/.test(m[2])?+m[2]:BLN[m[2].slice(0,3).toLowerCase()];return b>=1&&b<=12&&h>=1&&h<=31?{hb:[h,b],n:m[0].length}:null}else return null;
  if(!b)return null;if(String(y).length===2)y='20'+y;const t=HB(+y,+b,+h);return t?{t,n:m[0].length}:null}
const bubuhTahun=([h,b],teks,hari)=>{const u=[...new Set([...String(teks).matchAll(/\b(20\d{2})\b/g)].map(m=>+m[1]))].sort((a,b)=>b-a),k=u.length?[...u,u.at(-1)-1]:[+hari.slice(0,4),hari.slice(0,4)-1];for(const y of k){const t=HB(y,b,h);if(t&&t<=hari)return t}return''};

// ---- PDF: potongan teks {x,y,w,h,s} per halaman, lebar halaman disamakan 595 ----
function baris(I){const L=[];for(const o of[...I].filter(o=>String(o.s).trim()).sort((a,b)=>b.y-a.y||a.x-b.x)){const l=L.findLast(l=>Math.abs(l.y-o.y)<=2.5);l?l.o.push(o):L.push({y:o.y,o:[o]})}
  // huruf yang ditulis terpisah disatukan, lalu dipecah per kata
  for(const l of L){l.o.sort((a,b)=>a.x-b.x);const g=[];for(const o of l.o){const a=g.at(-1),h=o.h||8;if(a&&o.x-(a.x+a.w)<h*.12&&o.x-(a.x+a.w)>-h*.5&&!/\s$/.test(a.s)&&!/^\s/.test(o.s)&&!(UANG.test(a.s.trim())&&UANG.test(o.s.trim()))){a.s+=o.s;a.w=o.x+o.w-a.x}else g.push({...o})}
    l.k=[];for(const o of g){const p=o.w/(o.s.length||1);for(const m of o.s.matchAll(/[^\s|]+/g))l.k.push({x:o.x+m.index*p,z:o.x+(m.index+m[0].length)*p,s:m[0],y:l.y,g:o})}
    const k=[];for(const o of l.k){const a=k.at(-1);if(a&&/^([+-]|rp\.?|idr|[+-] ?rp\.?)$/i.test(a.s)&&(UANG.test(o.s)||KECIL.test(o.s)||/^rp\.?$/i.test(o.s))&&o.x-a.z<30){a.s+=o.s;a.z=o.z}else k.push(o)}l.k=k;l.s=k.map(o=>o.s).join(' ')}
  return L.filter(l=>l.k.length)}
// judul kolom bisa satu atau beberapa baris (Indonesia di atas, Inggris di bawah)
function judul(L){for(let i=0;i<L.length;i++){if(L[i].k.some(o=>UANG.test(o.s)))continue;const H=[L[i]];for(let j=i+1;j<L.length&&L[i].y-L[j].y<30&&H.at(-1).y-L[j].y<15;j++){if(L[j].k.some(o=>UANG.test(o.s))||tanggal(L[j].s))break;H.push(L[j])}
    const F=[];for(const l of H){let a=null;for(const o of l.k){if(a&&o.x-a.z<5&&!(JK(a.s)&&JK(o.s)&&JK(a.s+' '+o.s)==='jumlah'&&!/\/$/.test(a.s))){a.s+=' '+o.s;a.z=o.z}else F.push(a={x:o.x,z:o.z,y:l.y,s:o.s})}}
    // tulisan yang bertumpuk di kolom yang sama digabung kalau sendirian belum berarti
    const K=[],sah=F.map(f=>({...f,j:JK(f.s)}));for(const f of sah)if(!f.j){const a=sah.find(q=>q!==f&&!q.j&&f.s.length+q.s.length<32&&q.x<f.z&&f.x<q.z&&Math.abs(q.y-f.y)<15&&JK(q.y>f.y?q.s+' '+f.s:f.s+' '+q.s));if(a){f.j=JK(a.y>f.y?a.s+' '+f.s:f.s+' '+a.s)}}
    for(const f of sah){if(!f.j)continue;const a=K.find(q=>q.x<f.z+2&&f.x<q.z+2);if(a){if(a.j!==f.j){if(['keluar','masuk'].includes(f.j)&&a.j==='jumlah')a.j=f.j;else if(!(a.j==='jumlah'||f.j==='jumlah'||f.j==='lain')&&K.every(q=>q.j!==f.j)&&f.x>a.z-3)K.push(f)}a.x=Math.min(a.x,f.x);a.z=Math.max(a.z,f.z)}else K.push({...f})}
    const ada=j=>K.some(k=>k.j===j);if(H.length&&sah.some(f=>f.y===L[i].y&&f.j)&&ada('tanggal')&&(ada('keluar')&&ada('masuk')||ada('jumlah')))return{K,atas:L[i].y,bawah:H.filter(l=>sah.some(f=>f.y===l.y&&f.j)).at(-1).y}}return null}
const KAKI=/^(halaman|page|hal\.?) ?\d|^\d+ (dari|of) \d+|^(sub ?)?total\b|^(saldo akhir|closing balance|ending balance|current balance|ringkasan|summary|catatan ?:|informasi|disclaimer|ini adalah batas|akhir (dari )?(transaksi|laporan)|bersambung|terbilang|pt\.? bank|bank .* (berizin|terdaftar)|.*(otoritas jasa keuangan|lembaga penjamin simpanan|dokumen ini|this (document|is a computer))|created by|dicetak|printed|jumlah mutasi|biaya materai|e-?statement\b|laporan mutasi)/i;
const AWAL=/saldo awal|opening balance|initial balance|previous balance|beginning balance|saldo sebelumnya|saldo lalu|brought forward|saldo pindahan/i;
const JAM=/^\d{1,2}[:.]\d{2}([:.]\d{2})?$/, ZONA=/^(wib|wita|wit|am|pm)$/i;
// angka di kolom yang sama rata kiri, kanan, atau tengah; yang tidak ikut barisnya berarti bagian dari keterangan
function lurus(l){let b=null;for(const f of[o=>o.z,o=>o.x,o=>(o.x+o.z)/2]){for(const p of l){const v=f(p),n=l.filter(o=>Math.abs(f(o)-v)<=4).length;if(!b||n>b.n)b={f,v,n}}}return b}
const jarak=(o,k)=>Math.max(0,o.x-k.z,k.x-o.z);
function bacaHalaman(PG,cara){const out=[],SX=[];let suara=0,tgh=false;let J=null,atasTeks='';const siap=PG.map(I=>baris(I));let klas=null;
  if(cara==='rata'){const T=[];for(const L of siap)for(const l of L){const i=l.k.findIndex((o,i)=>i<3&&tanggal(l.k.slice(i,i+3).map(o=>o.s).join(' ')));if(i>=0)T.push(...l.k.filter(o=>UANG.test(o.s)))}const G=[];for(const o of T){const g=G.find(g=>Math.abs(g.z-o.z)<=4);g?g.n++:G.push({z:o.z,x:o.x,n:1})}const n=Math.max(0,...G.map(g=>g.n)),g=G.filter(g=>g.n>=Math.max(2,n*.12)).sort((a,b)=>a.z-b.z).slice(-3);if(g.length<2)return null;klas=g.map((g,i)=>({x:g.x,z:g.z,j:i===g.length-1?'saldo':g.length===2?'jumlah':i?'masuk':'keluar'}))}
  for(const[hal,L]of siap.entries()){const j=cara==='kolom'?judul(L):null;if(j)J=j;else if(J)J={...J,atas:1e9,bawah:1e9};if(cara==='kolom'&&!J){atasTeks+=' '+L.map(l=>l.s).join(' ');continue}if(!hal||!atasTeks)atasTeks+=' '+L.filter(l=>!J||l.y>J.atas).map(l=>l.s).join(' ');
    const D=L.filter(l=>!J||l.y<J.bawah-1),K=klas||J?.K||[],kt=K.find(k=>k.j==='tanggal'),NK=K.filter(k=>['keluar','masuk','jumlah','saldo'].includes(k.j)),kn0=Math.min(...NK.map(k=>k.x),999);
    // baris transaksi dimulai dari tanggal di kolom tanggal
    const A=[];for(const l of D){for(let i=0;i<Math.min(4,l.k.length);i++){const o=l.k[i];if(o.x>=kn0-5)break;if(kt&&(o.x>kt.z+25||o.z<kt.x-40))continue;const t=tanggal(l.k.slice(i,i+3).map(o=>o.s).join(' '));if(!t)continue;let n=0,e=i;while(n<t.n&&e<l.k.length){n+=l.k[e].s.length+(n?1:0);e++}const sisa=n>t.n?l.k[e-1].s.slice(-(n-t.n)):'';if(sisa&&!/^[a-z(]/i.test(sisa)&&!JAM.test(sisa))break;A.push({l,y:l.y,i,e,t,x:o.x,z:sisa?o.x+10:l.k[e-1].z,sisa});break}}
    if(!A.length)continue;const x0=lurus(A.map(a=>({x:a.x,z:a.x}))).v,B=A.filter(a=>Math.abs(a.x-x0)<=12);const zt=lurus(B.map(a=>({x:a.z,z:a.z}))).v;
    const kaki=D.filter(l=>l.y<B.at(-1).y-2&&KAKI.test(l.s)).map(l=>l.y),stop=Math.max(-1,...kaki),isi=D.filter(l=>l.y>stop),C=[],P=new Map();
    // calon angka per kolom: judul kolom yang paling dekat
    if(cara!=='urut'){if(NK.length)for(const l of isi)for(const o of l.k)if((UANG.test(o.s)||KECIL.test(o.s))&&o.x>zt){const k=NK.reduce((a,b)=>{const p=jarak(o,a),q=jarak(o,b);return q<p||q===p&&Math.abs(o.x+o.z-b.x-b.z)<Math.abs(o.x+o.z-a.x-a.z)?b:a});if(jarak(o,k)<60)C.push([o,k])}}
    else for(const a of B){const w=isi.filter(l=>l.y<=a.y+2.6&&!B.some(b=>b.y<a.y-1&&l.y<=b.y+2.6)).flatMap(l=>l.k).filter(o=>o.x>a.x),u=w.filter(o=>UANG.test(o.s));if(u.length>1){P.set(u.at(-1),'saldo');P.set(u.at(-2),'jumlah')}}
    SX.push({hal,B,K,P,C,isi,x0,zt,kn0,awal:!!J&&J.atas<1e9})}
  // letak angka tiap kolom dihitung dari seluruh halaman, supaya halaman yang isinya sedikit tidak salah
  const LK={};for(const j of['keluar','masuk','jumlah','saldo']){const c=SX.flatMap(q=>q.C.filter(([,k])=>k.j===j).map(([o])=>o)),u=c.filter(o=>UANG.test(o.s));if(c.length)LK[j]=lurus(u.length?u:c)}
  for(const[n,{B,P,C,isi,zt,kn0,awal}]of SX.entries()){for(const[o,k]of C){const r=LK[k.j],e=Math.abs(r.f(o)-r.v),u=UANG.test(o.s);if(e<=(u?6:3)||u&&jarak(o,k)===0)P.set(o,k.j)}
    // keterangan yang ditulis rata tengah punya baris di atas tanggalnya
    const ada=l=>l.k.some(o=>o.x>zt+1&&o.x<kn0-20&&!P.has(o)&&!JAM.test(o.s));if(!n&&awal&&isi.some(l=>l.y>B[0].y+3&&l.y<B[0].y+40&&!KAKI.test(l.s)&&!AWAL.test(l.s)&&ada(l)))tgh=true;
    suara+=B.filter(a=>!a.sisa&&!a.l.k.slice(a.e).some(o=>o.x<kn0-20&&!P.has(o)&&!JAM.test(o.s))&&isi.some(l=>l.y>a.y+2&&l.y<a.y+12&&ada(l))&&isi.some(l=>l.y<a.y-2&&l.y>a.y-12&&ada(l))).length}
  const tengah=tgh||suara>=2;for(const{hal,B,K,P,isi,x0,zt,kn0}of SX){
    const X=B.map(a=>({a,l:[]}));for(const l of isi){let r;if(tengah)r=X.reduce((p,q)=>Math.abs(q.a.y-l.y)<Math.abs(p.a.y-l.y)?q:p);else r=X.findLast(q=>q.a.y>=l.y-2.6);if(!r){if(AWAL.test(l.s)){const o=l.k.filter(o=>UANG.test(o.s)).at(-1);if(o)out.awal??=nilai(o.s)*(/^-/.test(o.s)?-1:1)}continue}r.l.push(l)}
    for(const{a,l}of X){const r={t:a.t,kt:[],u:{},hal,y:a.y};let py=null,putus=false,maks=0;
      for(const q of l){if(q!==a.l&&!tengah&&py!=null){const g=py-q.y;if(putus||g>Math.max(17,maks*1.7)||KAKI.test(q.s)){putus=true;continue}maks=Math.max(maks,g)}py=q.y;
        for(const[i,o]of q.k.entries()){if(q===a.l&&i<a.e){if(i===a.e-1&&a.sisa&&!JAM.test(a.sisa))r.kt.push(a.sisa);continue}const p=P.get(o);if(p){if(r.u[p]==null||!nilai(r.u[p].s)&&p!=='saldo')r.u[p]={s:o.s,o,l:q};continue}
          if(arah(o.s)){const n=q.k.slice(0,i).findLast(o=>P.has(o)),kd=K.find(k=>k.j==='dk');if(n&&P.get(n)!=='saldo'&&(o.x-n.z<25||kd&&jarak(o,kd)<12)){r.dk=arah(o.s);continue}if(n&&P.get(n)==='saldo'&&o.x-n.z<15){r.ds=arah(o.s);continue}if(kd&&jarak(o,kd)<6||/^(db|cr)\.$/i.test(o.s)){r.dk=arah(o.s);continue}}
          if(o.z<x0-1||JAM.test(o.s)&&(i<=(q===a.l?a.e:1)||o.x<zt+3)||ZONA.test(o.s)&&i&&JAM.test(q.k[i-1].s)||ZONA.test(o.s)&&o.x<zt+20)continue;
          if(o.x<zt-1&&q!==a.l&&/^[\d:.\/-]+$/.test(o.s)){if(/^20\d{2}$/.test(o.s)&&r.t.hb){const t=HB(+o.s,r.t.hb[1],r.t.hb[0]);if(t)r.t={t}}continue}
          if(q===a.l&&i<=a.e+2&&/^\d{1,2}[\/-]/.test(o.s)&&tanggal(o.s)&&K.some(k=>k.j==='valuta'))continue;
          const kl=K.find(k=>k.j==='lain'&&o.x>=k.x-6&&o.x<=k.z+10);if(kl&&/^[\d-]+$/.test(o.s))continue;if(/^(idr|rp\.?|-|\+)$/i.test(o.s)&&o.x>kn0-40)continue;r.kt.push(o.s)}}
      out.push(r)}}
  out.atas=atasTeks;return out}
// ringkasan di awal atau akhir e-statement: angkanya di kanan tulisannya, atau di bawahnya
const RK={awal:[AWAL],masuk:[/(total|jumlah|mutasi|transaksi|amount|dana|uang|of)[ \w]*?\b(kredit|credited|credit|masuk|pemasukan|incoming)|^(total )?pemasukan|money in|incoming transactions|total cr\b|dana masuk/i],keluar:[/(total|jumlah|mutasi|transaksi|amount|dana|uang|of)[ \w]*?\b(debit|debet|debited|keluar|pengeluaran|outgoing)|^(total )?pengeluaran|money out|outgoing transactions|total db\b|dana keluar/i],akhir:[/saldo akhir|closing balance|ending balance|current balance|saldo penutup/i]};
function ringkas(PG){const h={awal:[],masuk:[],keluar:[],akhir:[]};for(const I of PG){const L=baris(I),j=judul(L);for(const[n,l]of L.entries()){if(j&&l.y<=j.atas+1&&l.y>=j.bawah-1||tanggal(l.s)&&!/^\d+ (jan|feb)/i.test(l.s)&&l.k.filter(o=>UANG.test(o.s)).length>1)continue;
    const F=[];let a=null;for(const o of l.k){if(UANG.test(o.s)||/^(0|0[.,]00)$/.test(o.s)){F.push(a={u:nilai(o.s)*(/^-|-$/.test(o.s)?-1:1),x:o.x,z:o.z});a=null}else if(a&&o.x-a.z<9){a.s+=' '+o.s;a.z=o.z}else F.push(a={s:o.s,x:o.x,z:o.z})}
    for(const[i,f]of F.entries()){if(!f.s)continue;for(const k in RK){if(!RK[k].some(r=>r.test(f.s))||k!=='awal'&&k!=='akhir'&&/saldo|balance/i.test(f.s))continue;let u=F.slice(i+1).findIndex(q=>q.u!=null),kn=u<0?null:F[i+1+u];if(kn&&F.slice(i+1,i+1+u).some(q=>Object.values(RK).flat().some(r=>r.test(q.s))))kn=null;
      if(!kn)for(const m of L.slice(n+1)){if(l.y-m.y>34)break;const q=m.k.filter(o=>UANG.test(o.s)&&o.x<f.z+25&&o.z>f.x-25).sort((p,q)=>Math.abs(p.x+p.z-f.x-f.z)-Math.abs(q.x+q.z-f.x-f.z))[0];if(q){kn={u:nilai(q.s)*(/^-|-$/.test(q.s)?-1:1)};break}}
      if(kn)h[k].push(kn.u)}}}}return h}
// satu hasil baca: tentukan arah uang, urutan, lalu buktikan
function susun(O,rk,hari){if(!O)return null;const R=[];let awal=O.awal??null,lewat=0,ti='';for(const r of O){const t=r.t.t||bubuhTahun(r.t.hb,O.atas,hari),ket=rapi(r.kt.join(' ')).replace(/^[-|•\s]+/,''),u=r.u,n=k=>u[k]?nilai(u[k].s):0,neg=k=>u[k]&&/^(rp\.?|idr)?-|^-|-$|^\(/i.test(u[k].s);let s=NaN;if(u.saldo){s=n('saldo');if(neg('saldo')||r.ds<0)s=-s}
    if(AWAL.test(ket)&&!n('keluar')&&!n('masuk')){awal??=isNaN(s)?n('jumlah'):s;ti||=t;continue}if(/^(saldo akhir|closing balance|ending balance|total)\b/i.test(ket))continue;
    let j=0,p=false;if(n('keluar')&&!n('masuk'))j=-n('keluar'),p=true;else if(n('masuk')&&!n('keluar'))j=n('masuk'),p=true;else if(n('jumlah')){j=n('jumlah');if(neg('jumlah')||r.dk<0){j=-j;p=true}else if(r.dk>0||/^\+|^(rp\.?|idr)\+/i.test(u.jumlah.s))p=true}else{if(!isNaN(s)||ket){lewat++;globalThis.UJI_MUTASI&&console.log('lewat',t,ket,u)}continue}R.push({t,ket,j,p,s,no:r.no})}
  if(!R.length)return null;
  const rantai=(l,m=1)=>{let ya=0,tdk=0,a=null,n=0,di=[];l.forEach((r,i)=>{n+=m*r.j;if(isNaN(r.s))return;if(a!=null){if(Math.abs(r.s-a-n)<.02)ya++;else{tdk++;di.push(i)}}a=r.s;n=0});return{ya,tdk,di}};
  // urutan: aplikasi HP biasanya menulis yang terbaru dulu
  const naikTurun=R.reduce((a,b,i)=>a+(i&&b.t>R[i-1].t?1:i&&b.t<R[i-1].t?-1:0),0),muat=l=>{let n=0;for(let i=1;i<l.length;i++)if(Math.abs(Math.abs(l[i].s-l[i-1].s)-Math.abs(l[i].j))<.02)n++;return n},bk=[...R].reverse();if(muat(bk)>muat(R)||muat(bk)===muat(R)&&naikTurun<0)R.reverse();
  // tanpa tanda: arahnya dari perubahan saldo. Kolomnya tertukar: saldo juga yang membuktikan
  const adaTanda=R.some(r=>r.p);for(let i=0;i<R.length;i++){const r=R[i],q=i?R[i-1].s:awal??(isNaN(r.s)?null:rk.awal.find(x=>Math.abs(Math.abs(r.s-x)-Math.abs(r.j))<.02));if(!r.p&&q!=null&&!isNaN(q)&&!isNaN(r.s)&&Math.abs(q-Math.abs(r.j)-r.s)<.02&&Math.abs(r.j)>.02)r.j=-Math.abs(r.j),r.p=true;else if(!r.p&&q!=null&&!isNaN(q)&&!isNaN(r.s)&&Math.abs(q+r.j-r.s)<.02)r.p=true}
  const a=rantai(R),b=rantai(R,-1);if(b.ya>a.ya&&b.ya>=1&&a.ya===0)for(const r of R)r.j=-r.j;const c=rantai(R),m=r2(R.reduce((a,r)=>a+Math.max(0,r.j),0)),k=r2(R.reduce((a,r)=>a+Math.max(0,-r.j),0)),dkt=(x,y)=>Math.abs(Math.abs(x)-y)<.02;
  globalThis.UJI_MUTASI&&c.di.length&&console.log('putus',c.di.slice(0,5).map(i=>R.slice(Math.max(0,i-3),i+1)));let cek=null;const pj=!isNaN(R[0].s)?r2(R[0].s-R[0].j):null,utuh=c.ya>0&&!c.tdk&&pj!=null&&!isNaN(R.at(-1).s);if(rk.masuk.some(x=>dkt(x,m))&&rk.keluar.some(x=>dkt(x,k))&&m+k>0)cek={ok:true,cr:m,db:k,m,k};
  if(awal==null||utuh&&Math.abs(awal-pj)>.02){const w=rk.awal.find(x=>pj!=null&&Math.abs(x-pj)<.02);if(w!=null)awal=w;else if(utuh)awal=pj;else awal=awal??rk.awal[0]??null}
  if(!cek){const ak=rk.akhir,cocok=awal!=null&&ak.some(x=>Math.abs(x-r2(awal+m-k))<.02),z=R.at(-1).s;if(lewat===0&&cocok&&(utuh||c.ya+c.tdk===0||!c.tdk))cek={ok:true,saldo:true,awal,akhir:r2(awal+m-k),m,k};else if(!lewat&&utuh&&!(ak.length&&!ak.some(x=>Math.abs(x-z)<.02)))cek={ok:true,saldo:true,awal:pj,akhir:z,m,k};
    else if(rk.masuk.length&&rk.keluar.length&&!utuh)cek={ok:false,cr:rk.masuk.at(-1),db:Math.abs(rk.keluar.at(-1)),m,k};else if(c.ya+c.tdk||ak.length)cek={ok:false,saldo:true,awal,akhir:ak.at(-1)??z,m,k,putus:c.tdk+lewat};else cek={ok:false,tanpa:true,m,k}}
  // tanpa tanda dan tanpa saldo awal, arah transaksi paling awal hanya tebakan; totalnya di file bisa membuktikan
  if(!R[0].p&&cek.ok&&cek.saldo){if(rk.awal.length||rk.masuk.length&&rk.keluar.length)cek={...cek,ok:false};else cek.ragu=true}
  const tandaKurang=!adaTanda&&!cek.ok;return{R,awal,cek,tandaKurang,ti:ti||R[0].t}}
function pdf(PG,hari){const rk=ringkas(PG);let ter=null,galat='';for(const c of['kolom','rata','urut']){let h=null;try{h=susun(bacaHalaman(PG,c),rk,hari)}catch(e){globalThis.UJI_MUTASI&&console.error(c,e)}if(!h)continue;if(h.cek.ok)return{...h,cara:c};if(c==='kolom'){if(h.tandaKurang)galat='tanda';else ter=h}}return ter||(galat?{galat}:null)}

// ---- CSV dan Excel: kolomnya sudah jelas, tinggal judulnya yang berbeda tiap bank ----
function tabel(R,hari){let h=-1,J=[];for(let i=0;i<Math.min(60,R.length);i++){const j=R[i].map(x=>typeof x==='number'?'':JK(x)||(j=>j.length?j.find(q=>q!=='lain'&&q!=='no')||j[0]:'')(String(x??'').split(/[\/\n|]/).map(JK).filter(Boolean))),ada=k=>j.includes(k);if((ada('tanggal')||ada('valuta'))&&(ada('ket')||ada('jenis'))&&(ada('keluar')&&ada('masuk')||ada('jumlah'))){h=i;J=j;break}}if(h<0)return null;
  if(!J.includes('tanggal'))J[J.indexOf('valuta')]='tanggal';const kol=j=>J.flatMap((x,i)=>x===j?[i]:[]),teks=x=>typeof x==='number'?(x<0?'-':'')+Math.abs(x).toFixed(2):rapi(x),atas=R.slice(0,h).flat().map(rapi).join(' '),isi=R.slice(h+1),kd=kol('dk').find(i=>isi.some(r=>arah(r[i])))??kol('jenis').find(i=>isi.some(r=>arah(r[i]))&&isi.every(r=>!rapi(r[i])||arah(r[i])));
  const satuU=(r,j)=>{const l=kol(j);return l.find(i=>rapi(r[i])!=='')??l[0]},O=[];O.atas=atas;const bulanDulu=(l=>l.some(m=>+m[2]>12)&&!l.some(m=>+m[1]>12))(isi.map(r=>/^'?(\d{1,2})[\/.-](\d{1,2})[\/.-]\d{2,4}\b/.exec(rapi(r[kol('tanggal')[0]]))).filter(Boolean));
  isi.forEach((r,n)=>{const m=r[kol('tanggal')[0]];let t0=rapi(m).replace(/^'/,''),t=null;if(t0===''||AWAL.test(t0)&&!tanggal(t0)){if(AWAL.test(r.map(rapi).join(' '))){const u=r.map(teks).filter(x=>UANG.test(x)).at(-1);if(u)O.awal??=nilai(u)*(/^-/.test(u)?-1:1)}if(t0||r.some((x,i)=>['keluar','masuk','jumlah'].includes(J[i])&&rapi(x)))return;
      const a=O.at(-1),k=rapi(kol('ket').map(i=>rapi(r[i])).join(' '));if(a&&k&&a.n===n-1){a.kt.push(k);a.n=n}return}   // baris sambungan keterangan
    if(m instanceof Date)t={t:m.toISOString().slice(0,10)};else if(typeof m==='number'&&m>20000&&m<80000)t={t:new Date(Math.round((Math.floor(m)-25569)*864e5)).toISOString().slice(0,10)};else if(/^20\d{6}$/.test(t0))t={t:HB(+t0.slice(0,4),+t0.slice(4,6),+t0.slice(6))};else{if(bulanDulu)t0=t0.replace(/^(\d{1,2})([\/.-])(\d{1,2})/,'$3$2$1');t=tanggal(t0)}
    const u={};let dk=0;for(const j of['keluar','masuk','jumlah','saldo']){const i=satuU(r,j);if(i==null)continue;let s=teks(r[i]);const d=/\s*\b(DB|DR|CR|KR|D|K|C)\.?$/i.exec(s);if(d){s=s.slice(0,d.index).trim();if(j==='jumlah')dk=arah(d[1])}if(/^\d+$/.test(s)||/^[+-]\d+$/.test(s))s+='.00';if(/\d/.test(s)&&!isNaN(nilai(s)))u[j]={s}}
    if(kd!=null)dk=arah(r[kd])||dk;else if(!dk&&kol('jumlah')[0]!=null&&!J[kol('jumlah')[0]+1])dk=arah(r[kol('jumlah')[0]+1]);
    const ada=['keluar','masuk','jumlah'].some(j=>u[j]&&nilai(u[j].s));if(!t?.t&&!t?.hb){if(!ada||AWAL.test(t0)||/^(saldo|total|mutasi|kredit|debet|debit|credit|jumlah|balance|closing|opening)/i.test(t0))return;t={t:t0}}if(!ada&&!u.saldo)return;
    O.push({t,n,no:h+2+n,kt:[...kol('jenis').filter(i=>i!==kd),...kol('ket')].map(i=>rapi(r[i])).filter((x,i,l)=>x&&l.indexOf(x)===i),u,dk})});
  if(!O.length)return null;const rk={awal:[],masuk:[],keluar:[],akhir:[]};for(const r of[...R.slice(0,h),...isi.filter(r=>!tanggal(rapi(r[kol('tanggal')[0]]).replace(/^'/,'')))]){for(const[i,x]of r.entries())for(const k in RK)if(typeof x!=='number'&&RK[k].some(q=>q.test(rapi(x)))){const v=r.slice(i+1).map(teks).find(x=>UANG.test(x))||/[:=]\s*(\S*\d)$/.exec(rapi(x))?.[1];if(v&&UANG.test(v))rk[k].push(nilai(v)*(/^-/.test(v)?-1:1))}}
  if(O.awal!=null)rk.awal.push(O.awal);const H=susun(O,rk,hari);if(!H)return null;return{...H,atas}}

// ---- bank pemilik file, dari tulisan di atas tabel, kaki halaman, atau nama file. Nama bank di keterangan transaksi tidak dihitung ----
const BANK=[['Mandiri',/bank mandiri|livin|mandiri call|kopra|\bmandiri\b/i],['BRI',/bank rakyat|\bbri\b|brimo|ibbiz|qlola/i],['BNI',/bank negara indonesia|\bbni\b|wondr|taplus/i],['BSI',/bank syariah indonesia|\bbsi\b|byond/i],['BTN',/bank tabungan negara|\bbtn\b/i],['CIMB Niaga',/cimb|octo ?(mobile|clicks)/i],['Permata',/permata/i],['Danamon',/danamon|d-?bank pro/i],['OCBC',/ocbc/i],['Jago',/\bjago\b/i],['SeaBank',/sea ?bank/i],['Blu',/bca digital|\bblu\b/i],['Jenius',/jenius|btpn|smbc/i],['Maybank',/maybank/i],['Panin',/panin/i],['Mega',/bank mega/i],['Muamalat',/muamalat/i],['Neo',/bank neo|neobank/i],['Superbank',/superbank/i],['Krom',/krom bank/i],['Allo',/allo bank/i],['Sinarmas',/sinarmas/i],['BJB',/\bbjb\b/i],['UOB',/\buob\b/i],['HSBC',/hsbc/i],['BCA',/bank central asia|\bbca\b|rekening tahapan/i]];
const bank=(...s)=>{for(const t of s)for(const[n,r]of BANK)if(r.test(t||''))return n;return''};
function bankPdf(PG,nama){const L=PG.length?baris(PG[0]):[],j=judul(L),semua=PG.flatMap(I=>baris(I)).map(l=>l.s);return bank(semua.filter(s=>/\bpt\.? bank|berizin dan diawasi|www\./i.test(s)).join(' '),L.filter(l=>l.y>(j?j.atas:Math.max(0,...L.filter(l=>tanggal(l.s)&&l.k.some(o=>UANG.test(o.s))).map(l=>l.y)))).map(l=>l.s).join(' '),nama)}
const alat={tabel,JK,nilai,arah,tanggal,bubuhTahun,pdf,bank,bankPdf,UANG,AWAL,baris,judul,ringkas,bacaHalaman};
if(typeof ERP!=='undefined')ERP.mutasiBank=alat;else globalThis.MUTASI=alat;
})();
