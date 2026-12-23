// Master Data > Database Produk. Data awal dari data/produk.json, perubahan disimpan di dokumen master/produk.
{
const{$,esc,N,num,nk,ik,plus,btn,pill,halaman,aksi,form,st,render,pesan,bisa,simpan,bukaForm,tutup,csv}=ERP;
const DOK='master/produk', PER=100;
// di web, daftar proses = judul kolom di sheet; di versi Claude, dari halaman Proses Produksi
const PR=()=>st.doc['master/proses']?.isi?.proses?ERP.halaman.proses.daftar():A.proses;
let A=null, S, ui={cari:'',kel:'',cek:'',urut:'',turun:false,hlm:0,proses:true};
const rapat=k=>String(k).toUpperCase().replace(/\s+/g,'');
const kunci=k=>'p'+rapat(k).replace(/[^A-Z0-9]/g,c=>'_'+c.charCodeAt(0).toString(16));   // TBR - 0001 -> pTBR_2d0001
const depan=k=>(rapat(k).match(/^(.*?)-?\d+$/)||[])[1]||'Lainnya', nomor=k=>+(rapat(k).match(/(\d+)$/)||[])[1]||0;
const rp=x=>x?N(x):'–', rupiah=x=>(x<0?'-':'')+'Rp'+N(Math.abs(x)), margin=p=>p.jual&&p.hpp?p.jual-p.hpp:null, persen=p=>Math.round(margin(p)/p.jual*100);
const KOL=['kode','nama','jual','hpp','mp','proses'];
const CEK={jual:['Harga jual kosong',p=>!p.jual],hpp:['HPP kosong',p=>!p.hpp],rugi:['HPP ≥ harga jual',p=>p.jual&&p.hpp>=p.jual]};
const banding={kode:(a,b)=>depan(a.kode).localeCompare(depan(b.kode))||nomor(a.kode)-nomor(b.kode),nama:(a,b)=>a.nama.localeCompare(b.nama),jual:(a,b)=>a.jual-b.jual,hpp:(a,b)=>a.hpp-b.hpp,margin:(a,b)=>(margin(a)??-1e15)-(margin(b)??-1e15),mp:(a,b)=>a.mp-b.mp};
function data(){const m=new Map(A.produk.map(x=>[kunci(x.kode),x]));for(const[k,v]of Object.entries(st.doc[DOK]?.isi?.produk||{}))v.hapus?m.delete(k):m.set(k,{...(m.get(k)||{}),...v});
  const produk=[...m.values()].filter(p=>p.kode).map(p=>({...p,jual:+p.jual||0,hpp:+p.hpp||0,mp:+p.mp||0,proses:p.proses||[]})),kel=new Map();
  for(const p of produk)kel.set(depan(p.kode),(kel.get(depan(p.kode))||0)+1);return{produk,P:new Map(produk.map(p=>[kunci(p.kode),p])),kel:[...kel].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))}}
function hasil(){const s=nk(ui.cari);let l=S.produk.filter(p=>(!ui.kel||depan(p.kode)===ui.kel)&&(!ui.cek||CEK[ui.cek][1](p))&&(!s||nk(p.kode+p.nama).includes(s)));if(ui.urut)l=[...l].sort((a,b)=>banding[ui.urut](a,b)*(ui.turun?-1:1));return l}
const th=(k,t,r)=>`<th class="${r?'r':''}" ${ui.urut===k?`aria-sort="${ui.turun?'descending':'ascending'}"`:''}><button type="button" class="ur" id="ur-${k}" data-a="pd-urut" data-k="${k}">${t}<i aria-hidden="true">${ui.urut===k?(ui.turun?'↓':'↑'):''}</i></button></th>`;
// kolom proses mengikuti menu Proses Produksi: tahap di baris atas, bagiannya di baris bawah
let KP=[],TP=[];const siapProses=()=>{TP=ERP.tahapProses(PR());KP=TP.flatMap(t=>t.l.map((x,i)=>({...x,awal:!i,judul:t.l.length>1&&x.nama.startsWith(t.nama+' ')?x.nama.slice(t.nama.length+1):x.nama})))};
const teksMargin=p=>{const m=margin(p);return m===null?'<span class="mut">–</span>':`<span class="${m<=0?'neg':''}">${N(m)} <small class="ps">${persen(p)}%</small></span>`};
const baris=p=>`<tr><td class="kdp">${esc(p.kode)}</td><td class="nmp"><b>${esc(p.nama)}</b></td><td class="r" data-l="Harga jual">${rp(p.jual)}</td><td class="r" data-l="HPP">${rp(p.hpp)}</td><td class="r" data-l="Margin">${teksMargin(p)}</td><td class="r" data-l="Marketplace">${rp(p.mp)}</td><td class="pj" data-l="Proses">${p.proses.length?`${p.proses.length} dari ${KP.length} proses`:'Belum ada proses'}</td>${ui.proses?KP.map(k=>`<td class="pc ${k.awal?'aw':''}">${p.proses.includes(k.penuh)?`<span title="${esc(k.penuh)}">✓</span>`:''}</td>`).join(''):''}
  <td class="kn"><button type="button" class="titik" data-a="titik" aria-label="Aksi ${esc(p.nama)}">⋯</button><template>${btn('pd-ubah','Ubah','',`data-k="${esc(p.kode)}"`)}${btn('pd-salin','Buat yang mirip','',`data-k="${esc(p.kode)}"`)}${btn('pd-hapus','Hapus','bhy',`data-k="${esc(p.kode)}"`)}</template></td></tr>`;
