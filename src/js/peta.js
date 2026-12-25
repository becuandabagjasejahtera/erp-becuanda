// Peta distribusi penjualan di Dashboard Penjualan, tab Wilayah: peta jalan OpenStreetMap dengan Leaflet, satu lingkaran per kota/kabupaten.
// Leaflet (BSD-2) dan titik kota disimpan di folder peta/ di GitHub, baru dimuat saat tab ini dibuka. Kalau gambar petanya tidak bisa dimuat, batas wilayah dari peta.json yang ditampilkan.
{
const{$,esc,btn,aksi,render}=ERP,ALAMAT='https://becuandabagjasejahtera.github.io/erp-becuanda/';
const PULAU={semua:['Indonesia',94.6,-11.3,141.3,6.3],sumatera:['Sumatera',95,-6.2,109,6],jawa:['Jawa',105,-8.9,114.7,-5.7],bali:['Bali & Nusa',114.3,-11.1,125.3,-7.9],kali:['Kalimantan',108.5,-4.5,119.2,4.5],sula:['Sulawesi',118.6,-6.5,127.2,4.8],papua:['Maluku & Papua',124.2,-9.3,141.2,2.8]};
const WARNA=['#d96b62','#5e7fa3','#2e9e4e','#8b5cf6','#e67e22','#0ea5e9','#c0392b','#8a6000'];
let K=null,muat=false,coba=0,galat='',L_=null,peta=null,lapis=null,isi=[],cap='',pulau='semua',bidik='',penuh=false,dasar=false,prov=null;
const bingkai=document.createElement('div');bingkai.className='lpt';bingkai.innerHTML='<div class="lpi"></div><button type="button" class="lpp" data-a="pt-penuh" title="Layar penuh" aria-label="Layar penuh">⛶</button>';
const pasang=(t,o)=>new Promise((ok,g)=>{const e=Object.assign(document.createElement(t),o);e.onload=ok;e.onerror=x=>{e.remove();g(x)};document.head.append(e)});
async function ambil(){if(muat)return;muat=true;galat='';try{const[r]=await Promise.all([K?null:fetch(ALAMAT+'peta/kota.json'),globalThis.L?null:pasang('script',{src:ALAMAT+'peta/leaflet.js'}),document.getElementById('lft')?null:pasang('link',{rel:'stylesheet',href:ALAMAT+'peta/leaflet.css',id:'lft'})]);if(r){if(!r.ok)throw 0;K=await r.json()}L_=globalThis.L;coba=0}catch{if(++coba<4)return void setTimeout(()=>{muat=false;ambil()},coba*900);coba=0;galat='Peta gagal dimuat. Periksa koneksi.'}muat=false;render()}   // koneksi yang tersendat dicoba lagi sendiri
// cadangan kalau server gambar peta tidak terjangkau
async function gambarDasar(){if(dasar||!peta)return;dasar=true;try{const d=await(await fetch(ALAMAT+'peta.json')).json(),A=d.a.map(a=>{let x=0,y=0;return a.map(p=>[(y+=p[1])*d.s[1]+d.t[1],(x+=p[0])*d.s[0]+d.t[0]])}),kanvas=L_.canvas({padding:.4,pane:'dasar'});
    for(const[,,,P]of d.k)for(const g of P)L_.polygon(g.map(c=>c.flatMap(i=>i<0?A[~i].slice().reverse():A[i])),{renderer:kanvas,color:'#b9c1b4',weight:.7,fillColor:'#f3f0e6',fillOpacity:1,interactive:false,pane:'dasar'}).addTo(peta)}catch{dasar=false}}
const batas=p=>{const[,a,b,c,d]=PULAU[p];return[[b,a],[d,c]]};
function bangun(){const HP=matchMedia('(pointer:coarse)').matches;peta=L_.map(bingkai.firstChild,{preferCanvas:true,scrollWheelZoom:false,dragging:!HP,zoomSnap:.25,minZoom:3,maxBounds:[[-25,80],[22,156]],worldCopyJump:false});peta.createPane('dasar').style.zIndex=150;peta.attributionControl.setPrefix('');
  let gagal=0,masuk=0;L_.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'}).on('tileload',()=>masuk++).on('tileerror',()=>{if(++gagal>2&&!masuk)gambarDasar()}).addTo(peta);setTimeout(()=>masuk<3&&gambarDasar(),2500);   // server gambar yang lambat: batas wilayahnya ditampilkan dulu di bawahnya
  lapis=L_.layerGroup().addTo(peta);
  // roda mouse memperbesar peta setelah petanya diklik, supaya menggulung halaman tidak tersangkut
  peta.on('click focus',()=>peta.scrollWheelZoom.enable());bingkai.addEventListener('pointerleave',()=>{if(!penuh)peta.scrollWheelZoom.disable()});
  let lebar=0;new ResizeObserver(()=>{const w=bingkai.clientWidth;peta.invalidateSize({animate:false});if(w>40&&lebar<=40&&bidik==='')menuju(batas(pulau));if(w>40)gambar();lebar=w}).observe(bingkai)}
function gambar(){const c=JSON.stringify(isi.map(o=>[o.k,Math.round(o.v)]));if(c===cap&&lapis.getLayers().length)return;cap=c;lapis.clearLayers();const mx=Math.max(1,...isi.map(o=>o.v));
  isi.forEach((o,i)=>{const w=WARNA[i%WARNA.length];L_.circleMarker(o.p,{radius:Math.max(5,Math.round(Math.sqrt(o.v/mx)*24)),color:w,weight:2,fillColor:w,fillOpacity:.55}).bindTooltip(o.tip,{sticky:true}).on('click',()=>ERP.analisa.kota(o.k,o.n)).addTo(lapis)})}
const menuju=(b,halus)=>{peta.invalidateSize({animate:false});halus&&!matchMedia('(prefers-reduced-motion:reduce)').matches?peta.flyToBounds(b,{duration:.8}):peta.fitBounds(b)};
const layar=p=>{penuh=p;bingkai.classList.toggle('penuh',p);const b=bingkai.lastChild;b.textContent=p?'✕':'⛶';b.title=p?'Tutup layar penuh':'Layar penuh';b.setAttribute('aria-label',b.title);document.documentElement.classList.toggle('ptf',p);if(peta){peta.scrollWheelZoom[p?'enable':'disable']();if(matchMedia('(pointer:coarse)').matches)peta.dragging[p?'enable':'disable']();for(const t of[60,200,400])setTimeout(()=>peta.invalidateSize(),t)}};
aksi['pt-penuh']=()=>layar(!penuh);addEventListener('keydown',e=>{if(e.key==='Escape'&&penuh&&!$('dlg').open)layar(false)});addEventListener('hashchange',()=>penuh&&layar(false));
aksi['pt-pulau']=b=>{pulau=b.dataset.k;if(peta)menuju(batas(pulau),true);render()};
// l: [{k,n,v,tip}] sudah urut dari yang terbesar. prov: peta diarahkan ke kota-kota di provinsi itu
function tampil(l,o){if(!K||!L_){if(!muat&&!galat)setTimeout(ambil);return galat?`<p class="kosong">${galat} ${btn('pt-ulang','Coba lagi','l')}</p>`:'<p class="kosong" role="status">Memuat peta…</p>'}
  isi=l.map(x=>({...x,p:K[x.n]})).filter(x=>x.p&&x.v>0);const bd=o.prov||'';
  queueMicrotask(()=>{const w=$('peta-w');if(!w)return;w.replaceChildren(bingkai);const baru=!peta;if(baru)bangun();if(baru||bd!==bidik){bidik=bd;if(!bd)pulau='semua';const q=bd?isi.map(x=>x.p):[];menuju(q.length?L_.latLngBounds(q).pad(.25):batas(pulau),!baru)}gambar()});
  return `<div class="chips ptp" role="group" aria-label="Pilih pulau">${Object.entries(PULAU).map(([k,[n]])=>`<button type="button" data-a="pt-pulau" data-k="${k}" aria-pressed="${pulau===k&&!bd}">${n}</button>`).join('')}</div><div id="peta-w"></div>`}
aksi['pt-ulang']=()=>{galat='';render()};
ERP.peta={tampil,titik:n=>{const p=peta?.latLngToContainerPoint(K[n]),r=bingkai.getBoundingClientRect();return p&&[p.x+r.x,p.y+r.y]},kecil:()=>penuh&&layar(false),ada:l=>K?l.filter(n=>K[n]).length:null};
}
