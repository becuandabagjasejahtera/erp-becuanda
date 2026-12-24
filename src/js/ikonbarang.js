// Gambar kecil berwarna untuk setiap barang, dipilih dari namanya. Warna kainnya ikut warna di nama barang (rupa.js).
// Pakaian, bahan, dan sparepart motor. Yang tidak dikenali memakai gambar kotak, jadi tidak ada yang perlu diisi tambahan.
{
const{esc}=ERP;
// w = warna barang, d = warna garis di dalamnya supaya tetap terlihat di kain gelap
const lp=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`, p=(d,f='none',x='')=>`<path d="${d}" fill="${f}" ${x}/>`, gr=(d,c,x='')=>`<path d="${d}" fill="none" stroke="${c}" ${x}/>`;
const gigi=(n,a,b,c)=>{let s='';for(let i=0;i<n;i++){const t=i*2*Math.PI/n,u=Math.PI/n;for(const[r,o]of[[a,-.55],[b,-.3],[b,.3],[a,.55]])s+=(s?'L':'M')+(c+r*Math.cos(t+o*u)).toFixed(1)+' '+(c+r*Math.sin(t+o*u)).toFixed(1)}return s+'z'};
const GBR={
Kaos:['#5a9be8',(w,d)=>p('M11 5 4 8.5l2.5 6L10 13.5V27h12V13.5l3.5 1L28 8.5 21 5c-1.5 3.5-8.5 3.5-10 0z',w)+gr('M12 17.5h5M12 20.5h8',d)],
Kemeja:['#e9eef6',(w,d)=>p('M11 5 5 8 3.5 21l4 .5 2-8V28h13V13.5l2 8 4-.5L27 8l-6-3-5 4z',w)+gr('M16 9v19M18.5 15h2.5v3.5h-2.5z',d)+p('M11 5l1.5 6L16 9l3.5 2L21 5',w)],
Hoodie:['#8f98a8',(w,d)=>p('M10.5 9 5 11.5 3.5 24l4 .5 2-7V28h13V17.5l2 7 4-.5L27 11.5 21.5 9z',w)+p('M9.5 10c0-8 13-8 13 0-2 4.5-11 4.5-13 0z',w)+gr('M12.5 9.5c1-3 6-3 7 0M14 13v4M18 13v4M11.5 25l1.5-4h6l1.5 4',d)],
Celana:['#4e6d92',(w,d)=>p('M9 4h14l2.5 24h-7L16 13l-2.5 15h-7z',w)+gr('M8.7 8h14.6M16 8v5',d)],
Rok:['#c9628a',(w,d)=>p('M11 5h10l6 21c-6 2.5-16 2.5-22 0z',w)+gr('M10.2 8.5h11.6M13.5 9 11 26M18.5 9 21 26',d)],
Dress:['#a067c4',(w,d)=>p('M12 3v3.5l2 7L7 28h18l-7-14.5 2-7V3c0 4-8 4-8 0z',w)+gr('M14 13.5h4M13 19l-2 8M19 19l2 8',d)],
Hijab:['#e6c9a8',(w,d)=>p('M16 3C10 3 7.5 7.5 7.5 13c0 7-1.5 10-3.5 14 7 2.5 17 2.5 24 0-2-4-3.5-7-3.5-14C24.5 7.5 22 3 16 3z',w)+p('M16 7.5c-3 0-4.7 2.2-4.7 5.3S13.3 19 16 19s4.7-3 4.7-6.2S19 7.5 16 7.5z','#f0c39f')+gr('M10 24c5 0 9-2 11-6',d)],
Mukena:['#f7f3ea',(w,d)=>p('M16 3c-5 0-7.5 3.5-7.5 8C8.5 18 5 23 4 28h24c-1-5-4.5-10-4.5-17 0-4.5-2.5-8-7.5-8z',w)+p('M16 7c-2.7 0-4 2-4 4.5S13.7 16 16 16s4-2 4-4.5S18.7 7 16 7z','#f0c39f')+gr('M7 23.5c5 2 13 2 18 0',d)],
Set:['#5fb394',(w,d)=>p('M9 4 4.5 6.5 6 11l2-.5V17h9v-6.5l2 .5 1.5-4.5L16 4c-1.5 2-5.5 2-7 0z',w)+p('M17 15h9l2 13h-4.5l-2-7-2 7H15z','#4e6d92')],
Sepatu:['#e5674f',(w,d)=>p('M4 11c3 2 6 1 8-1l7 7c3 1.5 8 1.5 9 6v2H4z',w)+p('M4 23h24v3.5H4z','#fff')+gr('M13 13l3-1.5M15.5 15.5l3-1.5',d)],
Topi:['#3f6df0',(w,d)=>p('M6 20c0-15 18-15 18 0z',w)+p('M20 18c5 0 8 2 9 5-6-1.5-14-2-23-3z',w)+gr('M15 8.8c-2 3-2.5 7-2 11',d)],
Tas:['#c98d4e',(w,d)=>p('M11 13V9a5 5 0 0 1 10 0v4')+p('M6 11h20l2 16H4z',w)+gr('M11 15v1M21 15v1',d)],
Kain:['#6fa8dc',(w,d)=>p('M5 9h17v15H5z',w)+p('M5 9c-3 0-3 15 0 15s3-15 0-15z','#fff')+p('M22 9c4 0 5 4 5 9l1 10c-3-1.5-5-1-7 0l1-4z',w)+gr('M9 13h9M9 17h9',d)],
Benang:['#e58ab0',(w,d)=>p('M10 8h12l2 16H8z',w)+p('M8 4h16v4H8zM7 24h18v4H7z','#e2bd8c')+gr('M9.7 12l12.6 2M9.3 16l13.5 2M8.8 20l14 2',d)],
Kancing:['#f2b632',(w,d)=>lp(16,16,11.5,w)+`<circle cx="16" cy="16" r="8" fill="none" stroke="${d}"/>`+[[13,13],[19,13],[13,19],[19,19]].map(a=>lp(a[0],a[1],1.3,'#1c2333')).join('')],
Resleting:['#8f98a8',(w,d)=>p('M8 3h6v26H8zM18 3h6v26h-6z','#5a7be8')+gr('M16 3v26','#1c2333','stroke-width="4" stroke-dasharray="2 1.5"')+p('M13 13h6v5l-1.5 2v5h-3v-5L13 18z','#f2b632')],
Kemasan:['#e8f1fa',(w,d)=>p('M7 6h18v22H7z',w)+p('M7 6l3-3h12l3 3z','#c9dbef')+gr('M11 12h10M11 16h10M11 20h6',d)],
Label:['#f6d98b',(w,d)=>p('M4 14 14 4h13v13L17 27z',w)+lp(22.5,9,2,'#fff')+gr('M11 15l6 6M14 12l6 6',d)],
Baut:['#b9c2d0',(w,d)=>p('M11 13h7v14l-3.5 2.5L11 27z',w)+p('M8 5h13l3 4-3 4H8L5 9z',w)+gr('M11 17l7 2M11 21l7 2M11 25l7 2',d)+p('M23 19l4 1.5v4.5l-4 2-4-2v-4.5z','#dfe5ee')+lp(23,23,1.5,'#5d6780')],
Ring:['#b9c2d0',w=>`<path d="M16 5a11 11 0 1 0 .1 0zM16 11a5 5 0 1 1-.1 0z" fill="${w}" fill-rule="evenodd"/>`+gr('M9 13a8 8 0 0 1 5-5','#fff')],
Karet:['#4a5164',w=>`<path d="M16 5a11 11 0 1 0 .1 0zM16 10.5a5.5 5.5 0 1 1-.1 0z" fill="${w}" fill-rule="evenodd"/>`+gr('M8 14a8.5 8.5 0 0 1 5-6','#aab3c5')],
Gir:['#9fb0c6',w=>`<path d="${gigi(10,9.5,13,16)}" fill="${w}"/>`+lp(16,16,4.2,'#fff')],
Rantai:['#c3ccd9',w=>['M4 12h11v8H4z','M17 12h11v8H17z'].map(()=>'').join('')+`<rect x="2.5" y="11.5" width="13" height="9" rx="4.5" fill="${w}"/><rect x="16.5" y="11.5" width="13" height="9" rx="4.5" fill="${w}"/><rect x="9.5" y="13" width="13" height="6" rx="3" fill="#8492a8"/>`+lp(7,16,1.5,'#fff')+lp(25,16,1.5,'#fff')+lp(16,16,1.5,'#fff')],
Bearing:['#c3ccd9',w=>lp(16,16,12,w)+lp(16,16,8.7,'#eef2f8')+[0,1,2,3,4,5,6,7].map(i=>lp((16+7*Math.cos(i*Math.PI/4)).toFixed(1),(16+7*Math.sin(i*Math.PI/4)).toFixed(1),1.8,'#8492a8')).join('')+lp(16,16,3.8,w)],
Per:['#f2b632',w=>gr('M9 5h14L9 9.5h14L9 14h14L9 18.5h14L9 23h14L9 27.5h14','#1c2333','stroke-width="4.6"')+gr('M9 5h14L9 9.5h14L9 14h14L9 18.5h14L9 23h14L9 27.5h14',w,'stroke-width="1.9"')],
Shock:['#e5674f',w=>p('M14 3h4v26h-4z','#c3ccd9')+p('M10 8h12v3H10zM10 21h12v3H10z','#4a5164')+gr('M11 12.5h10L11 15h10l-10 2.5h10L11 20h10',w,'stroke-width="2"')+lp(16,4.5,2.5,'#fff')+lp(16,27.5,2.5,'#fff')],
Piston:['#c3ccd9',w=>p('M7 5h18v13H7z',w)+gr('M7 8.5h18M7 11.5h18','#5d6780')+p('M14 14h4l1.5 10h-7z','#8492a8')+lp(16,25,4,w)+lp(16,25,1.5,'#fff')],
Gasket:['#e0a46b',w=>`<path d="M7 5h18l3 4v14l-3 4H7l-3-4V9zM16 9.5a6.5 6.5 0 1 0 .1 0z" fill="${w}" fill-rule="evenodd"/>`+[[8,9],[24,9],[8,23],[24,23]].map(a=>lp(a[0],a[1],1.3,'#fff')).join('')],
Ban:['#3b4356',w=>lp(16,16,13,w)+`<circle cx="16" cy="16" r="10.8" fill="none" stroke="#8a93a6" stroke-dasharray="2.5 2.5"/>`+lp(16,16,7.5,'#dfe5ee')+gr('M16 8.5v15M8.5 16h15M10.7 10.7l10.6 10.6M21.3 10.7 10.7 21.3','#5d6780')+lp(16,16,2.3,'#fff')],
Rem:['#c3ccd9',w=>lp(15,17,11.5,w)+[0,1,2,3,4,5].map(i=>lp((15+8*Math.cos(i*Math.PI/3)).toFixed(1),(17+8*Math.sin(i*Math.PI/3)).toFixed(1),1.1,'#5d6780')).join('')+lp(15,17,4,'#fff')+p('M17 3c6 0 11 5 12 11l-6 1c-.7-3-3-5.5-6-6z','#e5674f')],
Belt:['#3b4356',w=>gr('M11 9h10a7 7 0 0 1 0 14H11a7 7 0 0 1 0-14z','#1c2333','stroke-width="6"')+gr('M11 9h10a7 7 0 0 1 0 14H11a7 7 0 0 1 0-14z',w,'stroke-width="3"')+gr('M11 11.3h10a4.7 4.7 0 0 1 0 9.4H11a4.7 4.7 0 0 1 0-9.4z','#aab3c5','stroke-dasharray="1.5 2"')],
Oli:['#e5674f',w=>p('M12 3h6v4h-6z','#f2b632')+p('M11 7h8l5 5v16a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 8 28V11z',w)+p('M11 15h10v10H11z','#fff')+p('M16 16.5c2 2.5 2.8 3.5 2.8 4.7a2.8 2.8 0 0 1-5.6 0c0-1.2.8-2.2 2.8-4.7z','#f2b632')],
Busi:['#fbfbf9',w=>p('M13.5 2.5h5V8h-5z','#c3ccd9')+p('M12.5 8h7l1 8h-9z',w)+gr('M12.3 11h7.4M12 13.5h8','#8492a8')+p('M9 16h14v5H9z','#c3ccd9')+p('M12 21h8v5h-8z','#8492a8')+gr('M16 26v2.5M12.5 26v4h4','#1c2333')],
Filter:['#f2d28b',w=>p('M6 9h20v15H6z',w)+gr('M9.5 9v15M13 9v15M16.5 9v15M20 9v15M23 9v15','#b98a3a')+p('M5 5.5h22V9H5zM5 24h22v3.5H5z','#4a5164')],
Lampu:['#ffe27a',w=>p('M10 6c8-3 18 3 18 10s-10 13-18 10z','#dfe5ee')+p('M10 6c-7 5-7 15 0 20z','#4a5164')+lp(16,16,4.5,w)+gr('M23 11l2-1M24 16h2.5M23 21l2 1','#f2b632')],
Kabel:['#e5674f',w=>gr('M7 5v7c0 8 9 3 9 9 0 5 9 3 9-3v-3','#1c2333','stroke-width="4.6"')+gr('M7 5v7c0 8 9 3 9 9 0 5 9 3 9-3v-3',w,'stroke-width="2"')+p('M4 3h6v6H4zM21 9h8v7h-8z','#4a5164')+gr('M23 9V6M27 9V6','#1c2333')],
Selang:['#4a5164',w=>gr('M6 7h9c9 0 9 9 2 9s-7 9 2 9h7','#1c2333','stroke-width="7"')+gr('M6 7h9c9 0 9 9 2 9s-7 9 2 9h7',w,'stroke-width="4"')+p('M3 3.5h4v7H3zM25 21.5h4v7h-4z','#c3ccd9')],
Spion:['#bfe3f7',w=>p('M4 7c5-4 17-4 22 0 2 5 0 10-4 11H9C4 18 3 12 4 7z','#3b4356')+p('M7 8.5c4-2.5 12-2.5 16 0 1 3 0 6-2.5 6.8h-10C7.5 15 6.3 12 7 8.5z',w)+gr('M12 18l4 6v5','#1c2333','stroke-width="3.5"')+gr('M10 12l3-3','#fff')],
Bodi:['#4b7fd1',(w,d)=>p('M4 11C10 5 20 4 28 6c-1 7-4 11-9 14l-3 7-6-3 1-6c-4 0-6-3-7-7z',w)+gr('M8 12c5-3 11-4.5 16-3.5M12 18c4 0 7-2 9-5',d)+lp(13.5,23,1,'#fff')],
Stiker:['#f2b632',w=>p('M5 5h22v14l-8 8H5z',w)+p('M27 19h-8v8z','#fff3cf')+p('M15 8l1.8 3.8 4.2.5-3 3 .8 4.2-3.8-2-3.8 2 .8-4.2-3-3 4.2-.5z','#e5674f')],
Saklar:['#4a5164',w=>`<rect x="5" y="7" width="22" height="18" rx="4" fill="${w}"/>`+p('M9 11h6v10H9z','#e5674f')+lp(21,13.5,2.2,'#7df0b2')+gr('M19 19.5h4.5','#fff')+gr('M10 25v4M16 25v4M22 25v4','#1c2333')],
Aki:['#3b4356',w=>p('M4 10h24v17H4z',w)+p('M7 6h5v4H7zM20 6h5v4h-5z','#c3ccd9')+p('M4 14h24v8H4z','#1f9d63')+gr('M8 18h4M22 16v4M20 18h4','#fff')],
Knalpot:['#c3ccd9',w=>gr('M3 9c3 0 4 2 5 6l4 3','#1c2333','stroke-width="6"')+gr('M3 9c3 0 4 2 5 6l4 3','#8492a8','stroke-width="3"')+p('M11 14l17-3v13l-17-2z',w)+p('M24 11.7l4-.7v13l-4-.5z','#4a5164')],
Helm:['#e5674f',w=>p('M4 19C3 8 10 4 17 4c8 0 12 7 11 15l-1 7H14l-2-6z',w)+p('M13 12h15c.5 3 .3 6-.3 8H16c-2-2-3-5-3-8z','#3b4356')+gr('M16 15l3-1','#fff')],
Jok:['#4a5164',w=>p('M3 14c2-5 7-5 11-3 5 2.5 9 0 13-3 2 2 2.5 6 1 10-4 4-20 5-23 1-2-1-2.5-3-2-5z',w)+gr('M6 15c4-2 7 1 11 1s7-2 9-4','#aab3c5')],
Kunci:['#f2b632',w=>`<path d="M10 7a7 7 0 1 0 6.5 9.5H22v4h4v-4h3v-4H16.5A7 7 0 0 0 10 7zM9 11.5a2.5 2.5 0 1 1-.1 0z" fill="${w}" fill-rule="evenodd"/>`],
Speedo:['#3b4356',w=>lp(16,16,13,w)+lp(16,16,9.5,'#fff')+gr('M16 16l4-5','#e5674f','stroke-width="2"')+gr('M9.5 18h1.5M10.5 12l1.3.8M16 8.8v1.5M22.5 18H21','#1c2333')+lp(16,16,1.5,'#1c2333')],
Part:['#9fb0c6',w=>p('M21 4a7 7 0 0 0-7.5 9.5L4 23l5 5 9.5-9.5A7 7 0 0 0 28 11l-4.5 4.5-5-1.5-1-4.5z',w)+lp(8.5,23.5,1.3,'#fff')],
Kotak:['#d9a566',(w,d)=>p('M4 10l12 5 12-5v14l-12 5-12-5z',w)+p('M4 10l12-5 12 5-12 5z','#eec48b')+gr('M16 15v14','#1c2333')+p('M9 7.9l12 5v5l-3 1.2v-5l-12-5z','#f6e2bd')],
// siapa pembelinya
Toko:['#2b50e0',w=>p('M6 14h20v14H6z','#fff3d9')+p('M4 6h24l1.5 7a4 4 0 0 1-6 1 5 5 0 0 1-7.5 0 5 5 0 0 1-7.5 0 4 4 0 0 1-6-1z',w)+p('M17 18h6v10h-6z','#d9a566')+p('M9 18h5v5H9z','#bfe3f7')],
Orang:['#5a7be8',w=>p('M4 29c0-13 24-13 24 0z',w)+lp(16,11,7,'#f0c39f')],
Hp:['#3b4356',w=>`<rect x="8" y="3" width="16" height="26" rx="3.5" fill="${w}"/>`+p('M10.5 7h11v17h-11z','#fff')+p('M12.5 13h7l1 8h-9z','#e5674f')+gr('M14 13v-1a2 2 0 0 1 4 0v1','#1c2333')],
Kasir:['#0a7a86',w=>p('M8 13h16l3 8H5z',w)+p('M4 21h24v7H4z','#4a5164')+p('M10 4h10v7H10z','#bfe3f7')+gr('M15 11v2M11 16h2M15 16h2M19 16h2','#fff')+gr('M13 24.5h6','#fff')]};
// ---- mengenali barang ----
// Part Honda ditulis kata bendanya dulu (BOLT, FLANGE), jadi yang dipakai kata yang paling depan
const PART=[['Oli','oil|oli|grease|coolant|mpx\\d*|spx\\d*|lubricant'],['Busi','spark|busi|(?<=^)plug'],['Ban','tire|tyre|wheel|rim|ban|velg|spoke'],['Belt','belt|v-belt|vbelt'],['Rem','brake|disk|disc|caliper|pads?|shoe|kampas|m/c'],['Filter','filter|element|saringan'],['Baut','bolt(?:-wash\\w*)?|screw|nut|baut|mur|stud'],['Gasket','gasket|packing|paking'],['Ring','washer|collar|circlip|shim|ring|bush'],['Karet','o-?ring|seal|rubber|dust|grommet|karet|(?:o(?=[ .]*ring))'],['Bearing','bearing|brg|laher|bearin'],['Gir','gear|sprocket|gir|cam|camshaft|ratchet|pinion|starter'],['Rantai','chain|rantai'],['Per','spring|spg|per'],['Shock','fork|cushion|shock|damper|absorber|suspensi'],['Piston','piston|crank\\w*|cylinder|valve|rod|connecting'],['Lampu','light|winker|lens|bulb|headlight|taillight|lamp\\w*|lampu|led'],['Kabel','cable|harness|cord|kabel|wire'],['Selang','tube|hose|pipe|duct|selang|joint'],['Spion','mirror|spion'],['Stiker','stripe|mark|emblem|label|sticker|stiker|film|caution'],['Saklar','switch|sw|relay|sensor|unit|socket|coil|stator|regulator|modulator|ecu|horn|winkers|contact|saklar'],['Aki','battery|aki|accu'],['Knalpot','muffler|exhaust|knalpot'],['Helm','helmet|helm|visor'],['Jok','seat|jok'],['Kunci','key|lock|kunci'],['Speedo','speedometer|meter|lcd|gauge'],['Bodi','cover|cvr|cowl|fender|shroud|garnish|garn|panel|lid|case|guard|louver|shield|body|tank|protector|visor|front|bodi|box']].map(([k,r])=>[k,new RegExp(`(?<![a-z])(?:${r})(?![a-z])`,'i')]);
const LAIN=[['Benang','benang|thread|yarn'],['Kancing','kancing|button|snap|hook'],['Resleting','resleting|ritsleting|zipper|zip|sleting'],['Kemasan','plastik|polymailer|kemasan|packaging|amplop'],['Label','hangtag|hang tag|label|tag|care label'],['Kain','kain|fabric|katun|cotton combed|tencel|rayon|linen fabric|roll|lining|furing|interlining'],['Sepatu','sepatu|sandal|shoes?|sneakers?|kaos kaki|socks?'],['Topi','topi|cap|hat|peci'],['Tas','tas|bag|tote|pouch|dompet|wallet']].map(([k,r])=>[k,new RegExp(`\\b(?:${r})\\b`,'i')]);
const HONDA=/^\d{4,5}[- ]?[A-Z0-9]{3}[- ]?[A-Z0-9]{2,4}/i, part=n=>{let b=1e9,h='';for(const[k,r]of PART){const m=r.exec(n);if(m&&m.index<b){b=m.index;h=k}}return h};
const HIJAB=/hijab|kerudung|scarf/i.test(globalThis.PT?.kode||'');   // toko hijab menamai barangnya menurut motif, tanpa kata hijab
const dari=(kode,nama)=>{const n=String(nama||'');if(HONDA.test(String(kode||'').replace(/\s/g,'')))return part(n)||'Part';const k=ERP.rupa.kategori(n);for(const[x,r]of LAIN)if(r.test(n)&&(k==='Lainnya'||n.search(r)===0||x!=='Kancing'&&x!=='Label'&&x!=='Tas'&&x!=='Topi'))return x;
  if(k==='Atasan')return/kemeja|koko|(?<!t-?\s?)(?<!sweat)\bshirt|blouse|blus/i.test(n)&&!/t-?shirt|kaos|tee/i.test(n)?'Kemeja':'Kaos';if(k==='Outer')return'Hoodie';if(k!=='Lainnya')return k;if(HIJAB)return'Hijab';return part(n)||'Kotak'};
const gelap=h=>{const m=/^#(..)(..)(..)$/.exec(h);return m?(parseInt(m[1],16)*.3+parseInt(m[2],16)*.59+parseInt(m[3],16)*.11)<105:false};
const KAIN=new Set(['Kaos','Kemeja','Hoodie','Celana','Rok','Dress','Hijab','Mukena','Set','Sepatu','Topi','Tas','Kain','Benang','Kancing']);
const svg=(k,w)=>{const[b,f]=GBR[k]||GBR.Kotak;w=w||b;return f(w,gelap(w)?'#ffffffb8':'#1c233399')}, ingat=new Map();
// isi gambarnya saja (0 0 32 32), untuk dipakai di dalam gambar lain
const isi=(kode,nama)=>{const c=kode+'|'+nama;let h=ingat.get(c);if(h==null){const k=dari(kode,nama);h=svg(k,KAIN.has(k)?ERP.rupa.warna({nama:String(nama||'')})[0]:'');if(ingat.size>4000)ingat.clear();ingat.set(c,h)}return h};
const bingkai=(h,k='')=>`<span class="ibt ${k}" aria-hidden="true"><svg viewBox="0 0 32 32">${h}</svg></span>`;
const channel=n=>/^(pos|kasir)/i.test(n)?'Kasir':/reseller|agen|toko|distributor|grosir/i.test(n)?'Toko':/drop/i.test(n)?'Kotak':/end|customer|umum|non market/i.test(n)?'Orang':'Hp';
// customer: gambar toko untuk nama usaha, selain itu huruf depannya
const HRF=['#2b6fd0','#0c7d4f','#a8480b','#7a3fd0','#b8245f','#0a7a86'];
const orang=n=>{const s=String(n||'').trim();if(/^(umum)?$/i.test(s))return bingkai(svg('Orang'));if(/\b(toko|cv|pt|ud|butik|boutique|collection|fashion|store|shop|bengkel|motor|part|grosir|mart|outlet|konveksi)\b/i.test(s))return bingkai(svg('Toko'));let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return`<span class="ibt hrf" style="background:${HRF[h%HRF.length]}" aria-hidden="true">${esc(s[0].toUpperCase())}</span>`};
ERP.ikonB={isi,dari,bingkai,barang:(kode,nama,k)=>bingkai(isi(kode,nama),k),gambar:(k,x)=>bingkai(svg(k),x),channel:n=>{const k=channel(n);return bingkai(svg(k))},orang,semua:Object.keys(GBR),svg};
}