const kepalaTabel=()=>{const p=ui.proses&&KP.length,a=x=>p?x.replace('<th','<th rowspan="2"'):x;return `<tr>${a(th('kode','Kode'))}${a(th('nama','Nama barang'))}${a(th('jual','Harga jual',1))}${a(th('hpp','HPP',1))}${a(th('margin','Margin',1))}${a(th('mp','Harga market­place',1))}<th class="pj"></th>${p?TP.map(t=>t.l.length>1?`<th class="pg aw" colspan="${t.l.length}"><span>${t.u}. ${esc(t.nama)}</span></th>`:`<th class="ph aw" rowspan="2" title="${esc(t.l[0].penuh)}"><span>${esc(t.l[0].kode)}</span>${esc(t.l[0].nama)}</th>`).join(''):''}${a('<th class="kn"></th>')}</tr>${p&&TP.some(t=>t.l.length>1)?`<tr>${KP.filter(k=>TP.some(t=>t.l.length>1&&t.l.some(x=>x.penuh===k.penuh))).map(k=>`<th class="ph ${k.awal?'aw':''}" title="${esc(k.penuh)}"><span>${esc(k.kode)}</span>${esc(k.judul)}</th>`).join('')}</tr>`:''}`};
halaman.produk={pakaiProses:n=>A?data().produk.filter(p=>p.proses.includes(n)).length:0,judul:'Database Produk',dok:DOK,siap:()=>!!A,
  async muat(){const r=await fetch('data/produk.json');if(!r.ok)throw 0;A=await r.json()},
  tampil(){S=data();siapProses();const jm=S.produk.length;if(ui.kel&&!S.kel.some(k=>k[0]===ui.kel))ui.kel='';
    const alat=`<div class="aksi">${btn('pd-tambah',plus('Produk'),'u')}${jm?`<input id="q-pd" type="search" placeholder="Cari kode atau nama barang" aria-label="Cari produk" value="${esc(ui.cari)}">`:''}${btn('impor',ik('impor')+'Import','','data-k="produk"')}${st.dl&&jm?btn('pd-csv',ik('unduh')+'Unduh CSV'):''}</div>`;
    if(!jm)return alat+`<section class="awal"><h2>Belum ada produk</h2><p class="mut">Tambah satu per satu lewat tombol Produk, atau Import dari file 01 sheet Database Produk.</p></section>`;
    const l=hasil(),mx=Math.max(0,Math.ceil(l.length/PER)-1);ui.hlm=Math.min(ui.hlm,mx);const aw=ui.hlm*PER,t=l.slice(aw,aw+PER);
    const kp=(k,n,v)=>`<button type="button" id="kp-pd-${k||'semua'}" data-a="pd-cek" data-k="${k}" aria-pressed="${ui.cek===k}"><span>${n}</span><p class="angka">${N(v)}</p></button>`;
    return `<div class="kpi tiga">${kp('','Total produk',jm)}${Object.entries(CEK).map(([k,[n,f]])=>kp(k,n,S.produk.filter(f).length)).join('')}</div>${alat}
    <div class="chips grup" role="group" aria-label="Kelompok kode">${[['','Semua',jm],...S.kel.map(([k,n])=>[k,k,n])].map(([k,n,j])=>`<button type="button" data-a="pd-kel" data-k="${esc(k)}" aria-pressed="${ui.kel===k}">${esc(n)}<small>${N(j)}</small></button>`).join('')}</div>
    <section><div class="kpala"><h2>${ui.cek?esc(CEK[ui.cek][0]):'Daftar produk'}<span class="jm">${N(l.length)}</span></h2>${KP.length?btn('pd-proses',ui.proses?'Sembunyikan proses':'Tampilkan proses','l ps-tb'):''}</div><div class="scroll"><table class="produk ${ui.proses&&KP.length?'lebar-pr':''}"><thead>${kepalaTabel()}</thead><tbody>${t.map(baris).join('')||'<tr class="kosongr"><td colspan="${8+KP.length}"><p class="kosong">Tidak ada produk yang cocok.</p></td></tr>'}</tbody></table></div>
    ${mx?`<div class="hlm"><span>${N(aw+1)}–${N(aw+t.length)} dari ${N(l.length)}</span><div>${btn('pd-hlm','Sebelumnya','',`data-k="-1" id="hl-a" ${ui.hlm?'':'disabled'}`)}${btn('pd-hlm','Berikutnya','',`data-k="1" id="hl-b" ${ui.hlm<mx?'':'disabled'}`)}</div></div>`:''}</section>`},
  input(t){if(t.id==='q-pd'){ui.cari=t.value;ui.hlm=0;render()}}};
