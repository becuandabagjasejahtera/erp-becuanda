// Tema bergerak: ikon berwarna di bar menu, langit dan jalan kecil di bar menu, dan pemandangan di halaman masuk.
// Ikonnya digambar sendiri di kotak 32 x 32. Bagian yang bergerak diberi kelas a1, a2, a3; gerakannya di app.css menurut data-m.
{
const{$,esc}=ERP,A=ERP.adegan.alat,{G,RUPA,orang,motor,pohon,awan,gedung,toko,gudangG,truk,kucing,langit,simpan}=A,B=k=>ERP.ikonB.svg(k);
const p=(d,f='none',x='')=>`<path d="${d}" fill="${f}" ${x}/>`, c=(x,y,r,f,k='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${k}/>`, a=(n,h)=>`<g class="a${n}">${h}</g>`, r=(x,y,w,h,f,q=2)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}"/>`;
const koin=(x,y,q=6)=>c(x,y,q,'#ffc93c')+c(x,y,q*.5,'none','stroke="#b97a06" stroke-width="1.3"'), uang=(x,y)=>r(x,y,20,12,'#7fd39b')+c(x+10,y+6,3,'#e6f8ec'), kertas=(x,y,w,h)=>r(x,y,w,h,'#fff',2.5);
const dus=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s/32})">${B('Kotak')}</g>`, panah=(d,w)=>p(d,'none',`stroke="${w}" stroke-width="3.4"`), garis=(d,w='#9aa5b8')=>p(d,'none',`stroke="${w}" stroke-width="2"`);
const naik='M16 27V15M11 19l5-5 5 5', part=()=>typeof PT!=='undefined'&&/part|motor/i.test(PT.kode);
const M={
  // kelompok
  dash:()=>a(1,r(4,17,6.5,10,'#257de0'))+a(2,r(12.7,10,6.5,17,'#f2b632'))+a(3,r(21.5,5,6.5,22,'#e76624'))+p('M2.5 28h27'),
  master:()=>a(1,p('M6 6c0-4 20-4 20 0v5c0 4-20 4-20 0z','#b58cf0')+p('M6 6c0 4 20 4 20 0'))+a(2,p('M6 14c0 4 20 4 20 0v5c0 4-20 4-20 0z','#8e5be0'))+p('M6 22c0 4 20 4 20 0v4c0 4-20 4-20 0z','#6b35c4'),
  beli:()=>a(2,dus(11,1,13))+a(1,p('M2.5 6h4l4 15h14l4-11H8','#ffb26b')+p('M12 14.5h14')+c(12,26.5,2.6,'#fff')+c(23,26.5,2.6,'#fff')),
  jual:()=>p('M6 14h20v14H6z','#fff3d9')+p('M17 18h6v10h-6z','#d9a566')+r(9,18,5,5,'#bfe3f7',1)+a(1,p('M4 6h24l1.5 7a4 4 0 0 1-6 1 5 5 0 0 1-7.5 0 5 5 0 0 1-7.5 0 4 4 0 0 1-6-1z','#1f9d63')+p('M12 6l-1 8.5M20 6l1 8.5')),
  pos:()=>r(9,3,13,8,'#bfe3f7')+p('M15.5 11v3')+p('M7 14h18l3 8H4z','#17a2b1')+garis('M10.5 18h2M15 18h2M19.5 18h2','#fff')+a(1,r(4,22,24,6.5,'#0a5f69')+garis('M13 25.3h6','#fff'))+a(2,koin(25,6,4)),
  prod:()=>p('M3 28V13l8 5v-5l8 5V6h9v22z','#8fc7e8')+r(21,3,5,6,'#e76624',1)+a(1,r(7,21,4,4,'#fff',.5)+r(14,21,4,4,'#fff',.5)+r(21,21,4,4,'#ffc93c',.5)),
  gudang:()=>p('M3 28V12L16 4l13 8v16z','#ffe6a3')+p('M1.5 13 16 3.5 30.5 13','none','stroke-width="3"')+r(8,15,16,13,'#5b4a1c',1)+a(1,dus(9,15.5,13)),
  keu:()=>a(1,koin(20,8,5.5))+p('M4 11h22a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z','#ef6f9e')+p('M20 17h9v6h-9a3 3 0 0 1 0-6z','#fff')+c(21.5,20,1.1,G),
  atur:()=>a(1,B('Gir').replace(/#9fb0c6/g,'#93a4c0')),
  // sub menu
  'dash-jual':()=>B('Toko'),'dash-keu':()=>r(4,5,24,21,'#5b6b8c',3)+r(7.5,8.5,17,14,'#c9d3e6',1.5)+c(16,15.5,4.5,'#f2b632')+p('M16 11v9M11.5 15.5h9')+p('M8 26v2.5M24 26v2.5'),'dash-gudang':()=>p('M4 4v25M28 4v25M4 15h24M4 27h24')+dus(6,4,10)+dus(16,4,10)+dus(11,16,10),
  coa:()=>r(4,4,10,7,'#b58cf0')+r(18,12.5,10,6,'#ffd98a')+r(18,22,10,6,'#8fd3b0')+p('M9 11v14h9M9 15.5h9'),
  proses:()=>B('Gir'),produk:()=>B(part()?'Ban':'Kaos'),customer:()=>B('Orang'),material:()=>B(part()?'Oli':'Kain'),
  vendor:()=>p('M4 28V8h5v9l7-5v5l7-5v5l5-4v15z','#ffb26b')+r(12,21,4,4,'#fff',1)+r(20,21,4,4,'#fff',1)+a(1,c(8,4.5,2,'#dfe5ee')),
  pr:()=>r(6,5,20,24,'#ffb26b',3)+kertas(9,9,14,17)+r(11.5,3,9,5,'#5d6780',1.5)+panah('M12 17l3 3.5 5.5-6','#1f9d63'),po:()=>kertas(6,3,17,24)+garis('M10 9h9M10 13h9M10 17h5')+c(22.5,22.5,6.5,'#e76624')+panah('M20 22.5h5M23 20l2.5 2.5-2.5 2.5','#fff'),
  marketplace:()=>B('Hp'),rekap:()=>B('Hp')+r(3,20,5,8,'#8fbdf0',1)+r(24,14,5,14,'#1f9d63',1),so:()=>p('M7 3h18v25l-3-2.5-3 2.5-3-2.5-3 2.5-3-2.5L7 28z','#fff')+garis('M11 9h10M11 13.5h10')+garis('M11 18.5h5','#1f9d63'),
  struktur:()=>p('M16 12v5M6 22v-5h20v5')+r(10.5,3,11,9,'#ffc93c')+a(1,r(2,21,8.5,8,'#5fb7ea')+r(12,21,8.5,8,'#7fdcb0')+r(22,21,8.5,8,'#ef6f9e'))+p('M16 17v4'),kebutuhan:()=>kertas(5,4,18,24)+garis('M9 11l1.4 1.4 2.2-2.8M9 17l1.4 1.4 2.2-2.8','#1f9d63')+garis('M15 11.5h5M15 17.5h5')+a(1,dus(18,18,12)),produksi:()=>r(3,24,26,5,'#c98d4e',1)+p('M6 23V8h20v15h-7V14h-7v2H8v7z','#fff')+a(1,garis('M10 16v7','#e76624'))+c(23,11,2.4,'#e76624')+r(9,4,5,4,'#ef6f9e',1),
  'so-produksi':()=>p('M7 3h18v25l-3-2.5-3 2.5-3-2.5-3 2.5-3-2.5L7 28z','#fff')+garis('M11 9h10M11 13.5h10')+a(1,p('M14 27v-8l5 3v-3l5 3v-3l5 3v5z','#5fb7ea')),kirim:()=>dus(2,10,17)+a(1,p('M20 14h5V9l6 7-6 7v-5h-5z','#0f7f95')),pantau:()=>r(2,22,28,5,'#5d6780',2)+a(1,dus(4,11,11)+dus(17,11,11))+c(9,29,1.8,'#dfe5ee')+c(16,29,1.8,'#dfe5ee')+c(23,29,1.8,'#dfe5ee')+c(16,5,3,'#1f9d63'),
  hris:()=>c(11,10,4.6,'#ffd9b0')+a(1,p('M3 27c0-14 16-14 16 0z','#93a52a'))+a(2,r(19,9,10,15,'#fff')+garis('M21.5 13h5M21.5 17h5M21.5 21h3')),
  absensi:()=>r(5,3,14,26,'#3b4a78',3)+r(7,6,10,18,'#e6f3fb',1)+a(1,p('M22 24c-5-6-6-8-6-11a6 6 0 0 1 12 0c0 3-1 5-6 11z','#e5674f')+c(22,13,2.2,'#fff')),
  kasbon:()=>kertas(5,4,17,22)+garis('M8 9h10M8 13h10M8 17h6')+a(1,koin(22,22,6.5)),
  'data-gaji':()=>kertas(4,4,18,23)+garis('M8 10h9M8 14h9M8 18h5')+a(1,uang(12,14)),
  penggajian:()=>a(1,uang(8,3))+kertas(6,11,20,17)+garis('M9 16h13M9 20h13M9 24h7'),
  'atur-sdm':()=>a(1,p('M16 28C7 17 5 14 5 11a11 11 0 0 1 22 0c0 3-2 6-11 17z','#93a52a'))+c(16,11,4.4,'#fff'),
  karyawan:()=>B('Orang')+r(20,3,9,7,'#fff',1.5)+garis('M22 6.5h5','#0f7f95'),
  siapkan:()=>p('M7 4h18v25H7z','#fff')+p('M12 2h8v5h-8z','#f2b632')+garis('M15 12h7M15 17h7M15 22h7')+garis('M9.5 12l1.2 1.3 2-2.6M9.5 17l1.2 1.3 2-2.6','#1f9d63'),packing:()=>dus(4,9,22)+garis('M9 20v5M12 20v5M14 20v5M18 20v5M20 20v5M23 20v5'),
  masuk:()=>dus(4,9,22)+a(1,p('M20 2h5v7h4l-6.5 7L16 9h4z','#1f9d63')),keluar:()=>dus(4,9,22)+a(1,p('M20 16h5V9h4l-6.5-7L16 9h4z','#e76624')),'keluar-produksi':()=>B('Benang'),
  retur:()=>dus(8,8,21)+p('M3 13C4 5 13 2 19 6','none','stroke="#c4202c" stroke-width="3.2"')+p('M0 10l3.5 5.5L8 11z','#c4202c','stroke="#c4202c" stroke-width="1"'),stok:()=>M['dash-gudang'](),opname:()=>dus(2,12,18)+a(1,r(15,4,14,19,'#fff',2)+r(19,2,6,4,'#f2b632',1)+garis('M18 11l1.3 1.4 2.2-2.8M18 17l1.3 1.4 2.2-2.8','#1f9d63')+garis('M23.5 11.5h3M23.5 17.5h3')),
  settle:()=>B('Hp')+koin(23,21,6),'uang-muka':()=>kertas(3,3,17,23)+garis('M7 8h9M7 12.5h9M7 17h5')+a(1,uang(12,17))+koin(25,12,5),
  kas:()=>uang(8,6)+uang(4,12)+koin(23,23,6),jurnal:()=>p('M16 8C12 5 7 5 3 6v19c4-1 9-1 13 2 4-3 9-3 13-2V6c-4-1-9-1-13 2z','#fff')+p('M16 8v19')+garis('M6.5 11h6M6.5 15h6','#257de0')+garis('M19.5 11h6M19.5 15h6','#e76624'),
  manual:()=>kertas(4,5,18,23)+garis('M8 11h9M8 15.5h7')+p('M14 23.5l1.5-5L25 6l4.5 3.5-9.5 12.5z','#f2b632'),'laba-rugi':()=>r(4,18,5,9,'#8fbdf0',1)+r(12,13,5,14,'#257de0',1)+r(20,16,5,11,'#8fbdf0',1)+panah('M4 12l8-6 6 4 9-7','#1f9d63')+p('M2.5 28h27'),
  'arus-kas':()=>panah('M4 11h20M19 5.5l5.5 5.5-5.5 5.5','#1f9d63')+panah('M28 22H8M13 16.5 7.5 22l5.5 5.5','#e76624'),
  'analisa-keu':()=>kertas(3,3,19,25)+r(6.5,17,3.2,7,'#8fbdf0',1)+r(11,13,3.2,11,'#257de0',1)+r(15.5,9,3.2,15,'#1f9d63',1)+a(1,c(21,18,6.5,'#dff1fb')+p('M26 23l4.5 4.5','none','stroke-width="3.6"')+p('M18 19l2.3 2 3.6-4.6','none','stroke="#1f9d63" stroke-width="2.4"')),
  neraca:()=>p('M16 5v21M10 28h12','none','stroke-width="2.6"')+a(1,p('M5 9h22')+p('M5 9l-4 9h8zM27 9l-4 9h8z','#fff')+p('M.5 18h9c-1 4-8 4-9 0z','#ef6f9e')+p('M22.5 18h9c-1 4-8 4-9 0z','#8e5be0')),
  cair:()=>r(4,8,24,16,'#8fe0a8')+r(12,12,8,8,'#fff')+p('M16 2v6M13 5l3-3 3 3','none','stroke-width="2.4"'),
  riwayat:()=>r(5,4,22,24,'#8fbdf0')+p('M16 10v6l4 3','none','stroke-width="2.6"')+p('M9 24h14','none','stroke-width="2"'),
  layanan:()=>r(4,9,24,16,'#ffc93c')+p('M4 10l12 9 12-9','none','stroke-width="2.4"'),
  kunci:()=>p('M10 14V9a6 6 0 0 1 12 0v5','none','stroke-width="2.6"')+r(6,14,20,14,'#ffc93c')+r(14.5,19,3,5,'#1c2333'),
  aturan:()=>r(4,5,15,24,'#8fbdf0')+r(19,13,9,16,'#ffc93c')+[9,14,19].map(y=>r(7.5,y,3,3,'#fff',.5)+r(12.5,y,3,3,'#fff',.5)).join('')+p('M2 29h28','none','stroke-width="2.6"')+garis('M22 18h3M22 22h3','#1c2333'),
  umum:()=>[7,16,25].map((y,i)=>p(`M4 ${y}h24`,'none','stroke-width="3"')+c([20,11,22][i],y,3.6,['#ffc93c','#5fb7ea','#7df0b2'][i])).join(''),
  pengguna:()=>B('Kunci'),dokumen:()=>kertas(9,2,14,10)+r(4,11,24,12,'#5d6780',3)+c(24,15,1.3,'#7df0b2')+kertas(9,18,14,11)+garis('M12 22h8M12 25.5h5'),
  // kartu di dashboard
  uang:()=>uang(6,5)+uang(6,14)+koin(24,24,5),laba:()=>M['laba-rugi'](),pesanan:()=>M.beli(),rata:()=>M.so(),piutang:()=>koin(16,9,7)+p('M3 19h7l7 3h6c3 0 3 4 0 4h-6','#f0c39f')+p('M3 18v11h5V18z','#1f9d63')+p('M8 28l9 2 12-6c-1-3-3-3-5-2','#f0c39f'),
  hutang:()=>r(3,8,26,18,'#ffb26b',3)+r(3,12.5,26,4.5,G,0)+garis('M7 21.5h6','#fff'),awas:()=>a(1,p('M16 4 29 27H3z','#ffc93c')+p('M16 12v7M16 23v.1','none','stroke-width="3"'))
};
const ada={};ERP.ikonM=k=>M[k]?ada[k]??=`<svg class="im" data-m="${k}" viewBox="0 0 32 32" aria-hidden="true">${M[k]()}</svg>`:'';
// ---- bar menu: awan di atas, jalan kecil di bawah ----
const sisi=$('sisi'),lat=$('latar');
const lewat=(k,y,isi,d,t,x='')=>`<g class="${k}" style="animation-duration:${d}s;animation-delay:${-t}s;${x}"><g transform="translate(0 ${y})">${isi}</g></g>`, org=(i,x='')=>`<g class="org">${orang(RUPA[i],x)}</g>`;
const bintang=(W,n,h)=>`<g class="bt">${[...Array(n)].map((_,i)=>`<circle cx="${(i*71+17)%W}" cy="${5+(i*29)%h}" r="${1+i%3*.4}"/>`).join('')}</g>`;
const atasSisi=()=>`<svg class="adg-g" viewBox="0 0 250 120" preserveAspectRatio="xMidYMin slice">${bintang(250,14,70)}<g class="mth" transform="translate(212 22) scale(.62)"><circle r="21"/><path d="M-6-8h.1M7 5h.1M-3 10h.1"/></g>${awan(18,20,.62,22)}${awan(120,14,.5,30)}${awan(170,88,.6,26)}</svg>`;
const bawahSisi=()=>`<svg class="adg-g" viewBox="0 0 250 150" preserveAspectRatio="xMidYMax slice">${bintang(250,12,40)}<g transform="translate(0 30) scale(.62)">${gedung(404,140)}</g>${pohon(30,118,.62,'#3fae74')}${pohon(226,118,.52,'#57bd7f')}<g transform="translate(128 118) scale(.6)">${toko(ERP.adegan.toko()||'Toko',[])}<g transform="translate(66 -139)">${kucing}</g></g><path d="M-5 117H255V131H-5z" class="trt"/><path d="M-5 131H255V160H-5z" class="jln"/><path d="M0 142H250" class="mrk" style="stroke-dasharray:14 12;stroke-width:2"/>
  ${lewat('lw',126,`<g transform="scale(.6)">${org(1)}</g>`,17,3)}${lewat('lw bl',128,`<g transform="scale(-.6 .6)">${org(2,'')}</g>`,21,9)}${lewat('lw',147,`<g transform="scale(.6)">${motor()}</g>`,9,2)}${lewat('lw',148,`<g transform="scale(.55)">${truk('','#e5674f')}</g>`,14,8)}</svg>`;
// ---- halaman masuk: toko, gudang, kurir, dan truk di belakang kotak login ----
function gambarLatar(){const W=innerWidth,H=innerHeight,s=W<760?.8:1.25,w=W/s,h=H/s,y=h-70,kc=W<760;
  lat.innerHTML=`<svg class="adg-g" viewBox="0 0 ${w} ${h}">${bintang(w,46,h*.55)}<g class="mth" transform="translate(${w*.84} ${h*.16}) scale(1.3)"><circle r="21"/><path d="M-6-8h.1M7 5h.1M-3 10h.1"/></g>${awan(w*.1,h*.16,1.5,30)}${awan(w*.36,h*.09,1,44)}${awan(w*.62,h*.2,1.3,36)}${awan(w*.9,h*.34,1,52)}${gedung(w,y)}${kc?`<g transform="translate(${w*.5} ${y+2})">${toko(ERP.adegan.toko()||'Toko',[])}</g>`:`${pohon(w*.17-190,y+3,1.05,'#3fae74')}<g transform="translate(${w*.19} ${y+2})">${toko(ERP.adegan.toko()||'Toko',[])}<g transform="translate(72 -138)">${kucing}</g></g>${pohon(w*.36,y+3,.9,'#57bd7f')}${pohon(w*.64,y+3,1,'#3fae74')}<g transform="translate(${w*.83} ${y+2})">${gudangG([B('Kotak')])}</g>`}
  <path d="M-5 ${y+1}H${w+5}V${y+24}H-5z" class="trt"/><path d="M-5 ${y+24}H${w+5}V${h+5}H-5z" class="jln"/><path d="M0 ${y+48}H${w}" class="mrk"/>${[[1,24,2],[4,30,17],[3,27,9]].map(([i,d,t])=>lewat('lw',y+14+i,org(i,i===4?'':''),d*Math.max(.5,w/1150),t)).join('')}${lewat('lw bl',y+19,`<g transform="scale(-1 1)">${org(5)}</g>`,28*Math.max(.5,w/1150),12)}${lewat('lw',y+54,motor(),12,3)}${lewat('lw',y+56,motor(),15,11)}${lewat('lw',y+57,truk('','#2b6fd0'),19,7)}</svg>`;lat.style.setProperty('--jr',w+240+'px')}
// bar kiri layar penuh kasir: toko lebih besar, pembeli membawa belanjaan, kurir lewat
ERP.gambarKasir=()=>{const br=['Hijab','Kemeja','Dress','Tas'].map(k=>part()?B(['Oli','Ban','Busi','Helm'][['Hijab','Kemeja','Dress','Tas'].indexOf(k)]):B(k)),bawa=(i,w)=>`<g transform="scale(.82)">${org(i,ERP.adegan.alat.tas(w))}</g>`;return{langit:langit(),atas:`<svg class="adg-g" viewBox="0 0 232 150" preserveAspectRatio="xMidYMin slice">${bintang(232,16,95)}<g class="mth" transform="translate(196 26) scale(.7)"><circle r="21"/><path d="M-6-8h.1M7 5h.1M-3 10h.1"/></g>${awan(10,24,.7,22)}${awan(96,16,.55,30)}${awan(160,112,.65,26)}</svg>`,
  bawah:`<svg class="adg-g" viewBox="0 0 232 330" preserveAspectRatio="xMidYMax slice">${bintang(232,14,120)}${awan(20,92,.7,34)}${awan(150,68,.55,27)}<g transform="translate(-12 60) scale(.92)">${gedung(290,212)}</g>${pohon(14,256,.95,'#3fae74')}${pohon(222,257,.8,'#57bd7f')}<g transform="translate(118 256) scale(.82)">${toko(ERP.adegan.toko()||'Toko',br)}<g transform="translate(66 -139)">${kucing}</g></g><path d="M-5 255H237V279H-5z" class="trt"/><path d="M-5 279H237V340H-5z" class="jln"/><path d="M0 304H232" class="mrk" style="stroke-dasharray:18 14;stroke-width:2.5"/>
  ${lewat('lw',272,bawa(1,'#ef6f9e'),16,3)}${lewat('lw bl',275,`<g transform="scale(-1 1)">${bawa(2,'#f2b632')}</g>`,21,9)}${lewat('lw',274,bawa(4,'#5a9be8'),25,17)}${lewat('lw',305,`<g transform="scale(.8)">${motor()}</g>`,9,2)}${lewat('lw',326,`<g transform="scale(.75)">${truk('','#e5674f')}</g>`,15,8)}</svg>`}};
const terbuka=()=>!!document.querySelector('#gerbang.penuh[open]');let jamKini='';
ERP.tema=()=>{const mati=simpan('adegan')==='0',j=langit();document.body.classList.toggle('tnp',mati);
  if(jamKini!==j){for(const e of[sisi,lat,$('pbar')].filter(Boolean)){e.classList.remove('pagi','siang','sore','malam');e.classList.add(j)}jamKini=j}
  if(mati){$('awn')?.remove();$('pem')?.remove();lat.innerHTML='';return}
  if(!$('awn'))sisi.insertAdjacentHTML('afterbegin',`<div id="awn" aria-hidden="true">${atasSisi()}</div>`);
  const n=ERP.adegan.toko();if(!$('pem')||$('pem').dataset.n!==n){$('pem')?.remove();sisi.insertAdjacentHTML('beforeend',`<div id="pem" data-n="${esc(n)}" aria-hidden="true">${bawahSisi()}</div>`);lat.innerHTML=''}
  if(sisi.lastElementChild!==$('pem'))sisi.append($('pem'));
  if(terbuka()){if(!lat.innerHTML)gambarLatar()}else lat.innerHTML=''};
ERP.tema();let tu;addEventListener('resize',()=>{clearTimeout(tu);tu=setTimeout(()=>{if(terbuka()&&lat.innerHTML)gambarLatar()},200)});
setInterval(ERP.tema,30000);const amati=new MutationObserver(ERP.tema);amati.observe(sisi,{childList:true});
addEventListener('load',()=>{const g=$('gerbang');if(g)amati.observe(g,{attributes:true,attributeFilter:['open','class']});ERP.tema()});
}
