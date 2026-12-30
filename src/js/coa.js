// Master Data > COA. Data awal dari data/coa.json, perubahan disimpan di dokumen master/coa.
{
const{$,esc,N,num,nk,ik,plus,btn,pill,halaman,aksi,form,st,render,pesan,bisa,simpan,bukaForm,tutup,csv}=ERP;
const DOK='master/coa', GRUP=[['1','Aset'],['2','Liabilitas'],['3','Ekuitas'],['4','Pendapatan'],['5','HPP & biaya']];
const POS={LPK:'Posisi keuangan (LPK)',LR:'Laba rugi (LR)'}, SAL={D:'Debit',C:'Kredit'};
const KOL=['nama','account','type2','pos','saldo','kasbank','awal','cfd','cfk','analisis'];
let A=null, ui={tab:'akun',cari:'',grup:'',acc:'',cek:false,tutup:[],bukaH:[],caricf:''};
const kunci=k=>'k'+k.replace(/\./g,'_');                        // 1.1-1-1 -> k1_1-1-1
const bagian=k=>k.split(/([.-])/).filter(x=>x).map(x=>/\d/.test(x)?x.padStart(5,'0'):x==='.'?'!':'#').join('');
const urut=(a,b)=>bagian(a.kode)<bagian(b.kode)?-1:1;
const head=k=>k.slice(0,3).replace(/-+$/,'')+'-';               // sama dengan rumus LEFT(kode;3)&"-" di sheet
const lengkap=(k,n)=>`${k} | ${n}`;
// Induk: 1.1-1-1 -> 1.1-1 -> 1.1- (kalau ada) -> 1
function calonInduk(k){const r=[];const p=k.replace(/-$/,'').split('-');if(p.length>2)r.push(p.slice(0,-1).join('-'));if(p.length===2)r.push(p[0]+'-');if(/\./.test(k))r.push(k[0]);return r.filter(x=>x!==k)}
// hasilnya disimpan selama datanya belum berubah: Kas & Bank membaca daftar akun ribuan kali
let simpanan=null;const data=()=>{const d=st.doc[DOK];if(!simpanan||simpanan.A!==A||simpanan.d!==d)simpanan={A,d,v:olah()};return simpanan.v};
function olah(){const o=st.doc[DOK]?.isi||{},gab=(base,ov,f)=>{const m=new Map(base.map(x=>[f(x),x]));for(const[k,v]of Object.entries(ov||{}))v.hapus?m.delete(k):m.set(k,{...(m.get(k)||{}),...v});return[...m.values()]};
  const akun=gab(A.akun,o.akun,x=>kunci(x.kode)).filter(x=>x.kode).sort(urut), P=new Map(akun.map(a=>[a.kode,a]));
  for(const a of akun){a.induk=calonInduk(a.kode).find(k=>P.has(k))||'';a.anak=[];a.masalah=[]}
  for(const a of akun)if(a.induk)P.get(a.induk).anak.push(a);
  for(const a of akun){a.d=0;for(let k=a.induk;k;k=P.get(k).induk)a.d++;if(!a.type2)a.masalah.push('Type2 kosong');if(a.account==='Sub'&&!a.analisis)a.masalah.push('Analisis kosong');if(a.kode.replace(/-$/,'').split('-').length>2&&a.induk!==calonInduk(a.kode)[0])a.masalah.push('Akun induk tidak ada')}
  const cf=gab(A.cf,o.cf,x=>x.id||kunci(x.kode)+'~'+x.nama).filter(x=>x.kode).sort((a,b)=>a.kode<b.kode?-1:a.kode>b.kode?1:0),n={};for(const c of cf)n[c.kode]=(n[c.kode]||0)+1;for(const c of cf)c.ganda=n[c.kode]>1;
  return{akun,P,cf}}
let S;
// Head yang isinya hanya Sub Account. Di tampilan Akun induk, isinya tertutup sampai diklik.
const daun=a=>a.anak.length>0&&!a.anak.some(x=>x.account==='Head');
const level=a=>a.kode.length===1?'h0':a.account==='Head'?'hd2':'s';
function barisAkun(a,paksa,lihat,datar){const dh=ui.acc==='Head'&&daun(a),o=dh?ui.bukaH.includes(a.kode):paksa||!ui.tutup.includes(a.kode),ada=!datar&&(dh||a.anak.some(x=>lihat.has(x.kode)));
  return `<tr class="${level(a)} ${a.nonaktif?'off':''}"><td><div class="n" style="--d:${datar?0:a.d}">${ada?`<button type="button" class="lip" id="lp-${esc(a.kode)}" data-a="coa-lipat" data-k="${esc(a.kode)}" aria-expanded="${o}" aria-label="${o?'Tutup':'Buka'} ${esc(a.nama)}">${ik('panah')}</button>`:'<span style="width:32px;flex:none"></span>'}<span class="kd">${esc(a.kode)}</span>${ada?`<button type="button" class="nmb" data-a="coa-lipat" data-k="${esc(a.kode)}" tabindex="-1"><b>${esc(a.nama)}</b>${dh&&!o?`<small>${N(a.anak.length)} sub</small>`:''}</button>`:`<b>${esc(a.nama)}</b>`}${a.kasbank?pill('Kas & Bank','biru'):''}${a.nonaktif?pill('Nonaktif','abu'):''}${a.masalah.map(m=>pill(m,'kuning')).join('')}</div></td>
  <td class="sm">${a.account}</td><td class="sm">${esc(a.type2||'–')}</td><td class="sm">${esc(a.pos)}</td><td class="sm">${SAL[a.saldo]||'–'}</td><td class="sm">${esc(a.analisis||'–')}</td>${[a.cfd,a.cfk].map(x=>`<td class="sm cf">${a.account==='Head'?'':esc(x||'–')}</td>`).join('')}
  <td class="kn">${a.account==='Head'?btn('coa-tambah',ik('plus'),'bulat',`data-induk="${esc(a.kode)}" aria-label="Tambah akun di ${esc(a.nama)}" title="Tambah akun di ${esc(a.nama)}"`):''}<button type="button" class="titik" data-a="titik" aria-label="Aksi ${esc(a.nama)}">⋯</button><template>${btn('coa-ubah','Ubah','',`data-k="${esc(a.kode)}"`)}${btn('coa-aktif',a.nonaktif?'Aktifkan':'Nonaktifkan','',`data-k="${esc(a.kode)}"`)}${a.anak.length?'':btn('coa-hapus','Hapus','bhy',`data-k="${esc(a.kode)}"`)}</template></td></tr>`}
function tabAkun(){const s=nk(ui.cari),saring=s||ui.cek,cocok=a=>(!s||ERP.adaKata(a.kode+' '+a.nama+' '+a.type2+' '+a.analisis,ui.cari))&&(!ui.cek||a.masalah.length)&&(!ui.acc||(ui.acc==='kb'?a.kasbank:a.account===ui.acc)), datar=ui.acc==='Sub'||ui.acc==='kb';
  const lihat=new Set();let n=0;for(const a of S.akun)if((!ui.grup||a.kode[0]===ui.grup)&&cocok(a)){n++;lihat.add(a.kode);if(saring&&!datar)for(let k=a.induk;k;k=S.P.get(k).induk)lihat.add(k)}
  if(ui.acc==='Head')for(const k of ui.bukaH)if(lihat.has(k))for(const x of S.P.get(k)?.anak||[])lihat.add(x.kode);
  const tampak=S.akun.filter(a=>{if(!lihat.has(a.kode))return false;if(saring||datar)return true;for(let k=a.induk;k;k=S.P.get(k).induk)if(ui.tutup.includes(k))return false;return true});
  const mas=S.akun.filter(a=>a.masalah.length).length,jm=g=>S.akun.filter(a=>!g||a.kode[0]===g).length;
  return `<div class="aksi">${btn('coa-tambah',plus('Akun'),'u')}<input id="q-coa" type="search" placeholder="Cari kode, nama, atau type" aria-label="Cari akun" value="${esc(ui.cari)}">${btn('impor',ik('impor')+'Import','','data-k="coa"')}${st.dl?btn('coa-csv',ik('unduh')+'Unduh CSV'):''}</div>
  <div class="chips grup" role="group" aria-label="Kelompok akun">${[['','Semua'],...GRUP].map(([k,t])=>`<button type="button" data-a="coa-grup" data-k="${k}" aria-pressed="${ui.grup===k}">${esc(t)}<small>${jm(k)}</small></button>`).join('')}${mas||ui.cek?`<button type="button" data-a="coa-cek" aria-pressed="${ui.cek}">Perlu dicek<small>${mas}</small></button>`:''}</div>
  <section><div class="kpala"><h2>${{'':'Daftar akun',Head:'Akun induk',Sub:'Sub account',kb:'Kas & bank'}[ui.acc].replace('&','&amp;')}<span class="jm">${N(n)}</span></h2>${ui.acc?btn('coa-acc','Tampilkan semua akun','l','data-k=""'):''}${saring||datar?'':btn('coa-semua',ui.tutup.length?'Buka semua':'Tutup semua','l')}</div>
  <div class="scroll"><table class="pohon"><thead><tr><th>Kode dan nama akun</th><th>Account</th><th>Type2</th><th>Pos</th><th>Saldo</th><th>Analisis</th><th>Akun CF (Debit)</th><th>Akun CF (Kredit)</th><th></th></tr></thead><tbody>${tampak.map(a=>barisAkun(a,saring,lihat,datar)).join('')||'<tr class="kosongr"><td colspan="9"><p class="kosong">Tidak ada akun yang cocok.</p></td></tr>'}</tbody></table></div></section>`}
function tabCf(){const s=nk(ui.caricf),l=S.cf.filter(c=>!s||ERP.adaKata(c.kode+' '+c.nama,ui.caricf)),pakai={};for(const a of S.akun)for(const k of new Set([a.cfd,a.cfk]))if(k)pakai[k]=(pakai[k]||0)+1;
  return `<div class="aksi">${btn('cf-tambah',plus('Akun arus kas'),'u')}<input id="q-cf" type="search" placeholder="Cari kode atau nama" aria-label="Cari akun arus kas" value="${esc(ui.caricf)}"></div>
  <section><div class="kpala"><h2>Akun arus kas<span class="jm">${N(l.length)}</span></h2></div><div class="scroll"><table class="pohon"><thead><tr><th>Nomor dan nama akun</th><th>Kelompok analisis</th><th class="r">Dipakai akun</th><th></th></tr></thead><tbody>${l.map(c=>{const d=c.kode.length===1?0:c.kode.includes('.')?2:1,p=pakai[lengkap(c.kode,c.nama)]||0,id=esc(c.id||kunci(c.kode)+'~'+c.nama);return `<tr class="${['h0','hd2','s'][d]}"><td><div class="n" style="--d:${d}"><span class="kd">${esc(c.kode)}</span><b>${esc(c.nama)}</b>${c.ganda?pill('Kode ganda','kuning'):''}</div></td><td class="sm">${esc(c.kelompok||'–')}</td><td class="r sm">${d===2?N(p):''}</td><td class="kn"><button type="button" class="titik" data-a="titik" aria-label="Aksi ${esc(c.nama)}">⋯</button><template>${btn('cf-ubah','Ubah','',`data-k="${id}"`)}${p?'':btn('cf-hapus','Hapus','bhy',`data-k="${id}"`)}</template></td></tr>`}).join('')||'<tr class="kosongr"><td colspan="4"><p class="kosong">Tidak ada yang cocok.</p></td></tr>'}</tbody></table></div></section>`}
let subs=null;const akunSub=()=>{if(!A)return[];const D=data();if(subs?.D!==D)subs={D,l:D.akun.filter(a=>a.account==='Sub').map(a=>({kode:a.kode,nama:a.nama,nonaktif:a.nonaktif,kasbank:!!a.kasbank,awal:+a.awal||0,saldo:a.saldo,cfd:a.cfd||'',cfk:a.cfk||''}))};return subs.l};
halaman.coa={akunSub,namaSemua:()=>A?data().akun.map(a=>a.nama):[],cf:()=>A?data().cf:[],judul:'COA',dok:DOK,siap:()=>!!A,
  async muat(){const r=await fetch('data/coa.json');if(!r.ok)throw 0;A=await r.json()},
  tampil(){S=data();const h=S.akun.filter(a=>a.account==='Head').length,k=S.akun.filter(a=>a.kasbank).length;
    const kp=(v,t,n)=>`<button type="button" id="kp-${v||'semua'}" data-a="coa-acc" data-k="${v}" aria-pressed="${ui.tab==='akun'&&ui.acc===v}"><span>${t}</span><p class="angka">${N(n)}</p></button>`;
    return `<div class="kpi tiga">${kp('','Total akun',S.akun.length)}${kp('Head','Akun induk (Head)',h)}${kp('Sub','Sub account',S.akun.length-h)}${kp('kb','Kas &amp; bank',k)}</div>
    <div class="garis" role="tablist"><button type="button" role="tab" data-a="coa-tab" data-k="akun" aria-selected="${ui.tab==='akun'}">Chart of Account</button><button type="button" role="tab" data-a="coa-tab" data-k="cf" aria-selected="${ui.tab==='cf'}">Cash Flow Account</button></div>${ui.tab==='cf'?tabCf():tabAkun()}`},
  input(t){if(t.id==='q-coa'){ui.cari=t.value;render()}if(t.id==='q-cf'){ui.caricf=t.value;render()}},
  simpanUi:()=>ui,pulih(u){Object.assign(ui,u)}};
aksi['coa-tab']=b=>{ui.tab=b.dataset.k;render()};aksi['coa-grup']=b=>{ui.grup=b.dataset.k;render()};aksi['coa-cek']=()=>{ui.cek=!ui.cek;render()};
aksi['coa-acc']=b=>{ui.acc=b.dataset.k;ui.tab='akun';render()};
aksi['coa-lipat']=b=>{const k=b.dataset.k,a=S.P.get(k);if(ui.acc==='Head'&&daun(a)){const n=ui.bukaH.indexOf(k);n<0?ui.bukaH.push(k):ui.bukaH.splice(n,1);return render()}const i=ui.tutup.indexOf(k);if(ui.cari||ui.cek)return;i<0?ui.tutup.push(k):ui.tutup.splice(i,1);render()};
aksi['coa-semua']=()=>{ui.tutup=ui.tutup.length?[]:S.akun.filter(a=>a.anak.length&&a.kode.length>1).map(a=>a.kode);render()};
aksi['coa-csv']=()=>csv('coa-becuanda.csv',[['Head','Kode','Nama Akun','Nama Akun Lengkap','Account','Type2','Pos','Saldo','Kas & Bank','Saldo Awal','Akun CF (Debit)','Akun CF (Kredit)','Analisis','Status'],...S.akun.map(a=>[head(a.kode),a.kode,a.nama,lengkap(a.kode,a.nama),a.account+' Account',a.type2,a.pos,a.saldo,a.kasbank?'Kas & Bank':'',a.awal||'',a.cfd,a.cfk,a.analisis,a.nonaktif?'Nonaktif':'Aktif'])]);
const tulis=(k,isi,ok,undo)=>simpan(DOK,{akun:{[kunci(k)]:isi}},ok,undo);
const salin=a=>Object.fromEntries(['kode',...KOL,'nonaktif'].map(k=>[k,a[k]??(k==='awal'?0:k==='kasbank'||k==='nonaktif'?false:'')]));
aksi['coa-aktif']=b=>{if(!bisa())return;const a=S.P.get(b.dataset.k),v=!a.nonaktif;tulis(a.kode,{kode:a.kode,nonaktif:v},v?'Akun dinonaktifkan.':'Akun diaktifkan.',()=>tulis(a.kode,{nonaktif:!v},'Dikembalikan.'))};
aksi['coa-hapus']=b=>{if(!bisa())return;const a=salin(S.P.get(b.dataset.k)),pk=ERP.akun.dipakai(a.kode),kb=halaman.kas?.pakai?.(a.kode);const jm=halaman.manual?.pakai?.(a.kode);if(ERP.panggil&&!(halaman.kas?.siap()&&halaman.manual?.siap()))return ERP.pesan('Akun ini tidak bisa dihapus karena akses Kas & Bank tidak ada, jadi pemakaiannya tidak bisa diperiksa.');if(kb)return ERP.pesan(`${a.nama} sudah dipakai ${N(kb)} transaksi Kas & Bank, jadi tidak bisa dihapus.`);if(halaman.aset?.pakai(a.kode))return ERP.pesan(`${a.nama} dipakai di menu Aset, jadi tidak bisa dihapus.`);if(jm)return ERP.pesan(`${a.nama} sudah dipakai ${N(jm)} jurnal manual, jadi tidak bisa dihapus.`);if(['ppnm','hutang','piutang','ppnk','jual','wip','gaji','hutlain','selisih'].map(ERP.kodeA).includes(a.kode))return ERP.pesan(`${a.nama} dipakai jurnal otomatis, jadi tidak bisa dihapus.`);if(pk)return ERP.pesan(`${a.nama} masih dipakai ${N(pk)} barang di Database Material, jadi tidak bisa dihapus.`);tulis(a.kode,{hapus:true},`${a.nama} dihapus.`,()=>tulis(a.kode,{...a,hapus:false},'Akun dikembalikan.'))};
// kode berikutnya di bawah satu induk
function kodeBaru(ind){const p=S.P.get(ind);if(!p)return'';if(ind.length===1){const n=Math.max(0,...S.akun.filter(a=>a.kode.startsWith(ind+'.')).map(a=>+a.kode.slice(2).split('-')[0]||0));return `${ind}.${n+1}-`+(p.anak.some(a=>a.kode.endsWith('-'))?'':'1')}
  const aw=ind.endsWith('-')?ind:ind+'-',n=S.akun.filter(a=>a.kode!==ind&&a.kode.startsWith(aw)).map(a=>+a.kode.slice(aw.length).split('-')[0]||0).filter(x=>x<99);let i=Math.max(0,...n)+1;while(S.P.has(aw+i))i++;return aw+i}
const pindah=x=>{const n=$('i-nama')?.value||st.F?.nama||'';bukaForm('akun',{...x,nama:n,nilai:n?{'i-nama':n}:{}});const L=[...$('form').querySelectorAll('.langkah')];if($('i-nama'))$('i-nama').focus();else L.at(-1)?.querySelector('button')?.focus()};
aksi['coa-lihat']=b=>{const F=st.F,k=b.id;F.info='';F.lihat=F.lihat===k?'':k;form.akun.ada(F);const r=$('ada').querySelector('.rin'),g=r?.closest('.gulung');if(g&&r.offsetTop+r.offsetHeight>g.scrollTop+g.clientHeight)g.scrollTop=Math.min(r.previousElementSibling.offsetTop,r.offsetTop+r.offsetHeight-g.clientHeight)};
// menyalin type, pos, saldo, akun arus kas, dan analisis dari akun yang sudah ada
aksi['coa-contoh']=b=>{const a=S.P.get(b.dataset.k);if(!$('i-kode'))pindah({induk:a.induk});for(const[i,v]of[['type2',a.type2],['pos',a.pos],['saldo',a.saldo],['cfd',a.cfd],['cfk',a.cfk],['analisis',a.analisis]])$('i-'+i).value=v||'';$('i-kasbank').checked=!!a.kasbank;st.F.lihat='';st.F.info=`Isian disalin dari ${a.kode} ${a.nama}. Kode dan nama tidak ikut disalin.`;form.akun.hidup();$('i-nama').focus()};
aksi['coa-pilih']=b=>pindah({induk:b.dataset.k});aksi['coa-kbaru']=b=>pindah({induk:b.dataset.k,baru:true});
aksi['coa-tambah']=b=>{if(bisa())bukaForm('akun',{induk:b.dataset.induk||''})};aksi['coa-ubah']=b=>{if(bisa())bukaForm('akun',{kode:b.dataset.k})};
const opsi=(l,v,kosong)=>(kosong!=null?`<option value="">${kosong}</option>`:'')+(v&&!l.some(x=>(Array.isArray(x)?x[0]:x)===v)?`<option selected>${esc(v)}</option>`:'')+l.map(x=>{const[k,t]=Array.isArray(x)?x:[x,x];return `<option value="${esc(k)}" ${k===v?'selected':''}>${esc(t)}</option>`}).join('');
const f=(l,x)=>`<label class="f">${l}${x}</label>`, sel=(id,l,v,k)=>`<select id="${id}">${opsi(l,v,k)}</select>`;
const cfList=()=>S.cf.filter(c=>c.kode.includes('.')).map(c=>lengkap(c.kode,c.nama));
const kaki=(edit)=>`<p class="salah" id="salah" role="alert"></p><div class="kaki">${edit?'':'<button type="submit" value="lagi">Simpan &amp; tambah lagi</button>'}<button type="submit" class="u" id="simpan">Simpan</button></div>`;
const kepala=t=>`<div class="kepala"><h2 id="dj">${t}</h2><button type="button" class="bulat" data-a="tutup" aria-label="Tutup">×</button></div>`;
const salah=t=>{$('salah').textContent=t};
// nilai yang paling sering dipakai akun lain di kelompok yang sama
const umum=(p,k)=>{const n=new Map();for(const a of p.anak)if(a.account==='Sub')n.set(a[k],(n.get(a[k])||0)+1);let v='',m=0;for(const[x,c]of n)if(c>m){m=c;v=x}return v};
form.akun={
  // Langkah bertahap: Akun induk > Golongan > Kelompok, lalu isi akun. F.induk = posisi terakhir yang dipilih, F.baru = membuat kelompok baru di situ.
  langkah(F){const jalur=[];for(let k=F.induk;k&&S.P.has(k);k=S.P.get(k).induk)jalur.unshift(k);const L=[];let o=S.akun.filter(a=>a.kode.length===1),i=0;
    while(o.length||(i&&jalur[i-1]?.endsWith('-'))){const ind=i?jalur[i-1]:'',tiga=(jalur[0]||'')&&S.akun.some(a=>a.kode[0]===jalur[0]&&a.kode.endsWith('-')),nama=i===0?'Akun induk':tiga&&i===1?'Golongan':'Kelompok';L.push({nama,ind,o,pilih:jalur[i]||'',baru:!!F.baru&&i===jalur.length});if(!jalur[i])break;o=S.P.get(jalur[i]).anak.filter(a=>a.account==='Head');i++}
    const siap=!!F.baru||(jalur.length>0&&!!L.length&&L.at(-1).pilih===F.induk);return{L,siap,kurang:L.at(-1)?.nama||''}},
  isi(F){const T=F.kode?{siap:true}:this.langkah(F),a=F.kode?S.P.get(F.kode):{},p=!F.kode&&T.siap?S.P.get(F.induk):null,d=p?{type2:p.type2,pos:p.pos,saldo:p.saldo,account:F.baru?'Head':'Sub',analisis:p.anak.find(x=>x.analisis)?.analisis||'',cfd:umum(p,'cfd'),cfk:umum(p,'cfk'),kasbank:umum(p,'kasbank')}:{account:'Sub',pos:'LPK',saldo:'D'},v={...d,...a};
    const jdl=F.kode?'Ubah akun':F.baru?`${T.kurang} baru`:'Akun baru';
    const pilih=F.kode?'':T.L.map((l,i)=>`<div class="f langkah" role="group" aria-label="${l.nama}"><span>${i+1}. ${l.nama}</span><div class="chips">${l.o.map(x=>`<button type="button" data-a="coa-pilih" data-k="${esc(x.kode)}" aria-pressed="${l.pilih===x.kode}">${esc(x.nama)}</button>`).join('')}${i?`<button type="button" class="tbh" data-a="coa-kbaru" data-k="${esc(l.ind)}" aria-pressed="${l.baru}">${plus(l.nama+' baru')}</button>`:''}</div></div>`).join('');
    if(!T.siap)return kepala(jdl)+`<div class="bagi"><div>${pilih}</div><div class="ada" id="ada"></div><p class="mut">Pilih sampai kelompok terakhir, lalu isian akun muncul di sini.</p></div><p class="salah" id="salah"></p>`;
    return kepala(jdl)+(F.kode?'<div>':`<div class="bagi"><div>${pilih}</div><div class="ada" id="ada"></div><div>`)+
    `<div class="grid">${f('Kode',`<input id="i-kode" value="${esc(F.kode||kodeBaru(F.induk))}" ${F.kode?'readonly':''} autocomplete="off">`)}${f('Nama akun',`<input id="i-nama" value="${esc(a.nama||'')}" autocomplete="off">`)}</div>
    <p class="lengkap">Nama akun lengkap<b id="lk"></b></p>
    <div class="grid">${F.kode?f('Account',sel('i-account',[['Head','Head Account'],['Sub','Sub Account']],v.account)):`<input type="hidden" id="i-account" value="${v.account}">`}${f('Type2',sel('i-type2',A.type2,v.type2,'Pilih type'))}${f('Pos',sel('i-pos',Object.entries(POS),v.pos))}${f('Saldo normal',sel('i-saldo',Object.entries(SAL),v.saldo))}</div>
    <p class="lengkap" id="cfinfo"></p><div id="khusus"><div class="dualist">${f('Akun CF (Debit)',sel('i-cfd',cfList(),v.cfd,'Tidak ada'))}${f('Akun CF (Kredit)',sel('i-cfk',cfList(),v.cfk,'Tidak ada'))}${f('Analisis (khusus Sub Account)',sel('i-analisis',A.analisis,v.analisis,'Tidak ada'))}${f('Saldo awal (Rp)',`<input id="i-awal" inputmode="numeric" data-uang value="${v.awal?N(v.awal):''}">`)}</div><label class="f c"><input type="checkbox" id="i-kasbank" ${v.kasbank?'checked':''}>Termasuk Kas &amp; Bank</label></div>`+(F.kode?'</div>':'</div></div>')+kaki(F.kode)},
  // daftar akun yang sudah ada di pilihan sekarang, lengkap dengan posisi akun yang sedang dibuat
  ada(F){const w=$('ada');if(!w)return;const kode=$('i-kode')?.value.replace(/\s+/g,'')||'',nama=$('i-nama')?.value.trim()||'',n=nk(nama),ak=F.induk&&S.P.get(F.induk);
    const dalam=a=>{for(let k=a.kode;k;k=S.P.get(k).induk)if(k===F.induk)return true;return false};
    const l=S.akun.filter(a=>!ak||dalam(a)).map(a=>({...a})),dasar=ak?ak.d:0,jm=l.filter(a=>a.kode!==F.induk).length;
    if($('i-kode')&&kode&&!S.P.has(kode)&&/^[1-9]\.\d/.test(kode)){l.push({kode,nama:nama||'Akun baru',d:dasar+1,baru:true,account:$('i-account').value});l.sort(urut)}
    const mirip=n.length>2?S.akun.filter(a=>{const x=nk(a.nama);return x.includes(n)||(x.length>3&&n.includes(x))}).slice(0,5):[];
    const br=(a,d)=>{const isi=`<span class="kd">${esc(a.kode)}</span><span>${esc(a.nama)}</span>${a.baru?pill('Baru','biru'):a.kode===kode?pill('Kode dipakai','merah'):a.nonaktif?pill('Nonaktif','abu'):''}`,g=`style="--d:${d}"`;if(a.baru)return `<div class="br baru" ${g}>${isi}</div>`;const id=(d<0?'mr-':'br-')+a.kode,o=F.lihat===id;return `<button type="button" class="br ${a.account==='Head'?'h':''}" ${g} id="${esc(id)}" data-a="coa-lihat" data-k="${esc(a.kode)}" aria-expanded="${o}">${isi}${ik('panah')}</button>${o?rincian(a):''}`};
    const baris=(t,v)=>`<div><dt>${t}</dt><dd>${v?esc(v):'<span class="mut">Kosong</span>'}</dd></div>`;
    const rincian=a=>{const h=a.account==='Head';return `<div class="rin"><dl>${baris('Account',a.account+' Account')}${baris('Type2',a.type2)}${baris('Pos',POS[a.pos])}${baris('Saldo normal',SAL[a.saldo])}${h?baris('Jumlah akun',N(a.anak.length)+' akun di bawahnya'):baris('Akun CF (Debit)',a.cfd)+baris('Akun CF (Kredit)',a.cfk)+baris('Analisis',a.analisis)+baris('Kas & Bank',a.kasbank?'Ya':'Tidak')+(a.awal?baris('Saldo awal','Rp'+N(a.awal)):'')}</dl>${h?(F.induk===a.kode?'':btn('coa-pilih','Pilih '+esc(a.nama),'',`data-k="${esc(a.kode)}"`)):$('i-account')?.value==='Head'?'':btn('coa-contoh','Pakai isian yang sama','u',`data-k="${esc(a.kode)}"`)}</div>`};
    const sc=w.querySelector('.gulung')?.scrollTop,fid=document.activeElement?.id;
    w.innerHTML=`<p class="aj"><b>Akun yang sudah ada</b><span>${ak?esc(ak.nama)+', ':''}${N(jm)} akun</span></p>${F.info?`<p class="ok" role="status" style="font-size:14px;font-weight:600;margin-bottom:10px">${esc(F.info)}</p>`:''}${mirip.length?`<div class="mirip"><p>Nama mirip sudah ada</p>${mirip.map(a=>br(a,-1)).join('')}</div>`:''}<div class="gulung" tabindex="0" role="region" aria-label="Akun yang sudah ada">${l.map(a=>br(a,Math.max(0,a.d-dasar))).join('')}</div>`;
    const fk=fid&&$(fid);if(fk&&w.contains(fk))fk.focus({preventScroll:true});const g=w.querySelector('.gulung'),b=g.querySelector('.baru');if(sc!=null)g.scrollTop=sc;else if(b)g.scrollTop=b.offsetTop-g.offsetTop-g.clientHeight/2},
  hidup(){if(st.F&&!st.F.kode)this.ada(st.F);if(!$('i-kode'))return;const k=$('i-kode').value.trim(),n=$('i-nama').value.trim();$('lk').textContent=k||n?lengkap(k||'…',n||'…'):'–';const hd=$('i-account').value==='Head',kb=$('i-kasbank').checked,ks=!$('i-cfd').value&&!$('i-cfk').value,t=hd?'Head Account hanya judul kelompok, jadi tidak punya akun arus kas. Akun arus kas dipilih di Sub Account di bawahnya, misalnya Piutang Dagang.':kb&&ks?'Kas dan bank tidak perlu akun arus kas. Jenis arus kas ditentukan oleh akun lawan transaksinya.':ks?'Akun arus kas belum dipilih. Pilih kalau akun ini akan menjadi lawan transaksi kas atau bank.':'';$('cfinfo').textContent=t;$('cfinfo').hidden=!t;$('khusus').hidden=hd},
  input(){this.hidup()},
  async simpan(F,lagi){if(!$('i-kode'))return;const v=i=>$(i).value.trim(),kode=v('i-kode').replace(/\s+/g,''),nama=v('i-nama').replace(/\s+/g,' '),acc=v('i-account');salah('');
    if(!/^[1-9]$|^[1-9]\.\d+-(\d+(-\d+)*)?$/.test(kode))return salah('Format kode belum benar. Contoh: 1.1-1-4.');
    if(!F.kode&&S.P.has(kode))return salah(`Kode ${kode} sudah dipakai ${S.P.get(kode).nama}.`);if(!nama)return salah('Isi nama akun.');if(/\|/.test(nama))return salah('Nama akun tidak boleh memakai tanda |.');
    const ci=calonInduk(kode);if(!F.kode&&kode.length>1&&!ci.some(k=>S.P.has(k)))return salah(`Akun induk ${ci[0]} belum ada. Buat induknya dulu.`);
    if(!F.kode&&kode.split('-').length>2&&!S.P.has(ci[0]))return salah(`Akun induk ${ci[0]} belum ada. Buat induknya dulu.`);
    const ind=S.P.get(ci.find(k=>S.P.has(k)));if(!F.kode&&ind&&ind.kode!==F.induk&&ind.account==='Head')return salah(`Kode ${kode} masuk kelompok ${ind.nama}, bukan ${S.P.get(F.induk).nama}. Ganti kode atau pilihan kelompoknya.`);if(ind&&ind.account!=='Head')return salah(`${ind.nama} adalah Sub Account, jadi tidak bisa punya akun di bawahnya.`);
    if(acc==='Sub'&&F.kode&&S.P.get(F.kode).anak.length)return salah('Akun ini punya akun di bawahnya, jadi harus tetap Head Account.');
    if(!v('i-type2'))return salah('Pilih Type2.');
    const sama=S.akun.find(a=>a.kode!==kode&&a.account===acc&&nk(a.nama)===nk(nama));if(sama&&!F.tetap){F.tetap=true;return salah(`Nama ini sudah dipakai di ${sama.kode}. Klik Simpan lagi kalau memang benar.`)}
    const lama=F.kode?salin(S.P.get(F.kode)):null,sub=acc==='Sub',isi={kode,nama,account:acc,type2:v('i-type2'),pos:v('i-pos'),saldo:v('i-saldo'),kasbank:sub&&$('i-kasbank').checked,awal:sub?num(v('i-awal')):0,cfd:sub?v('i-cfd'):lama?.cfd||'',cfk:sub?v('i-cfk'):lama?.cfk||'',analisis:sub?v('i-analisis'):lama?.analisis||'',hapus:false,buat:!lama};
    if(!await tulis(kode,isi,lama?'Perubahan tersimpan.':`${nama} tersimpan.`,()=>tulis(kode,lama||{hapus:true},lama?'Dikembalikan seperti semula.':'Akun baru dibatalkan.')))return;
    const induk=F.baru?kode:F.induk;ui.tutup=ui.tutup.filter(k=>!kode.startsWith(k));tutup();render();if(lagi){S=data();bukaForm('akun',{induk});$('i-nama')?.focus()}}};
// ---- akun arus kas ----
const idCf=c=>c.id||kunci(c.kode)+'~'+c.nama, tulisCf=(id,isi,ok,undo)=>simpan(DOK,{cf:{[id]:isi}},ok,undo);
aksi['cf-tambah']=()=>{if(bisa())bukaForm('cf')};aksi['cf-ubah']=b=>{if(bisa())bukaForm('cf',{id:b.dataset.k})};
aksi['cf-hapus']=b=>{if(!bisa())return;const id=b.dataset.k,c=S.cf.find(c=>idCf(c)===id);tulisCf(id,{hapus:true},`${c.nama} dihapus.`,()=>tulisCf(id,{id,kode:c.kode,nama:c.nama,kelompok:c.kelompok||'',hapus:false},'Dikembalikan.'))};
form.cf={isi(F){const c=S.cf.find(c=>idCf(c)===F.id)||{};return kepala(F.id?'Ubah akun arus kas':'Akun arus kas baru')+`<div class="grid">${f('Nomor akun',`<input id="i-kode" value="${esc(c.kode||'')}" placeholder="A1.008" autocomplete="off">`)}${f('Nama akun',`<input id="i-nama" value="${esc(c.nama||'')}" autocomplete="off">`)}${f('Kelompok analisis',sel('i-kel',A.analisis,c.kelompok,'Tidak ada'))}</div><p class="mut">Awalan A untuk operasional, B untuk investasi, C untuk pendanaan. Kalau nama atau nomornya diubah, akun yang memakainya ikut diperbarui.</p>`+kaki(F.id)},
  async simpan(F,lagi){const kode=$('i-kode').value.trim().toUpperCase(),nama=$('i-nama').value.trim().replace(/\s+/g,' ');salah('');if(!/^[ABC](\d(\.\d{3})?)?$/.test(kode))return salah('Format nomor belum benar. Contoh: A1.008.');if(!nama)return salah('Isi nama akun.');if(/\|/.test(nama))return salah('Nama akun tidak boleh memakai tanda |.');
    const l=S.cf.find(c=>idCf(c)===F.id),d=S.cf.find(c=>c.kode===kode&&c!==l);if(d&&kode!==l?.kode)return salah(`Nomor ${kode} sudah dipakai ${d.nama}.`);
    const id=F.id||'c'+Date.now().toString(36),isi={cf:{[id]:{id,kode,nama,kelompok:$('i-kel').value,hapus:false}}};
    if(l){const a=lengkap(l.kode,l.nama),b=lengkap(kode,nama);if(a!==b){isi.akun={};for(const x of S.akun)if(x.cfd===a||x.cfk===a)isi.akun[kunci(x.kode)]={kode:x.kode,cfd:x.cfd===a?b:x.cfd,cfk:x.cfk===a?b:x.cfk}}}
    if(await simpan(DOK,isi,'Tersimpan.')){tutup();render();if(lagi)bukaForm('cf')}}};
// ---- import dari sheet COA file 01 ----
const KOLOM={kode:'Kode',nama:'Nama Akun',account:'Account',type2:'Type2',pos:'Pos',saldo:'Saldo',kasbank:'Kas & Bank',awal:'Saldo Awal',cfd:'Akun CF (Debit)',cfk:'Akun CF (Kredit)',analisis:['Analisis (Khusus Sub Account)','Analisis']};
const NAMAK={nama:'Nama',account:'Account',type2:'Type2',pos:'Pos',saldo:'Saldo',kasbank:'Kas & Bank',awal:'Saldo awal',cfd:'Akun CF (Debit)',cfk:'Akun CF (Kredit)',analisis:'Analisis'};
const JUDUL=['Row Number','Head','Kode','Nama Akun','Nama Akun Lengkap','Account','Type','Type2','Pos','Saldo','Kas & Bank','Saldo Awal','','Akun CF (Debit)','Akun CF (Kredit)','Analisis (Khusus Sub Account)'];
const pasCf=s=>String(s||'').split('|').map(x=>x.trim()).filter(Boolean).join(' | ');
ERP.impor.coa={judul:'COA',sheet:['COA'],wajib:['Kode','Nama Akun'],file:'template-coa.xlsx',
  template:()=>[['COA',[['','','Chart of Account'],[],JUDUL]],['Contoh',[['','','Contoh pengisian'],[],JUDUL,...['1.1-1','1.1-1-1',ERP.kodeA('piutang'),'5.3-1-5'].map(k=>S.P.get(k)).filter(Boolean).map((a,i)=>[i+4,head(a.kode),a.kode,a.nama,lengkap(a.kode,a.nama),a.account+' Account','',a.type2,a.pos,a.saldo,a.kasbank?'Kas & Bank':'',a.awal||'','',a.cfd,a.cfk,a.analisis])]]],
  periksa(R){const T=ERP.bacaTabel(R,KOLOM,this.wajib);if(!T)return null;S=data();
    // tabel Cash Flow Account di sebelah kanan sheet yang sama
    const cfAda=new Set(S.cf.map(c=>lengkap(c.kode,c.nama))),ekstra=[],h=R.findIndex(r=>r.some(x=>String(x).trim()==='Nomor Akun'));
    if(h>=0){const i=R[h].findIndex(x=>String(x).trim()==='Nomor Akun'),g=R[h].findIndex(x=>String(x).trim()==='Kelompok Analisis');for(const r of R.slice(h+1)){const kode=String(r[i]??'').trim().toUpperCase(),nama=String(r[i+1]??'').replace(/\s+/g,' ').trim(),l=lengkap(kode,nama);if(!nama||nama.includes('|')||!/^[ABC](\d(\.\d{3})?)?$/.test(kode)||cfAda.has(l))continue;cfAda.add(l);ekstra.push({kode,nama,kelompok:g<0?'':String(r[g]??'').trim()})}}
    const isi=T.baris.filter(b=>b.kode!==''),kosong=isi.filter(b=>!b.nama).length,L=isi.filter(b=>b.nama).map(b=>{const sub=/^sub/i.test(b.account),k=String(b.kode).replace(/\s+/g,'');
      const x={no:b.no,kode:k,nama:String(b.nama),account:sub?'Sub':'Head',type2:String(b.type2),pos:String(b.pos).toUpperCase(),saldo:String(b.saldo).toUpperCase().slice(0,1),kasbank:/kas/i.test(b.kasbank)||/^(ya|true)$/i.test(b.kasbank),awal:typeof b.awal==='number'?b.awal:num(b.awal),cfd:pasCf(b.cfd),cfk:pasCf(b.cfk),analisis:String(b.analisis),ket:[],mentah:b};if(!sub){x.kasbank=false;x.awal=0}return x});
    const jml={},F=new Map();for(const x of L){jml[x.kode]=(jml[x.kode]||0)+1;if(!F.has(x.kode))F.set(x.kode,x)}
    const ada=k=>F.get(k)||S.P.get(k), t2=kecilkan(A.type2),an=kecilkan(A.analisis);
    for(const x of L){const e=[],w=[],o=S.P.get(x.kode),ci=calonInduk(x.kode),ind=ada(ci.find(k=>ada(k)));
      if(!/^[1-9]$|^[1-9]\.\d+-(\d+(-\d+)*)?$/.test(x.kode))e.push('Format kode belum benar, contoh 1.1-1-4');else{if(jml[x.kode]>1)e.push('Kode muncul lebih dari sekali di file');
        if(x.kode.length>1&&(!ind||(x.kode.split('-').length>2&&!ada(ci[0]))))e.push(`Akun induk ${ci[0]} tidak ada`);else if(ind&&(o&&S.P.get(ind.kode)?S.P.get(ind.kode):ind).account==='Sub')e.push(`Akun induk ${ind.kode} adalah Sub Account`)}
      if(!/^(head|sub)/i.test(x.mentah.account))e.push('Account harus Head Account atau Sub Account');if(!POS[x.pos])e.push('Pos harus LPK atau LR');if(!SAL[x.saldo])e.push('Saldo harus D atau C');if(x.nama.includes('|'))e.push('Nama tidak boleh memakai tanda |');
      if(o?.anak.length&&x.account==='Sub')e.push('Akun ini punya akun di bawahnya, jadi harus Head Account');
      x.type2=t2(x.type2);x.analisis=an(x.analisis);for(const k of['cfd','cfk'])if(x[k]&&!cfAda.has(x[k])){w.push(`${NAMAK[k]} “${x[k]}” tidak dikenal, dikosongkan`);x[k]=''}if(!x.type2)w.push('Type2 kosong');
      if(e.length){x.status='salah';x.ket=e;continue}
      if(!o){x.status='baru';x.ket=[...(ind?[`Di bawah ${ind.kode} ${ind.nama}`]:[]),...w];continue}
      const beda=KOL.filter(k=>T.ix[k]>=0&&String(o[k]??(k==='awal'?0:k==='kasbank'?false:''))!==String(x[k]));x.beda=beda;x.status=beda.length?'ubah':'sama';const t=v=>v===true?'Ya':v===false?'Tidak':v===''||v==null?'kosong':typeof v==='number'?N(v):v;x.ket=beda.map(k=>`${NAMAK[k]}: ${t(o[k])} → ${t(x[k])}`)}
    // anak dari akun yang bermasalah ikut ditahan supaya tidak menggantung
    for(let u=true;u;){u=false;for(const x of L)if(x.status==='baru'){const s=F.get(calonInduk(x.kode).find(k=>ada(k)));if(s?.status==='salah'&&!S.P.has(s.kode)){x.status='salah';x.ket=[`Akun induk ${s.kode} bermasalah`];u=true}}}
    return{baris:L,kosong,ekstra,ekstraLabel:`Tambahkan juga ${N(ekstra.length)} akun arus kas dari tabel Cash Flow Account`}},
  async simpan(L,cf){const akun={},balik={},c={},cb={};
    for(const x of L){const o=S.P.get(x.kode),k=kunci(x.kode);akun[k]=o?{kode:x.kode,...Object.fromEntries(x.beda.map(f=>[f,x[f]])),hapus:false}:{kode:x.kode,...Object.fromEntries(KOL.map(f=>[f,x[f]])),nonaktif:false,hapus:false};balik[k]=o?salin(o):{hapus:true}}
    for(const x of cf){const id=kunci(x.kode)+'~'+x.nama;c[id]={id,...x,hapus:false};cb[id]={hapus:true}}
    const paket=(a,b)=>({...(Object.keys(a).length?{akun:a}:{}),...(Object.keys(b).length?{cf:b}:{})}),isi=paket(akun,c);
    if(JSON.stringify(st.doc[DOK]?.isi||{}).length+JSON.stringify(isi).length>240000){salah('Data terlalu banyak untuk sekali import. Bagi filenya menjadi beberapa bagian.');return false}
    ui.acc='';ui.cari='';ui.cek=false;return simpan(DOK,isi,`${N(L.length+cf.length)} data diimport.`,()=>simpan(DOK,paket(balik,cb),'Import dibatalkan.'))}};
// samakan huruf besar-kecil dengan pilihan yang sudah ada
function kecilkan(l){const m=new Map(l.map(x=>[x.toLowerCase(),x]));return s=>m.get(String(s).toLowerCase())??String(s)}
}