aksi['pd-cek']=b=>{ui.cek=b.dataset.k;ui.hlm=0;if(!ui.cek){ui.kel='';ui.cari=''}render()};aksi['pd-kel']=b=>{ui.kel=b.dataset.k;ui.hlm=0;render()};aksi['pd-hlm']=b=>{ui.hlm+=+b.dataset.k;render();scrollTo(0,0)};
aksi['pd-proses']=()=>{ui.proses=!ui.proses;render()};
aksi['pd-urut']=b=>{const k=b.dataset.k;if(ui.urut!==k){ui.urut=k;ui.turun=false}else if(!ui.turun)ui.turun=true;else{ui.urut='';ui.turun=false}ui.hlm=0;render()};
aksi['pd-csv']=()=>csv('produk-becuanda.csv',[['Nama Barang','Kode Produk',...PR(),'Harga Jual','HPP','Harga Jual Marketplace'],...S.produk.map(p=>[p.nama,p.kode,...PR().map(x=>p.proses.includes(x)?'TRUE':'FALSE'),p.jual||'',p.hpp||'',p.mp||''])]);
const tulis=(k,isi,ok,undo)=>simpan(DOK,{produk:{[kunci(k)]:isi}},ok,undo), salin=p=>Object.fromEntries(KOL.map(k=>[k,p[k]])), ambil=k=>S.P.get(kunci(k));
aksi['pd-hapus']=b=>{const p=salin(ambil(b.dataset.k));tulis(p.kode,{hapus:true},`${p.nama} dihapus.`,()=>tulis(p.kode,{...p,hapus:false},'Produk dikembalikan.'))};
aksi['pd-tambah']=()=>{if(bisa())bukaForm('produk',{awal:ui.kel&&ui.kel!=='Lainnya'?ui.kel:''})};aksi['pd-ubah']=b=>{if(bisa())bukaForm('produk',{kode:b.dataset.k})};
aksi['pd-salin']=b=>{if(!bisa())return;const p=ambil(b.dataset.k);bukaForm('produk',{awal:depan(p.kode),dari:p.kode})};
// nomor berikutnya mengikuti penulisan kode yang sudah ada di kelompok itu: "TBR - 0001" atau "DUS-0001"
function kodeBaru(d){const l=S.produk.filter(p=>depan(p.kode)===d),c=l.at(-1)?.kode.match(/^(.*?)(\d+)\s*$/),n=Math.max(0,...l.map(p=>nomor(p.kode)))+1;return(c?c[1]:d+' - ')+String(n).padStart(c?c[2].length:4,'0')}
// ---- saran kode dari nama barang ----
const ABAI=new Set('dan and the with untuk for dari of di series seri edition edisi premium basic original full mix new model warna ukuran size dewasa anak pria wanita unisex all hitam putih merah biru hijau kuning coklat cokelat abu navy cream krem maroon pink ungu orange oren army black white red blue green yellow brown grey gray muda tua'.split(' '));
const kata=n=>[...new Set(String(n).toLowerCase().split(/[^a-z]+/).filter(x=>x.length>1))];
function saranKode(nama){const N0=S.produk.length,df=new Map();for(const p of S.produk)for(const x of kata(p.nama))df.set(x,(df.get(x)||0)+1);
  const umum=x=>N0>=8&&(df.get(x)||0)>N0*.6,k=kata(nama).filter(x=>!umum(x)),inti=k.filter(x=>!ABAI.has(x)),out=[],tambah=(d,ket)=>{if(d&&d!=='Lainnya'&&!out.some(o=>o.d===d))out.push({d,kode:kodeBaru(d),ket})};
  // 1. kelompok kode dari produk yang paling mirip; kata yang jarang dipakai lebih menentukan
  if(inti.length){const b=x=>Math.log(1+N0/(df.get(x)||1)),l=S.produk.map(p=>{const q=kata(p.nama),s=inti.filter(x=>q.includes(x));return[p,s.reduce((a,x)=>a+b(x),0)/Math.sqrt(q.length||1),s.length]}).filter(x=>x[2]>=Math.max(1,Math.ceil(inti.length*.5))).sort((a,b)=>b[1]-a[1]).slice(0,7),v=new Map();l.forEach(([p,s],i)=>{const d=depan(p.kode);v.set(d,(v.get(d)||0)+s/(i+1))});[...v].sort((a,b)=>b[1]-a[1]).slice(0,2).forEach(([d])=>tambah(d,'produk mirip'))}
  // 2. singkatan nama: huruf depan tiap kata, atau huruf mati kalau hanya satu kata
  const u=inti.length?inti:k;if(u.length>1){tambah(u.slice(0,3).map(x=>x[0]).join('').toUpperCase(),'singkatan');if(u.length>2)tambah(u.slice(0,2).map(x=>x[0]).join('').toUpperCase(),'singkatan')}else if(u.length&&u[0].length>2)tambah((u[0][0]+u[0].slice(1).replace(/[aeiou]/g,'').slice(0,2)).toUpperCase().padEnd(2,u[0][1].toUpperCase()),'singkatan');
  return out.slice(0,3)}
