// Produksi > Pantau Produksi. Ruang produksi dilihat dari atas menyudut: setiap proses satu tempat kerja, dengan jumlah barang yang sedang menunggu di sana. Hanya untuk dilihat, tanpa tombol pengisian.
// Semua angkanya dari Pesanan Produksi, Laporan Produksi, Kirim ke Gudang, dan Barang Masuk. Halaman ini tidak menyimpan apa pun.
{
const{$,esc,N,nk,btn,pill,halaman,aksi,form,st,render,bukaForm}=ERP,{Q,b3,rp,tgl,kini,kepala}=ERP.gudang,PR=ERP.produksi,{namaP}=PR;
const ui={so:''},jml=(l,f)=>b3(l.reduce((a,x)=>a+f(x),0));
// ---- gambar mesin dan orang, dari gambar yang sudah dipakai di menu lain. Mesin di x 122, lantai di y 116 ----
const Y=116, warnaA=['#7a3fd0','#0f7f95','#e76624','#0c7d4f','#b8245f'];
const mesin=(jenis,hidup)=>{const{g,m,meja,jahit,ik,barang,kotak,gb,kertas}=ERP.gbrProd,isi=barang(3),tk=(k,s)=>hidup?m(k,s):s,kain=(x,y,w=54)=>`<g transform="translate(${x} ${y})"><path d="M0 0h${w}v7H0z" fill="#5fb7ea"/><path d="M4-7h${w-8}v7H4z" fill="#ef6f9e"/><path d="M8-14h${w-16}v7H8z" fill="#ffc84a"/></g>`;
  return{
    potong:()=>g(122,Y,meja(108))+g(82,Y-33,'<path d="M0 0h78v-6H0z" fill="#5fb7ea"/>')+g(120,Y-52,tk('cap','<circle cx="-8" cy="-16" r="6" fill="none" stroke="#e5674f" stroke-width="4"/><circle cx="8" cy="-16" r="6" fill="none" stroke="#e5674f" stroke-width="4"/><path d="M-5-11 6 10M5-11-6 10" stroke-width="3.5"/>')),
    sablon:()=>g(122,Y,meja(100))+g(122,Y-33,`<rect x="-34" y="-9" width="68" height="9" fill="#fff"/><path d="M-30-40h60v26h-60z" fill="#f7f9fc"/><circle cx="-12" cy="-27" r="7" fill="#e5674f"/><circle cx="6" cy="-27" r="7" fill="#ffc84a"/>${tk('jarum','<path d="M-2-14v8M10-14v8" stroke-width="2.5"/>')}`),
    jahit:()=>g(122,Y,meja(96))+g(122,Y-33,hidup?jahit:jahit.replace('pt-jarum','')),
    siap:()=>g(122,Y,meja(96))+kain(96,Y-34),
    periksa:()=>g(122,Y,meja(96))+ik(isi[0],100,Y-66,34)+g(134,Y-56,tk('periksa','<path d="M8 8l12 13" stroke-width="5"/><circle r="13" fill="#d6f0fbaa"/>')),
    kancing:()=>g(122,Y,meja(96))+g(122,Y-33,`<path d="M-30 0v-8h60v8z" fill="#c98d4e"/><path d="M-18-8v-34h34v12H-4v22z" fill="#f7f9fc"/>${tk('jarum','<path d="M10-30v14" stroke-width="4"/>')}<circle cx="10" cy="-11" r="4" fill="#e5674f"/>`),
    benang:()=>g(122,Y,meja(96))+ik(gb('Benang'),84,Y-62,28)+ik(isi[1%isi.length],116,Y-66,34),
    steam:()=>g(122,Y,meja(104,'#dfe5ee'))+g(122,Y-34,tk('geser','<path d="M-14 0h44l-5-15q-3-9-14-9H-2q-12 6-12 24z" fill="#5fb7ea"/><path d="M0-24q12-12 24 0" fill="none" stroke-width="5"/>'))+(hidup?g(138,Y-20,'<g class="pt-asap"><circle cx="0" cy="-44" r="5"/><circle cx="10" cy="-54" r="7"/></g>'):''),
    sealer:()=>g(122,Y,meja(96))+g(122,Y-33,`<path d="M-32 0v-10h64v10z" fill="#3b4356"/>${tk('tekan','<path d="M-32-14h64v-9h-64z" fill="#e5674f"/>')}`),
    lipat:()=>g(122,Y,meja(96))+[0,1,2].map(j=>g(96,Y-34-j*11,`<rect width="52" height="10" rx="3" fill="${['#5fb7ea','#ffc84a','#7fdcb0'][j]}"/>`)).join(''),
    kemas:()=>g(122,Y,meja(96))+kotak(80,Y-34,30)+kotak(124,Y-34,24)+(hidup?m('lempar',ik(isi[0],52,Y-78,24),'--x:40px;--y:26px;--l:-20px'):''),
    revisi:()=>g(122,Y,meja(96))+ik(isi[0],106,Y-68,34)+`<path d="M94 ${Y-52}a30 26 0 1 1 10 20" fill="none" stroke="#c4202c" stroke-width="4"/>`,
    pesan:()=>g(122,Y,meja(84))+g(122,Y-33,kertas(34,42,'SO')),
    siapkirim:()=>kotak(86,Y,32)+kotak(124,Y,32)+kotak(105,Y-32,32)
  }[jenis]()};
// ---- ruang produksi dilihat dari atas menyudut. a: sepanjang tembok belakang (ke kanan atas), b: ke arah penonton (ke kanan bawah) ----
const SA=164, SB=188, TB=172;
const ruang=(T,D)=>{const{g,diam,ik,barang,truk,rakIsi}=ERP.gbrProd,{pohon,simpan}=ERP.adegan.alat,gerak=simpan('adegan')!=='0'&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
  const n=T.length,r=n<=5?1:n<=10?2:3,k=Math.ceil(n/r),L=170+(k-1)*SA+130,W=r*SB+50,p=(a,b,t=0)=>`${(a+b).toFixed(1)} ${((b-a)/2-t).toFixed(1)}`,bid=(l,w,x='')=>`<path d="M${l.map(q=>p(...q)).join('L')}Z" fill="${w}" ${x}/>`,mrgA=(a,b,isi)=>`<g transform="matrix(1 -.5 0 1 ${a+b} ${(b-a)/2})">${isi}</g>`,mrgB=(a,b,isi)=>`<g transform="matrix(1 .5 0 1 ${a+b} ${(b-a)/2})">${isi}</g>`,balok=(a,b,l,w,t,w1,w2,w3)=>bid([[a,b,t],[a+l,b,t],[a+l,b+w,t],[a,b+w,t]],w1)+bid([[a,b,0],[a,b+w,0],[a,b+w,t],[a,b,t]],w2)+bid([[a,b+w,0],[a+l,b+w,0],[a+l,b+w,t],[a,b+w,t]],w3);
  // baris terakhir berjalan ke kiri, supaya barang jadi keluar di dekat truk
  const kiri=q=>(r-1-q)%2===0, pos=T.map((o,i)=>{const q=Math.floor(i/k),c=i%k;return{q,a:170+(kiri(q)?k-1-c:c)*SA,b:92+q*SB}}),bb=q=>92+q*SB+36,ujung=q=>kiri(q)?62:L-34;
  // tanah, jalan, dan pohon di belakang
  const x0=-150,x1=L+W+70,y0=-L/2-TB-150,g0=Math.max(L-400,60),y1=Math.max((W+250-g0)/2,W/2+70)+50,jb=W+46,jl=96,G0=g0,GL=236,GW=190;
  let s=`<rect x="${x0}" y="${y0}" width="${x1-x0}" height="${y1-y0}" fill="#a9d68c" stroke="none"/>`;
  const acak=i=>{const v=Math.sin(i*127.1)*43758.5;return v-Math.floor(v)};
  s+=[...Array(70)].map((_,i)=>{const x=x0+acak(i)*(x1-x0),y=y0+acak(i+99)*(y1-y0);return`<path d="M${x.toFixed()} ${y.toFixed()}l-3-7M${x.toFixed()} ${y.toFixed()}l0-9M${x.toFixed()} ${y.toFixed()}l3-7" stroke="#7fb867" stroke-width="2"/>`}).join('');
  s+=`<path d="M${p(-900,jb)}L${p(2600,jb)}L${p(2600,jb+jl)}L${p(-900,jb+jl)}Z" fill="#d9c7a6" stroke="#b9a37c"/><path d="M${p(-900,jb+jl/2)}L${p(G0,jb+jl/2)}" stroke="#fff" stroke-width="4" stroke-dasharray="26 20"/>`;
  // kebun di belakang bangunan: hanya di atas garis atap dan tembok kanan
  const garis=x=>x<L?-x/2-TB-75:(x-2*L)/2-TB+45,kebun=[];for(let y=y0+70,j=0;y<W;y+=84,j++)for(let x=x0+(j%2?60:0),i=0;x<x1;x+=124,i++){const q=x+acak(j*31+i)*46,z=y+acak(j*17+i+5)*34;if(z<garis(q)&&acak(j*7+i*3+1)<.8)kebun.push([q,z,1.25+acak(i+j*5)*.5])}
  s+=kebun.sort((a,b)=>a[1]-b[1]).map(([x,y,u],i)=>pohon(x.toFixed(),y.toFixed(),u.toFixed(2),['#3fae74','#57bd7f','#4bb479'][i%3])).join('');
  // lantai, tembok, dan atap
  s+=balok(-14,-14,L+28,W+28,-1,'#c9bda6','#c9bda6','#c9bda6').replace(/stroke/g,'stroke')+bid([[-14,-14,0],[L+14,-14,0],[L+14,W+14,0],[-14,W+14,0]],'#e9dcc3')+bid([[-14,W+14,0],[L+14,W+14,0],[L+14,W+14,-12],[-14,W+14,-12]],'#b7a685')+bid([[-14,-14,0],[-14,W+14,0],[-14,W+14,-12],[-14,-14,-12]],'#cbbb9a')+bid([[0,0],[L,0],[L,W],[0,W]],'#f7ecda');
  let ub='';for(let a=54;a<L;a+=54)ub+=`M${p(a,0)}L${p(a,W)}`;for(let b=54;b<W;b+=54)ub+=`M${p(0,b)}L${p(L,b)}`;s+=`<path d="${ub}" stroke="#e6d3b4" stroke-width="1.5" fill="none"/>`;
  s+=bid([[0,0,0],[L,0,0],[L,0,TB],[0,0,TB]],'#f3d9a8')+bid([[0,0,0],[L,0,0],[L,0,34],[0,0,34]],'#c98d4e')+bid([[L,0,0],[L,W,0],[L,W,TB],[L,0,TB]],'#e6c48c')+bid([[L,0,0],[L,W,0],[L,W,34],[L,0,34]],'#b47a3e');
  const bg=barang(6);for(let a=34,i=0;a+150<L;a+=188,i++)s+=mrgA(a,0,i%2?`<rect x="0" y="-142" width="126" height="72" rx="3" fill="#8a5a3a"/><path d="M6-136h54v60H6zM66-136h54v60H66z" fill="#bfe6fa"/><path d="M14-84l24-46M74-84l24-46" stroke="#fff" stroke-width="5" opacity=".7"/>`:g(6,-146,rakIsi(bg,4,2,30)));
  for(let a=0;a<=L;a+=L/4)s+=mrgA(a,0,`<rect x="-5" y="${-TB}" width="10" height="${TB}" fill="#8a5a3a"/>`);
  s+=mrgB(L,W,`<rect x="-10" y="${-TB}" width="10" height="${TB}" fill="#8a5a3a"/>`);
  // papan tulis di tembok kanan
  const tl=(y,a,b='')=>`<text x="12" y="${y}" style="font-size:15px;font-weight:600">${a}</text>${b?`<text x="158" y="${y}" class="r b" style="font-size:17px">${b}</text>`:''}`;
  s+=mrgB(L,W-192,`<rect y="-150" width="170" height="106" rx="4" fill="#8a5a3a"/><rect x="6" y="-144" width="158" height="94" rx="2" fill="#fff"/>${D.kosong?`<text x="85" y="-104" class="b" style="font-size:16px;text-anchor:middle">Belum ada</text><text x="85" y="-82" class="b" style="font-size:16px;text-anchor:middle">pesanan produksi</text>`:tl(-121,'Pesanan',N(D.X.length))+tl(-99,'Di proses',Q(D.dik))+tl(-77,'Siap dikirim',Q(D.siap))+tl(-57,'Di gudang',Q(D.gudang))}`);
  let ptl='';for(let y=0;y<112;y+=16)for(let x=(y/16)%2?-11:0;x<L+52;x+=22)ptl+=`<path d="M${x} ${y}h22v9q-11 10-22 0z" fill="${['#d9603c','#c9502f','#e2724b'][(x*7+y)%3|0]||'#d9603c'}"/>`;
  s+=`<g transform="matrix(1 -.5 .74 1 ${-26-84} ${-26*-.5-TB-104})"><rect x="0" y="0" width="${L+52}" height="112" fill="#b8472a"/><g stroke="#8f3319" stroke-width="1.3">${ptl}</g></g>`;
  s+=`<path d="M${-110} ${13-TB-106}l${L+52} ${-(L+52)/2}" stroke="#8f3319" stroke-width="9" stroke-linecap="round"/>`;
  // ban berjalan dan tempat kerja, dari yang paling jauh
  const ban=(a1,a2,b,j)=>balok(Math.min(a1,a2)-10,b-10,Math.abs(a2-a1)+20,20,13,'#4a556e','#2c3447','#2c3447')+`<path d="M${p(a1,b,13)}L${p(a2,b,13)}" stroke="#8a93a6" stroke-width="3" stroke-dasharray="10 8" class="${j?'pt-sabuk':''}"/>`,banB=(a,b1,b2,j)=>balok(a-10,b1-10,20,b2-b1+20,13,'#4a556e','#2c3447','#2c3447')+`<path d="M${p(a,b1,13)}L${p(a,b2,13)}" stroke="#8a93a6" stroke-width="3" stroke-dasharray="10 8" class="${j?'pt-sabuk':''}"/>`;
  const klik=(o,isi)=>`<g class="pn-t ${o.kls}" ${o.k?`data-a="pn-lihat" data-k="${esc(o.k)}" role="button" tabindex="0" aria-label="${esc(o.nama)}"`:''}>${isi}</g>`;
  for(let q=0;q<r;q++){const I=T.map((o,i)=>i).filter(i=>pos[i].q===q).sort((x,y)=>pos[y].a-pos[x].a);
    for(const i of I){const o=T[i],{a,b}=pos[i];s+=klik(o,bid([[a-64,b-24],[a+64,b-24],[a+64,b+20],[a-64,b+20]],o.w+'33',`stroke="${o.w}" stroke-width="2"`)+mrgA(a+6,b-4,g(-122,-Y,mesin(o.jenis,gerak&&o.hidup)))+g(a-74+b+8,(b+8-a+74)/2,diam(i,'',{apron:o.jenis==='siapkirim'?'#f2b632':warnaA[i%5]})))}
    const as=I.map(i=>pos[i].a),awal=kiri(q)?Math.max(...as):Math.min(...as),akhir=kiri(q)?Math.min(...as):Math.max(...as),jln=gerak&&I.some(i=>T[i].hidup&&i);
    s+=ban(q?ujung(q-1):awal,q<r-1?ujung(q):akhir,bb(q),jln);if(q<r-1)s+=banB(ujung(q),bb(q),bb(q+1),gerak&&T[(q+1)*k]?.hidup)}
  // barang berjalan menuju tempat yang sedang ada antreannya
  const isi=barang(4);T.forEach((o,i)=>{if(!i||!o.hidup)return;const A=pos[i-1],B=pos[i],P=[[A.a,bb(A.q)]];if(A.q!==B.q)P.push([ujung(A.q),bb(A.q)],[ujung(A.q),bb(B.q)]);P.push([B.a,bb(B.q)]);const pj=P.reduce((t,x,j)=>j?t+Math.abs(x[0]-P[j-1][0])+Math.abs(x[1]-P[j-1][1]):0,0),dt=pj/42,nb=Math.max(1,Math.round(pj/110)),jalur='M'+P.map(x=>p(x[0],x[1],13)).join('L');
    s+=[...Array(nb)].map((_,j)=>`<g ${gerak?'':`transform="translate(${p(...P.at(-1),13)})"`}>${ik(isi[(i+j)%isi.length],-14,-25,28)}${gerak?`<animateMotion dur="${dt.toFixed(1)}s" begin="${(-dt*j/nb).toFixed(1)}s" repeatCount="indefinite" path="${jalur}"/>`:''}</g>`).join('')});
  // gudang dan truk
  const gb=W+40,gd=D.tGudang,jj=D.tJalan;
  s+=klik(gd,bid([[G0,gb],[G0+GL,gb],[G0+GL,gb+GW],[G0,gb+GW]],'#dfe5ee')+bid([[G0,gb+GW,0],[G0+GL,gb+GW,0],[G0+GL,gb+GW,-12],[G0,gb+GW,-12]],'#9aa5b8')+bid([[G0,gb,0],[G0,gb+GW,0],[G0,gb+GW,-12],[G0,gb,-12]],'#b5bfce')+bid([[G0,gb,0],[G0+GL,gb,0],[G0+GL,gb,120],[G0,gb,120]],'#8fa3c7')+bid([[G0+GL,gb,0],[G0+GL,gb+GW,0],[G0+GL,gb+GW,120],[G0+GL,gb,120]],'#7288b3')+mrgA(G0+14,gb+6,g(0,-104,rakIsi(gd.n?bg:[],6,3,32)))+mrgB(G0+GL-6,gb+26,g(0,-100,rakIsi(gd.n?bg.slice().reverse():[],4,3,32)))+g(G0+130+gb+120,(gb+120-G0-130)/2,diam(3,'',{apron:'#f2b632'}))+(gd.n?ERP.gbrProd.kotak(G0+60+gb+110,(gb+110-G0-60)/2,34)+ERP.gbrProd.kotak(G0+92+gb+116,(gb+116-G0-92)/2,30):''));
  const tb=jb+jl/2+8,ta=Math.min(40,G0-190),tz=G0-86;
  s+=klik(jj,`<g ${gerak&&jj.n?'':`class="dm" transform="translate(${p(jj.n?tz-60:ta,tb)})"`}><g transform="matrix(1 -.5 0 1 0 0) scale(1.15)">${truk('','#0f7f95')}</g>${gerak&&jj.n?`<animateMotion dur="9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1;0;0" keyTimes="0;.42;.6;.6;1" path="M${p(ta-120,tb)}L${p(tz,tb)}"/>`:''}</g>`);
  // tanaman di depan
  const pot=(a,b)=>g(a+b,(b-a)/2,'<path d="M-13 0l-4-20h34l-4 20z" fill="#c9683f"/><path d="M0-20c-20-4-24-20-22-30 12 2 20 12 22 22 0-16 4-28 12-34 6 12 2 26-6 36 6-8 14-12 22-10-2 10-12 18-28 16z" fill="#3fae74"/>');
  s+=pot(-34,W-20)+pot(-34,30)+pot(L+34,W+18)+[[-40,W+215],[-210,W-40],[-250,W-190]].map(([a,b],i)=>pohon(a+b,(b-a)/2,1.3+i*.15,i%2?'#57bd7f':'#3fae74')).join('');
  // papan nama setiap tempat
  const cap=(o,no,x,y)=>{const nm=o.nama.length>22?o.nama.slice(0,21)+'…':o.nama,w=Math.max(o.jenis?118:148,nm.length*8.7+46),g0=w/2>84&&o.jenis?84-w/2:0;return klik(o,`<g transform="translate(${x} ${y})"><path d="M-7 23h14l-7 9z" fill="#fff"/><g transform="translate(${g0} 0)"><rect x="${-w/2}" y="-25" width="${w}" height="49" rx="9" fill="#fff"/><circle cx="${-w/2+17}" cy="-10" r="10.5" fill="${o.w}" stroke="none"/><text x="${-w/2+17}" y="-5.5" class="nt" style="font-size:12.5px">${no}</text><text x="${-w/2+33}" y="-4.5" class="b" style="font-size:15.5px">${esc(nm)}</text><text x="${-w/2+10}" y="16" class="b" style="font-size:16px">${Q(o.n)}</text><text x="${w/2-10}" y="15.5" class="r m" style="font-size:13.5px">${o.label}</text></g><path d="M-5.5 23h11" stroke="#fff" stroke-width="3.4"/></g>`)};
  T.forEach((o,i)=>{const{a,b}=pos[i];s+=cap(o,i+1,a+b,(b-a)/2-136)});s+=cap(jj,n+1,(jj.n?tz-60:ta)+tb,(tb-(jj.n?tz-60:ta))/2-104)+cap(gd,n+2,G0+GL/2+gb+20,(gb+20-G0-GL/2)/2-150);
  return `<div class="pn-g"><svg class="adg-g ptg pn-r" viewBox="${x0} ${y0} ${x1-x0} ${y1-y0}" role="group" aria-label="Ruang produksi">${s}</svg></div>`};
const JENIS=[[/potong|cutting/i,'potong'],[/sablon|bordir|print|dtf/i,'sablon'],[/persiapan/i,'siap'],[/revisi/i,'revisi'],[/kancing/i,'kancing'],[/benang/i,'benang'],[/steam|setrika|gosok/i,'steam'],[/seal|press/i,'sealer'],[/quality|qc|periksa/i,'periksa'],[/pack|kemas|plastik/i,'kemas'],[/lipat/i,'lipat'],[/jahit|obras|som/i,'jahit']],jenisP=n=>(JENIS.find(([r])=>r.test(n))||[0,'jahit'])[1];
// ---- hitungan: gabungan semua pesanan yang dipilih ----
const hitung=()=>{const P=PR.pesanan(),X=ui.so?P.filter(x=>x.nomor===ui.so):P,J=X.flatMap(PR.jalurSo),m=new Map(),hari=kini(),kerja=new Set(PR.laporan().filter(x=>x.tanggal===hari).flatMap(x=>x.barang.map(b=>b.proses)));
  for(const j of J)j.L.forEach((y,i)=>{const o=m.get(y.n)||{n:y.n,tunggu:0,selesai:0,rijek:0,qo:0,siapa:new Set(),l:[]};o.tunggu=b3(o.tunggu+y.tunggu);o.selesai=b3(o.selesai+y.selesai);o.rijek=b3(o.rijek+y.rijek);o.qo=b3(o.qo+y.qo);y.siapa.forEach(s=>o.siapa.add(s));if(y.tunggu||y.selesai)o.l.push({j,y});m.set(y.n,o)});
  const S=PR.urutP(m.keys()).map(n=>m.get(n)),tanpa=J.filter(j=>!j.L.length),ak=k=>jml(J,j=>j[k]),pl=k=>J.filter(j=>j[k]>0).map(j=>({j,q:j[k]}));
  return{P,X,J,S,kerja,tanpa,qty:jml(J,j=>j.b.qs),siap:ak('siap'),jalan:ak('jalan'),gudang:ak('gudang'),lSiap:pl('siap'),lJalan:pl('jalan'),lGudang:pl('gudang')}};
let H=null;
const WR={jl:'#0f7f95',tg:'#b06a00',ok:'#0c7d4f',ks:'#8a93a6'};
halaman.pantau={judul:'Pantau Produksi',dok:'produksi/produksi',siap:()=>PR.siap()&&halaman.kirim.siap(),
  tampil(){if(PR.belum())return halaman.kirim.tampil();H=hitung();if(ui.so&&!H.X.length){ui.so='';H=hitung()}const{P,X}=H,kosong=!P.length,dik=jml(H.S,s=>s.tunggu);
    // belum ada pesanan: ruangnya tetap terlihat, memakai daftar proses PT ini
    const S=kosong?PR.daftarProses().map(n=>({n,tunggu:0,selesai:0,qo:0,l:[]})):H.S,kls=s=>s.tunggu?H.kerja.has(s.n)?'jl':'tg':s.selesai>=s.qo&&s.qo?'ok':'ks',t=(kls,x)=>({kls,w:WR[kls],...x});
    const T=[t(kosong?'ks':'jl',{jenis:'pesan',nama:'Pesanan',n:H.qty,label:'dipesan',k:kosong?'':'pesan'}),...S.map(s=>t(kls(s),{jenis:jenisP(s.n),nama:namaP(s.n).replace(/^\d+ /,''),n:s.tunggu,label:'menunggu',hidup:s.tunggu>0,k:s.l.length?'p'+s.n:''})),t(H.siap?'tg':'ks',{jenis:'siapkirim',nama:'Siap dikirim',n:H.siap,label:'pcs',hidup:H.siap>0,k:H.siap?'siap':''})];
    requestAnimationFrame(()=>{const g=document.querySelector('.pn-g');if(g)g.scrollLeft=ui.x??(g.scrollWidth-g.clientWidth)*.28});
    return `<section class="pns0"><div class="kpala"><h2>Ruang produksi</h2>${P.length>1?`<select id="pn-so" aria-label="Pesanan"><option value="">Semua pesanan berjalan (${N(P.length)})</option>${P.map(x=>`<option value="${x.nomor}" ${x.nomor===ui.so?'selected':''}>${x.nomor}, ${esc(PR.nama(x))}</option>`).join('')}</select>`:''}<span class="pnl"><i class="jl"></i>Dikerjakan hari ini<i class="tg"></i>Menunggu<i class="ok"></i>Selesai<i class="ks"></i>Belum ada barang</span></div>${ruang(T,{kosong,X,dik,siap:H.siap,gudang:H.gudang,tJalan:t(H.jalan?'jl':'ks',{nama:'Ke gudang',n:H.jalan,label:'di jalan',k:H.jalan?'jalan':''}),tGudang:t(H.gudang&&H.gudang>=H.qty?'ok':H.gudang?'jl':'ks',{nama:'Gudang',n:H.gudang,label:'diterima',k:H.gudang?'gudang':''})})}
    ${kosong?'<p class="mut ket">Belum ada pesanan yang diproduksi. Setelah ada, barangnya terlihat bergerak dari satu proses ke proses berikutnya.</p>':H.tanpa.length?`<p class="mut ket">${N(new Set(H.tanpa.map(j=>j.b.kode)).size)} produk belum punya proses, jadi belum terlihat di jalurnya.</p>`:''}</section>
    ${kosong?'':`<section><div class="kpala"><h2>Kemajuan setiap pesanan<span class="jm">${N(X.length)}</span></h2></div><div class="pno">${X.map(x=>{const th=PR.tahap(x);return `<article><div class="kpala"><h3>${x.nomor} ${pill(th,halaman.so.TAHAP[th])}</h3><span class="mut">${esc(PR.nama(x))}, ${tgl(x.tanggal)}</span></div><p class="bt">${PR.batang(PR.maju(x),100)}</p>${x.br.length===1?`<p class="kbp"><b>${esc(x.br[0].nama)}</b> <span class="mut nop">${Q(x.br[0].qs)} ${esc(x.br[0].us)}</span></p>`:''}${PR.jejak(x)}</article>`}).join('')}</div></section>`}`},
  ganti(t){if(t.id==='pn-so'){ui.so=t.value;render()}}};
// di HP gambarnya digeser; letaknya diingat saat data diperbarui
document.addEventListener('scroll',e=>{if(e.target.classList?.contains('pn-g'))ui.x=e.target.scrollLeft},true);
aksi['pn-lihat']=b=>bukaForm('pantaulihat',{t:b.dataset.k});
document.addEventListener('keydown',e=>{const b=e.target.closest?.('.pn-t[data-a]');if(b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();aksi['pn-lihat'](b)}});
form.pantaulihat={isi(F){const t=F.t,s=t[0]==='p'&&t!=='pesan'?H.S.find(s=>'p'+s.n===t):null,D={pesan:['Pesanan di jalur ini',H.J.map(j=>({j,q:j.b.qs})),'Dipesan'],siap:['Siap dikirim ke gudang',H.lSiap,'Siap dikirim'],jalan:['Menunggu diterima gudang',H.lJalan,'Di jalan'],gudang:['Sudah diterima gudang',H.lGudang,'Diterima']}[t],l=s?s.l.map(({j,y})=>({j,q:y.tunggu,y})).sort((a,b)=>b.q-a.q):D?.[1]||[];
  return `${kepala(s?esc(namaP(s.n)):D[0])}<div class="scroll"><table class="stack"><thead><tr><th>No SO</th><th>Untuk</th><th>Produk</th><th class="r">${s?'Menunggu':D[2]}</th>${s?'<th class="r">Selesai</th><th class="r">Rijek</th><th>Dikerjakan</th>':''}</tr></thead><tbody>${l.map(({j,q,y})=>`<tr><td data-l="No SO">${j.x.nomor}</td><td data-l="Untuk">${esc(PR.nama(j.x))}</td><td data-l="Produk"><b>${esc(j.b.nama)}</b></td><td data-l="Jumlah" class="r"><b>${q?Q(q):'–'}</b></td>${y?`<td data-l="Selesai" class="r">${Q(y.selesai)}</td><td data-l="Rijek" class="r">${y.rijek?`<span class="neg">${Q(y.rijek)}</span>`:'–'}</td><td data-l="Dikerjakan">${esc(y.siapa.join(', '))||'–'}</td>`:''}</tr>`).join('')}</tbody></table></div><p class="salah" id="salah" role="alert"></p><div class="kaki">${btn('tutup','Tutup')}</div>`},async simpan(){}};
}
