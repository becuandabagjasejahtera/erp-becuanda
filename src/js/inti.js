// Inti ERP: menu, navigasi, penyimpanan, dan alat bersama. Setiap halaman mendaftar lewat ERP.halaman[...].
const ERP=(()=>{
const $=i=>document.getElementById(i), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const nf=new Intl.NumberFormat('id-ID',{maximumFractionDigits:0}), N=x=>nf.format(Math.round(x)||0);
const num=s=>{s=String(s??'').trim();const g=/^\(.*\)$/.test(s)||/^[-−]/.test(s),v=parseFloat(s.replace(/[^\d,]/g,'').replace(',','.'))||0;return g?-v:v};
const nk=s=>String(s).toLowerCase().replace(/\s+/g,'');
const IK={kalender:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',gudang:'M3 9l9-5 9 5v11H3zM8 20v-7h8v7M8 16.5h8',master:'M5 4h14v16H5zM8 9h8M8 13h8M8 17h4',plus:'M12 5v14M5 12h14',beli:'M3 5h3l2 10h9l2-7H7M9 19h.01M16 19h.01',panah:'M9 6l6 6-6 6',burger:'M4 7h16M4 12h16M4 17h16',unduh:'M12 4v11M7 11l5 5 5-5M5 20h14',impor:'M12 16V5M7 9l5-5 5 5M5 20h14'};
const ik=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IK[k]}"/></svg>`;
// Submenu mengikuti sheet di file 01. Yang belum punya halaman ditandai "Nanti".
const MENU=[{id:'master',nama:'Master Data',ikon:'master',sub:[['coa','COA'],['proses','Proses Produksi'],['produk','Database Produk'],['customer','Database Customer'],['vendor','Database Vendor'],['material','Database Material'],['karyawan','Database Karyawan'],['harga','Database Harga'],['harga-makloon','Harga Makloon'],['gaji-makloon','Gaji & Makloon']]},{id:'beli',nama:'Pembelian',ikon:'beli',sub:[['pr','Purchase Requisition'],['po','Purchase Order']]},{id:'gudang',nama:'Gudang',ikon:'gudang',sub:[['masuk','Barang Masuk'],['keluar','Barang Keluar (Terjual)'],['keluar-produksi','Barang Keluar (Produksi)'],['retur','Retur Barang'],['stok','Stok']]}];
const halaman={}, aksi={}, form={}, buka=new Set(['master','beli','gudang']);
const st={db:null,dl:null,siap:false,F:null,doc:{},tahan:{},sibuk:0};
const btn=(a,t,k='',x='')=>`<button type="button" class="${k}" data-a="${a}" ${x}>${t}</button>`, plus=t=>ik('plus')+t, pill=(t,w)=>`<span class="pill t-${w}">${esc(t)}</span>`;
const hal=()=>{const h=location.hash.slice(1);return halaman[h]&&!halaman[h].tanpaMenu?h:Object.keys(halaman)[0]};
function navi(h){$('nav').innerHTML=MENU.map(m=>{const o=buka.has(m.id),on=m.sub.some(s=>s[0]===h);return `<button type="button" id="nv-${m.id}" data-a="grup" data-k="${m.id}" class="${on?'on':''}" aria-expanded="${o}">${ik(m.ikon)}${esc(m.nama)}<svg class="pan" viewBox="0 0 24 24" aria-hidden="true"><path d="${IK.panah}"/></svg></button>${o?`<div class="subm">${m.sub.map(([k,t])=>halaman[k]?`<a href="#${k}" ${k===h?'aria-current="page"':''}>${esc(t)}</a>`:`<div class="nanti">${esc(t)}<span>Nanti</span></div>`).join('')}</div>`:''}`}).join('')}
function render(){const h=hal(),p=halaman[h],a=document.activeElement,id=a?.id,pos=a?.selectionStart;const m=MENU.find(m=>m.sub.some(s=>s[0]===h));
  $('judul').textContent=p.judul;$('subjudul').textContent=m?.nama||'';navi(h);if(p.gagal){$('main').innerHTML='<p class="kosong">Data '+esc(p.judul)+' gagal dimuat. '+esc(p.gagal)+'</p>';return}if(!p.siap()){if(awal)$('main').innerHTML='<p class="kosong" role="status">Memuat data…</p>';return}$('main').innerHTML=p.tampil();p.sesudah?.();
  if(id&&$(id)&&($('main').contains($(id))||$('nav').contains($(id)))){$(id).focus();try{if(pos!=null)$(id).setSelectionRange(pos,pos)}catch{}}}
let tm;const pesan=(t,undo,lbl='Urungkan')=>{const x=$('toast');x.textContent=t;if(undo){const b=document.createElement('button');b.type='button';b.className='l';b.textContent=lbl;b.onclick=()=>{x.className='';undo()};x.append(b)}x.className='on';clearTimeout(tm);tm=setTimeout(()=>x.className='',undo?8000:4500)};
const galat=e=>e?.pesan?'Tidak tersimpan. '+e.pesan:e?.code==='quota_exceeded'?'Penyimpanan penuh. Perubahan tidak tersimpan.':e?.code==='invalid_argument'?'Tidak tersimpan. Akun ini mungkin hanya punya akses melihat.':'Tidak tersimpan. Periksa koneksi lalu coba lagi.';
// id akun dan proses bisa berubah setelah tersimpan, jadi perubahan berikutnya di halaman itu menunggu yang sebelumnya selesai
const KETAT=['master/coa','master/proses'], tahan=()=>{const d=halaman[hal()].dok;return st.tahan[d]||(d==='master/produk'?st.tahan['master/proses']:null)};
const bisa=()=>{if(st.siap&&tahan()){pesan('Perubahan sebelumnya masih disimpan. Tunggu sebentar.');return false}if(st.siap)return true;pesan('Data belum tersambung. Tunggu sebentar lalu coba lagi.');return false};
// Menyimpan sebagian isi satu dokumen. update() menggabungkan, jadi perubahan orang lain di baris berbeda tidak tertimpa.
let antre=Promise.resolve(),awal=false;
// Di web (Google Sheets) hasilnya langsung tampil, pengiriman berjalan di belakang. Kalau gagal, tampilan dikembalikan dan formnya dibuka lagi.
const sibuk=n=>{st.sibuk+=n;$('simpanan').hidden=!st.sibuk};
function belakang(d,path,isi,ok,undo){const F=$('dlg').open&&st.F?.k!=='impor'?st.F:null,N0=F&&[...$('form').childNodes];sibuk(1);
  const p=d.cepat(isi).then(()=>{if(ok)pesan(ok,undo&&(()=>Promise.resolve(st.tahan[path]).then(undo)))},e=>{const g=galat(e),lagi=()=>{$('form').replaceChildren(...N0);st.F=F;$('dlg').open||$('dlg').showModal();if($('salah'))$('salah').textContent=g};if(F&&!$('dlg').open)lagi();else pesan(g,F?()=>{if(!$('dlg').open)lagi()}:null,'Buka lagi isiannya')}).finally(()=>{sibuk(-1);if(st.tahan[path]===p)delete st.tahan[path]});
  if(KETAT.includes(path))st.tahan[path]=p;return true}
const simpan=(path,isi,ok,undo)=>antre=antre.then(async()=>{if(!st.siap)return bisa();try{const d=st.db.doc(path);if(d.cepat)return belakang(d,path,isi,ok,undo);if(st.doc[path]?.ada)await d.update(isi);else{const s=await d.get();if(s.exists)await d.update(isi);else await d.set(isi)}if(ok)pesan(ok,undo);return true}catch(e){const g=galat(e);if($('dlg').open&&$('salah'))$('salah').textContent=g;else pesan(g);return false}});
const status=(t,err)=>{$('status').textContent=t;$('status').className=err?'err':''};
const nilai=()=>Object.fromEntries([...$('form').querySelectorAll('[id^=i-]')].map(e=>[e.id,e.type==='checkbox'?e.checked:e.value]));
// Tanggal selalu tampil dd/mm/yyyy, apa pun bahasa browsernya. Kotak yang terlihat berisi teks; input date asli (nilai yyyy-mm-dd)
// disimpan transparan di atas ikon kalender, jadi kode halaman tetap membaca $('i-tgl').value.
const keTgl=s=>s?s.split('-').reverse().join('/'):'';
const dariTgl=s=>{s=String(s).trim();let m=/^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s),y,b,h;if(m)[,y,b,h]=m;else{m=/^(\d{1,2})[\/.\- ](\d{1,2})[\/.\- ](\d{4}|\d{2})$/.exec(s)||/^(\d{2})(\d{2})(\d{4})$/.exec(s);if(!m)return'';[,h,b,y]=m;if(y.length===2)y='20'+y}const d=new Date(+y,b-1,+h);return d.getFullYear()===+y&&d.getMonth()===b-1&&d.getDate()===+h?`${y}-${String(b).padStart(2,'0')}-${String(h).padStart(2,'0')}`:''};
const hiasTgl=()=>$('form').querySelectorAll('input[type=date]').forEach(n=>{const w=document.createElement('span'),t=document.createElement('input');w.className='tglx';t.id='t-'+n.id;t.dataset.tgl=n.id;t.inputMode='numeric';t.autocomplete='off';t.maxLength=10;t.placeholder='dd/mm/yyyy';n.before(w);n.tabIndex=-1;n.setAttribute('aria-label','Pilih dari kalender');w.append(t,n);w.insertAdjacentHTML('beforeend',ik('kalender'))});
const samaTgl=()=>$('form').querySelectorAll('[data-tgl]').forEach(t=>{t.value=keTgl($(t.dataset.tgl).value)});
document.addEventListener('input',e=>{const t=e.target,id=t.dataset?.tgl;if(id){if(t.value.includes('//'))t.value=t.value.replace(/\/{2,}/g,'/');if(/^\d+$/.test(e.data||'')&&t.selectionStart===t.value.length){const a=t.value.replace(/\D/g,'');if(/^\d{2}$/.test(t.value)||/^\d{2}\/\d{2}$/.test(t.value))t.value+='/';else if(/^\d{3,8}$/.test(t.value))t.value=[a.slice(0,2),a.slice(2,4),a.slice(4)].filter(Boolean).join('/')}
  const n=$(id),v=t.value.replace(/\/$/,'').length<8?'':dariTgl(t.value);t.classList.remove('slh');if(n.value!==v){n.value=v;n.dispatchEvent(new Event('input',{bubbles:true}))}}else if(t.type==='date'&&$('t-'+t.id)&&document.activeElement!==$('t-'+t.id)){$('t-'+t.id).value=keTgl(t.value);$('t-'+t.id).classList.remove('slh')}});
document.addEventListener('change',e=>{const t=e.target,id=t.dataset?.tgl;if(!id)return;const n=$(id),v=dariTgl(t.value);if(n.value!==v){n.value=v;n.dispatchEvent(new Event('input',{bubbles:true}))}if(v)t.value=keTgl(v);t.classList.toggle('slh',!!t.value.trim()&&!v)});
function bukaForm(k,x={}){st.F={k,...x};$('form').innerHTML=form[k].isi(st.F);hiasTgl();for(const [i,v] of Object.entries(x.nilai||{}))if($(i))$(i).type==='checkbox'?$(i).checked=v:$(i).value=v;form[k].hidup?.(st.F);samaTgl();$('dlg').open||$('dlg').showModal();$('dlg').scrollTop=0}
const tutup=()=>{st.F=null;$('dlg').open&&$('dlg').close()};
const pop=(b,isi)=>{const p=$('pop');if(!p.hidden&&p.dari===b){p.hidden=true;return}p.dari=b;p.innerHTML=isi;p.hidden=false;const r=b.getBoundingClientRect();p.style.left=Math.max(8,Math.min(r.right-p.offsetWidth,innerWidth-p.offsetWidth-8))+'px';p.style.top=(r.bottom+p.offsetHeight+8>innerHeight?Math.max(8,r.top-p.offsetHeight-4):r.bottom+4)+'px'};
const csv=async(n,R)=>{const s='\ufeff'+R.map(r=>r.map(x=>{x=String(x??'');if(/^[=+@]/.test(x))x="'"+x;return /[;"\n]/.test(x)?'"'+x.replace(/"/g,'""')+'"':x}).join(';')).join('\r\n');try{await st.dl.save({filename:n,data:s});pesan('File disimpan.')}catch(e){if(e?.code!=='declined')pesan('File tidak bisa disimpan di sini.')}};
// menyalin teks; di dalam halaman Google cara baru bisa diblokir, jadi ada cara lama sebagai cadangan
aksi.salin=async b=>{const s=b.dataset.k;let ok=false;try{await navigator.clipboard.writeText(s);ok=true}catch{const t=document.createElement('textarea');t.value=s;t.style.cssText='position:fixed;opacity:0';document.body.append(t);t.select();try{ok=document.execCommand('copy')}catch{}t.remove()}pesan(ok?`${s} disalin.`:'Tidak bisa menyalin di browser ini.')};
aksi.sisi=()=>document.body.classList.toggle('buka');aksi.grup=b=>{const k=b.dataset.k;buka.has(k)?buka.delete(k):buka.add(k);render()};aksi.tutup=tutup;aksi.titik=b=>pop(b,b.nextElementSibling.innerHTML);
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!e.target.closest('[data-a=titik]'))$('pop').hidden=true;if(b)aksi[b.dataset.a]?.(b)});
document.addEventListener('input',e=>{halaman[hal()].input?.(e.target);if(st.F&&$('form').contains(e.target))form[st.F.k].input?.(e.target,st.F)});
document.addEventListener('change',e=>{if('uang'in e.target.dataset&&e.target.value.trim())e.target.value=N(num(e.target.value));halaman[hal()].ganti?.(e.target)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('pop').hidden=true;document.body.classList.remove('buka')}});
addEventListener('scroll',()=>{$('pop').hidden=true},{passive:true});
addEventListener('hashchange',()=>{document.body.classList.remove('buka');render();scrollTo(0,0)});
$('form').addEventListener('submit',async e=>{e.preventDefault();const F=st.F;if(!F)return tutup();const tg=[...$('form').querySelectorAll('[data-tgl]')].find(t=>t.value.trim()&&!$(t.dataset.tgl).value);if(tg){tg.classList.add('slh');tg.focus();if($('salah'))$('salah').textContent='Tanggal belum benar. Tulis dengan format dd/mm/yyyy, misalnya 23/12/2026.';return}const B=[...$('form').querySelectorAll('[type=submit]')];const sb=e.submitter,tx=sb?.textContent;B.forEach(b=>b.disabled=true);if(sb)sb.textContent='Menyimpan…';try{await tahan();if(st.F===F)await form[F.k].simpan(F,e.submitter?.value==='lagi')}finally{B.forEach(b=>b.disabled=false);if(sb)sb.textContent=tx}});
$('dlg').addEventListener('close',()=>{if(!$('dlg').open)st.F=null});
async function sambung(){const u=globalThis.claude?.use;if(!u)return status('Mode lihat: penyimpanan tidak tersedia',1);
  u('downloads').then(x=>{st.dl=x;render()}).catch(()=>{});const lama=setTimeout(()=>status('Data tersimpan belum termuat',1),10000);
  st.db=await u('db').catch(()=>null);if(!st.db){clearTimeout(lama);return status('Mode lihat: masuk ke Claude untuk menyimpan',1)}
  const perlu=new Set(Object.values(halaman).filter(h=>!h.gagal).map(h=>h.dok).filter(Boolean));
  for(const p of perlu)st.db.doc(p).onSnapshot(s=>{st.doc[p]={ada:s.exists,isi:s.data()||{}};if(!s.metadata.fromCache){perlu.delete(p);if(!perlu.size){clearTimeout(lama);st.siap=true;status('Tersambung, perubahan tersimpan otomatis')}}render()},()=>{st.siap=false;clearTimeout(lama);status('Sambungan terputus. Muat ulang halaman.',1)})}
async function mulai(){$('burger').innerHTML=ik('burger');const jalan=async s=>{render();awal=true;render();await Promise.all(Object.values(halaman).map(async h=>{try{await h.muat?.()}catch(e){h.gagal=e?.pesan||'Muat ulang halaman.'}render()}));awal=false;if(Object.values(halaman).every(h=>h.gagal))return status('Gagal memuat',1);
    if(s?.ui)halaman.coa.pulih?.(s.ui);render();sambung();if(s?.F)try{bukaForm(s.F.k,s.F)}catch{tutup()}};
  const h=globalThis.claude?.hot;h?.snapshot?.(()=>({ui:halaman.coa.simpanUi?.(),F:st.F&&{...st.F,nilai:nilai()}}));h?.ready?h.ready(jalan):jalan(h?.data)}
return{$,esc,N,num,nk,ik,plus,btn,pill,halaman,aksi,form,st,render,pesan,bisa,simpan,bukaForm,tutup,nilai,csv,mulai}})();