const f=(l,x,k='')=>`<label class="f ${k}">${l}${x}</label>`, uang=(id,v)=>`<input id="${id}" inputmode="numeric" data-uang value="${v?N(v):''}" placeholder="0" autocomplete="off">`;
const v=i=>$(i).value.trim(), salah=t=>{$('salah').textContent=t};
aksi['pd-depan']=b=>{st.F.sendiri=true;$('i-kode').value=kodeBaru(b.dataset.k);form.produk.hidup();$('i-nama').focus()};
aksi['pd-saran']=b=>{st.F.sendiri=true;$('i-kode').value=b.dataset.k;form.produk.hidup();$('i-kode').focus()};
aksi['pd-lihat']=b=>{const F=st.F;F.info='';F.lihat=F.lihat===b.id?'':b.id;form.produk.ada(F)};
const isiDari=p=>{$('i-jual').value=p.jual?N(p.jual):'';$('i-hpp').value=p.hpp?N(p.hpp):'';$('i-mp').value=p.mp?N(p.mp):'';document.querySelectorAll('[data-proses]').forEach(e=>e.checked=p.proses.includes(e.dataset.proses))};
aksi['pd-contoh']=b=>{const p=ambil(b.dataset.k);isiDari(p);if(!st.F.sendiri){$('i-kode').value=kodeBaru(depan(p.kode));st.F.sendiri=true}st.F.lihat='';st.F.info=`Harga dan proses disalin dari ${p.kode}. Nama tidak ikut disalin.`;form.produk.hidup();$('i-nama').focus()};
form.produk={
  isi(F){F.sendiri??=!!(F.kode||F.awal);const p=F.kode?ambil(F.kode):F.dari?{...ambil(F.dari),nama:''}:{proses:[]},kode=F.kode||(F.awal?kodeBaru(F.awal):'');
    return `<div class="kepala"><h2 id="dj">${F.kode?'Ubah produk':'Produk baru'}</h2><button type="button" class="bulat" data-a="tutup" aria-label="Tutup">×</button></div><div class="${F.kode?'':'bagi'}"><div>
    ${!F.kode&&S.kel.length?`<div class="f langkah" role="group" aria-label="Kelompok kode"><span>Kelompok kode</span><div class="chips" id="kelp">${S.kel.filter(k=>k[0]!=='Lainnya').slice(0,30).map(([k])=>`<button type="button" data-a="pd-depan" data-k="${esc(k)}">${esc(k)}</button>`).join('')}</div></div>`:''}
    <div class="grid nmkd">${f('Nama barang',`<input id="i-nama" value="${esc(p.nama||'')}" autocomplete="off">`)}${f('Kode produk',`<input id="i-kode" value="${esc(kode)}" ${F.kode?'readonly':'placeholder="TBR - 0001"'} autocomplete="off">`)}</div>
    ${F.kode?'':'<div class="saran" id="saran"></div>'}
    <div class="grid">${f('Harga jual (Rp)',uang('i-jual',p.jual))}${f('HPP (Rp)',uang('i-hpp',p.hpp))}${f('Harga jual marketplace (Rp)',uang('i-mp',p.mp))}</div><p class="lengkap" id="mg"></p>
    <details ${p.proses.length?'open':''}><summary>Proses produksi<span class="jm" id="jp"></span></summary><div class="prs"><label class="f c smua"><input type="checkbox" id="semua-pr">Pilih semua</label>${PR().map(x=>`<label class="f c"><input type="checkbox" data-proses="${esc(x)}" ${p.proses.includes(x)?'checked':''}>${esc(x)}</label>`).join('')}</div></details></div>${F.kode?'':'<div class="ada" id="ada"></div>'}</div>
    <p class="salah" id="salah" role="alert"></p><div class="kaki">${F.kode?'':'<button type="submit" value="lagi">Simpan &amp; tambah lagi</button>'}<button type="submit" class="u" id="simpan">Simpan</button></div>`},
  // produk yang sudah ada: yang namanya mirip di atas, lalu yang sekelompok dengan kode yang sedang diisi
  ada(F){const w=$('ada');if(!w)return;const k=v('i-kode'),d=k?depan(/\d$/.test(k)?k:k+'0'):'',n=nk(v('i-nama')),kata=v('i-nama').toLowerCase().split(/\s+/).filter(x=>x.length>2);
    const mirip=n.length>2?S.produk.map(p=>[p,nk(p.nama)===n?99:kata.filter(x=>p.nama.toLowerCase().includes(x)).length]).filter(x=>x[1]&&x[1]>=Math.max(1,Math.ceil(kata.length*.6))).sort((a,b)=>b[1]-a[1]).slice(0,5).map(x=>x[0]):[];
    const l=(d&&S.kel.some(x=>x[0]===d)?S.produk.filter(p=>depan(p.kode)===d):S.produk).slice().sort(banding.kode).reverse(),dt=(t,x)=>`<div><dt>${t}</dt><dd>${x}</dd></div>`;
    const br=(p,a)=>{const id=a+kunci(p.kode),o=F.lihat===id;return `<button type="button" class="br" style="--d:0" id="${id}" data-a="pd-lihat" aria-expanded="${o}"><span class="kd">${esc(p.kode)}</span><span>${esc(p.nama)}</span>${kunci(p.kode)===kunci(k||'-')?pill('Kode dipakai','merah'):''}${ik('panah')}</button>${o?`<div class="rin"><dl>${dt('Harga jual',rp(p.jual))}${dt('HPP',rp(p.hpp))}${dt('Margin',teksMargin(p))}${dt('Marketplace',rp(p.mp))}${dt('Proses',p.proses.length?esc(p.proses.join(', ')):'–')}</dl>${btn('pd-contoh','Pakai isian yang sama','u',`data-k="${esc(p.kode)}"`)}</div>`:''}`};
    const sc=w.querySelector('.gulung')?.scrollTop,fid=document.activeElement?.id;
    w.innerHTML=`<p class="aj"><b>Produk yang sudah ada</b><span>${N(l.length)} produk</span></p>${F.info?`<p class="ok" role="status" style="font-weight:600;margin-bottom:10px">${esc(F.info)}</p>`:''}${mirip.length?`<div class="mirip"><p>Nama mirip sudah ada</p>${mirip.map(p=>br(p,'mr-')).join('')}</div>`:''}${l.length?`<div class="gulung" tabindex="0" role="region" aria-label="Produk yang sudah ada">${l.slice(0,60).map(p=>br(p,'br-')).join('')}</div>${l.length>60?'<p class="mut ket" style="margin:8px 0 0">60 terbaru ditampilkan.</p>':''}`:'<p class="mut">Belum ada produk.</p>'}`;
    const fk=fid&&$(fid);if(fk&&w.contains(fk))fk.focus({preventScroll:true});if(sc!=null&&w.querySelector('.gulung'))w.querySelector('.gulung').scrollTop=sc},
  // saran mengisi kolom kode selama kodenya belum diketik atau dipilih sendiri
  saran(F){const w=$('saran');if(!w)return;const n=v('i-nama'),l=n.length>2?saranKode(n):[];if(!F.sendiri)$('i-kode').value=l[0]?.kode||(F.awal?kodeBaru(F.awal):'');
    w.innerHTML=l.length?`<span>Saran kode</span>${l.map(o=>`<button type="button" data-a="pd-saran" data-k="${esc(o.kode)}" aria-pressed="${kunci(o.kode)===kunci(v('i-kode')||'-')}">${esc(o.kode)}<small>${o.ket}</small></button>`).join('')}`:'<span>Kode disarankan dari nama barang. Bisa juga diketik sendiri.</span>'},
  hidup(){const F=st.F;if(!F)return;this.saran(F);const d=v('i-kode')?depan(v('i-kode')):'';$('kelp')?.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===d));
    const p={jual:num(v('i-jual')),hpp:num(v('i-hpp')),mp:num(v('i-mp'))},m=margin(p);$('mg').innerHTML=m===null?'Margin muncul setelah harga jual dan HPP diisi.':`Margin dari harga jual<b class="${m<=0?'neg':''}">${rupiah(m)} (${persen(p)}%)</b>${p.mp?`Dari harga marketplace: ${rupiah(p.mp-p.hpp)} (${Math.round((p.mp-p.hpp)/p.mp*100)}%), belum dipotong biaya marketplace`:''}`;
    const c=document.querySelectorAll('[data-proses]:checked').length;const jm=document.querySelectorAll('[data-proses]').length,sm=$('semua-pr');$('jp').textContent=c?(c===jm?`semua dipilih (${c})`:`${c} dari ${jm} dipilih`):'belum dipilih';sm.checked=c>0&&c===jm;sm.indeterminate=c>0&&c<jm;sm.closest('label').hidden=!jm;this.ada(F)},
  input(t,F){if(t.id==='semua-pr')return;if(t.id==='i-kode')F.sendiri=!!t.value.trim();this.hidup()},
  lengkapi(){const e=$('i-kode');if(!e||e.readOnly)return;const x=e.value.trim().toUpperCase().replace(/\s*-?\s*$/,'');if(/^[A-Z]{1,8}$/.test(x)){e.value=kodeBaru(x);this.hidup()}},
  async simpan(F,lagi){this.lengkapi();const kode=v('i-kode').replace(/\s+/g,' '),nama=v('i-nama').replace(/\s+/g,' ');salah('');
    if(!kode)return salah('Isi kode produk.');if(kode.length>40||!/\d$/.test(kode)||!/^[A-Za-z0-9 ._\/-]+$/.test(kode))return salah('Format kode belum benar. Contoh: TBR - 0001.');
    if(!F.kode&&ambil(kode))return salah(`Kode ${kode} sudah dipakai ${ambil(kode).nama}.`);if(!nama)return salah('Isi nama barang.');if(nama.length>200)return salah('Nama barang terlalu panjang.');
    const j=num(v('i-jual')),h=num(v('i-hpp')),m=num(v('i-mp'));if(j<0||h<0||m<0)return salah('Harga tidak boleh minus.');
    const sama=S.produk.find(p=>nk(p.nama)===nk(nama)&&kunci(p.kode)!==kunci(kode));if(sama&&F.tetap!==nama){F.tetap=nama;return salah(`Nama ini sudah dipakai di ${sama.kode}. Klik Simpan lagi kalau memang benar.`)}
    const lama=F.kode?salin(ambil(F.kode)):null,isi={kode:lama?lama.kode:kode,nama,jual:j,hpp:h,mp:m,proses:[...document.querySelectorAll('[data-proses]:checked')].map(e=>e.dataset.proses),hapus:false,buat:!lama};
    if(!await tulis(isi.kode,isi,lama?'Perubahan tersimpan.':`${nama} tersimpan.`,()=>tulis(isi.kode,lama||{hapus:true},lama?'Dikembalikan seperti semula.':'Produk baru dibatalkan.')))return;
    const d=depan(isi.kode);tutup();render();if(lagi){S=data();bukaForm('produk',{awal:d==='Lainnya'?'':d,sendiri:false});$('i-nama').focus()}}};
document.addEventListener('change',e=>{if(st.F?.k==='produk'){if(e.target.id==='i-kode')form.produk.lengkapi();else if(e.target.id==='semua-pr'){document.querySelectorAll('[data-proses]').forEach(x=>x.checked=e.target.checked);form.produk.hidup()}else if(e.target.dataset.proses)form.produk.hidup()}});
// ---- import dari sheet Database Produk ----
const angka=x=>{if(typeof x==='number')return x;const s=String(x||'').replace(/rp|\s/gi,'');if(!s||s==='-')return 0;if(/^\d{1,3}([.,]\d{3})+$/.test(s))return +s.replace(/[.,]/g,'');if(/^\d+([.,]\d{1,2})?$/.test(s))return +s.replace(',','.');return /^\d{1,3}(\.\d{3})+,\d+$/.test(s)?+s.replace(/\./g,'').replace(',','.'):/^\d{1,3}(,\d{3})+\.\d+$/.test(s)?+s.replace(/,/g,''):NaN};
const NAMA={jual:'Harga jual',hpp:'HPP',mp:'Harga marketplace'};
ERP.impor.produk={judul:'Database Produk',sheet:['Database Produk','Produk'],wajib:['Nama Barang','Kode Produk'],file:'template-produk-becuanda.xlsx',
  periksa(R){const kol={nama:'Nama Barang',kode:'Kode Produk',jual:'Harga Jual',hpp:'HPP',mp:'Harga Jual Marketplace'};PR().forEach((x,i)=>kol['x'+i]=x);const T=ERP.bacaTabel(R,kol,this.wajib);if(!T)return null;
    const ada=new Map(),out=[];let kosong=0;for(const b of T.baris){const kode=String(b.kode).trim(),nama=String(b.nama).trim();if(!kode&&!nama)continue;if(kode&&!nama){kosong++;continue}
      const isi={kode,nama,proses:PR().filter((x,i)=>/^(true|1|ya|v|x)$/i.test(String(b['x'+i])))},ket=[];if(!kode)ket.push('Kode kosong');else if(kode.length>40||!/^[A-Za-z0-9 ._\/-]+$/.test(kode))ket.push('Format kode belum benar');if(nama.length>200)ket.push('Nama terlalu panjang');
      for(const k in NAMA){isi[k]=angka(b[k]);if(!(isi[k]>=0)){ket.push(`${NAMA[k]} bukan angka: ${b[k]}`)}}
      const q=kunci(kode);if(kode&&ada.has(q))ket.push(`Kode sama dengan baris ${ada.get(q)}`);else ada.set(q,b.no);
      let status='baru';const l=S.P.get(q);if(ket.length)status='salah';else if(l){for(const k in NAMA)if(T.ix[k]>=0&&l[k]!==isi[k])ket.push(`${NAMA[k]}: ${rp(l[k])} → ${rp(isi[k])}`);if(nk(l.nama)!==nk(nama))ket.push(`Nama: ${l.nama} → ${nama}`);if(T.ix.x0>=0&&l.proses.join()!==isi.proses.join())ket.push('Proses produksi berbeda');status=ket.length?'ubah':'sama';isi.kode=l.kode;for(const k in NAMA)if(T.ix[k]<0)isi[k]=l[k];if(T.ix.x0<0)isi.proses=l.proses}
      else{const w=[];if(!isi.jual)w.push('Harga jual kosong');if(!isi.hpp)w.push('HPP kosong');ket.push(...w)}
      out.push({no:b.no,kode,nama,status,ket,isi})}
    return out.length||kosong?{baris:out,kosong}:{baris:[],kosong:0}},
  simpan(l){const isi={},balik={};for(const b of l){const k=kunci(b.isi.kode),x=S.P.get(k);isi[k]={...b.isi,hapus:false,buat:!x};balik[k]=x?salin(x):{hapus:true}}return simpan(DOK,{produk:isi},`${N(l.length)} produk diimport.`,()=>simpan(DOK,{produk:balik},'Import dibatalkan.'))},
  template(){return[['Database Produk',[['Database Produk'],['Produk'],['Nama Barang','Kode Produk',...PR(),'Harga Jual','HPP','Harga Jual Marketplace'],['Contoh Produk (hapus baris ini)','CTH - 0001',...PR().map(()=>false),135000,65000,225000]]]]}};
}
