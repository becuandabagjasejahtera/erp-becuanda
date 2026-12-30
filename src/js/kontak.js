// Master Data > Database Customer dan Database Vendor. Kolomnya sama dengan sheet di file 01.
// Kode mengikuti nomor baris di sheet (CUSTOMER0000001 = baris data pertama), jadi baris yang dihapus dibiarkan kosong.
// D: id halaman, awalan aksi, sebutan, judul kolom sheet, dan lengkap = ada channel dan tanggal update (hanya customer).
for(const D of[
  {id:'customer',a:'cs',Nama:'Customer',nama:'customer',lengkap:true,wajib:['Nama Customer','Channel Penjualan'],cari:'Cari nama, kode, telepon, alamat, atau kota'},
  {id:'vendor',a:'vn',Nama:'Vendor',nama:'vendor',lengkap:false,wajib:['Nama Vendor','Kode Vendor'],cari:'Cari nama, kode, telepon, alamat, atau kota'}]){
const{$,esc,N,nk,ik,plus,btn,halaman,aksi,form,st,render,bisa,simpan,bukaForm,tutup,csv}=ERP;
const DOK='master/'+D.id, X=D.lengkap?x=>x:()=>'', PER=100, KOL=['no','kode','nama','produk','channel','tanggal','telp','alamat','prov','kota','pos'], TELP=/^[0-9+() .\/-]{5,40}$/;
let A=null, S, ui={cari:'',ch:null,urut:'',turun:false,hlm:0};
const kd=n=>D.id.toUpperCase()+String(n).padStart(7,'0'), rapi=s=>String(s??'').replace(/\s+/g,' ').trim(), v=i=>rapi($(i).value), salah=t=>{$('salah').textContent=t};
const tgl=s=>s?s.split('-').reverse().join('/'):'', kini=()=>{const d=new Date();return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
function data(){const m=new Map(A[D.id].map(x=>['c'+x.no,x]));for(const[k,x]of Object.entries(st.doc[DOK]?.isi?.[D.id]||{}))x.hapus?m.delete(k):m.set(k,{...(m.get(k)||{}),...x});
  const l=[...m.values()].filter(x=>x.nama).sort((a,b)=>a.no-b.no),ch=new Map();for(const x of l)ch.set(x.channel||'',(ch.get(x.channel||'')||0)+1);return{l,ch,nama:new Map(l.map(x=>[nk(x.nama),x])),akhir:l.at(-1)?.no||0}}
const ambil=no=>S.l.find(x=>x.no===+no), salin=x=>Object.fromEntries(KOL.map(k=>[k,x[k]??'']));
function hasil(){const s=nk(ui.cari),l=S.l.filter(x=>(ui.ch===null||(x.channel||'')===ui.ch)&&(!s||ERP.adaKata([x.kode,x.nama,x.telp,x.alamat,x.kota,x.prov,x.pos].join(' '),ui.cari)));
  if(ui.urut)l.sort((a,b)=>String(a[ui.urut]||'').localeCompare(String(b[ui.urut]||''))*(ui.turun?-1:1));return l}
const th=(k,t)=>`<th ${ui.urut===k?`aria-sort="${ui.turun?'descending':'ascending'}"`:''}><button type="button" class="ur" id="u${D.a}-${k}" data-a="${D.a}-urut" data-k="${k}">${t}<i aria-hidden="true">${ui.urut===k?(ui.turun?'↓':'↑'):''}</i></button></th>`;
halaman[D.id]={daftar:()=>A?data().l:[],judul:'Database '+D.Nama,dok:DOK,siap:()=>!!A,
  async muat(){const r=await fetch(`data/${D.id}.json`);if(!r.ok)throw 0;A=await r.json()},
  tampil(){S=data();const jm=S.l.length,alat=`<div class="aksi">${btn(D.a+'-tambah',plus(D.Nama),'u')}${jm?`<input id="q-${D.a}" type="search" placeholder="${D.cari}" aria-label="Cari ${D.nama}" value="${esc(ui.cari)}">`:''}${btn('impor',ik('impor')+'Import','',`data-k="${D.id}"`)}${st.dl&&jm?btn(D.a+'-csv',ik('unduh')+'Unduh CSV'):''}</div>`;
    if(!jm)return alat+`<section class="awal"><h2>Belum ada ${D.nama}</h2><p class="mut">Tambah satu per satu lewat tombol ${D.Nama}, atau Import dari file 01 sheet Database ${D.Nama}.</p></section>`;
    if(ui.ch!==null&&!S.ch.has(ui.ch))ui.ch=null;const l=hasil(),mx=Math.max(0,Math.ceil(l.length/PER)-1);ui.hlm=Math.min(ui.hlm,mx);const aw=ui.hlm*PER,t=l.slice(aw,aw+PER);
    const cp=(k,n,j)=>`<button type="button" data-a="${D.a}-ch" ${k===null?'':`data-k="${esc(k)}"`} aria-pressed="${ui.ch===k}">${esc(n)}<small>${N(j)}</small></button>`, CH=A.channel||[], urutCh=[...CH,...[...S.ch.keys()].filter(k=>!CH.includes(k))].filter(k=>S.ch.has(k));
    return alat+X(`<div class="chips grup" role="group" aria-label="Channel penjualan">${cp(null,'Semua',jm)}${urutCh.map(k=>cp(k,k||'Tanpa channel',S.ch.get(k))).join('')}</div>`)+`
    <section><div class="kpala"><h2>Daftar ${D.nama}<span class="jm">${N(l.length)}</span></h2></div><div class="scroll"><table class="stack cust"><thead><tr>${th('kode','Kode')}${th('nama','Nama '+D.nama)}${X(th('channel','Channel penjualan'))}<th>No telepon</th><th>Alamat</th>${th('prov','Provinsi')}${th('kota','Kota/kabupaten')}<th>Kode pos</th>${X(th('tanggal','Tanggal update'))}<th></th></tr></thead><tbody>
    ${t.map(x=>`<tr><td data-l="Kode" class="tg">${esc(x.kode)}</td><td data-l="Nama"><b>${esc(x.nama)}</b></td>${X(`<td data-l="Channel">${esc(x.channel)}</td>`)}<td data-l="Telepon" class="nt">${esc(x.telp)}</td><td data-l="Alamat" class="al">${esc(x.alamat)}</td><td data-l="Provinsi">${esc(x.prov)}</td><td data-l="Kota">${esc(x.kota)}</td><td data-l="Kode pos">${esc(x.pos)}</td>${X(`<td data-l="Update" class="tg">${tgl(x.tanggal)}</td>`)}<td class="kn"><button type="button" class="titik" data-a="titik" aria-label="Aksi ${esc(x.nama)}">⋯</button><template>${btn(D.a+'-ubah','Ubah','',`data-k="${x.no}"`)}${btn(D.a+'-hapus','Hapus','bhy',`data-k="${x.no}"`)}</template></td></tr>`).join('')||'<tr class="kosongr"><td colspan="10"><p class="kosong">Tidak ada ${D.nama} yang cocok.</p></td></tr>'}</tbody></table></div>
    ${mx?`<div class="hlm"><span>${N(aw+1)}–${N(aw+t.length)} dari ${N(l.length)}</span><div>${btn(D.a+'-hlm','Sebelumnya','',`data-k="-1" id="hc-a" ${ui.hlm?'':'disabled'}`)}${btn(D.a+'-hlm','Berikutnya','',`data-k="1" id="hc-b" ${ui.hlm<mx?'':'disabled'}`)}</div></div>`:''}</section>`},
  input(t){if(t.id==='q-'+D.a){ui.cari=t.value;ui.hlm=0;render()}}};
aksi[D.a+'-ch']=b=>{ui.ch=b.dataset.k??null;ui.hlm=0;render()};aksi[D.a+'-hlm']=b=>{ui.hlm+=+b.dataset.k;render();scrollTo(0,0)};
aksi[D.a+'-urut']=b=>{const k=b.dataset.k;if(ui.urut!==k){ui.urut=k;ui.turun=false}else if(!ui.turun)ui.turun=true;else{ui.urut='';ui.turun=false}ui.hlm=0;render()};
aksi[D.a+'-csv']=()=>csv(D.id+'-becuanda.csv',[JUDUL,...S.l.map(x=>D.lengkap?[x.nama,x.channel,tgl(x.tanggal),x.telp,x.alamat,x.kode,x.prov,x.kota,x.pos]:[x.nama,x.kode,x.alamat,x.prov,x.kota,x.pos,x.telp])]);
const JUDUL=!D.lengkap?['Nama Vendor','Kode Vendor','Alamat Lengkap Vendor','Provinsi','Kota/Kabupaten','Kode Pos','No Telpon Vendor']:['Nama Customer','Channel Penjualan','Tanggal Update Customer','No Telpon Customer','Alamat Lengkap Customer','Kode Customer','Provinsi','Kota/Kabupaten','Kode Pos'];
const tulis=(l,ok,undo)=>simpan(DOK,{[D.id]:Object.fromEntries(l.map(x=>['c'+x.no,x]))},ok,undo);
const baru=(x,no)=>({...x,no,kode:kd(no),hapus:false,buat:true});
// pembatalan mencari menurut nama, karena nomor bisa bergeser kalau orang lain menambah bersamaan
const buang=(nama,ok)=>{const l=nama.map(n=>data().nama.get(nk(n))).filter(Boolean);return tulis(l.map(x=>({no:x.no,hapus:true,cek:x.nama})),ok)};
const kembali=(x,ok)=>{const y=data().l.find(q=>q.no===x.no);return tulis([{...x,hapus:false,cek:y?.nama}],ok)};
aksi[D.a+'-tambah']=()=>{if(bisa())bukaForm(D.id)};aksi[D.a+'-ubah']=b=>{if(bisa())bukaForm(D.id,{no:+b.dataset.k})};
aksi[D.a+'-hapus']=b=>{if(!bisa())return;const x=salin(ambil(b.dataset.k));tulis([{no:x.no,hapus:true,cek:x.nama}],`${x.nama} dihapus.`,()=>tulis([baru(x,x.no)],D.Nama+' dikembalikan.'))};
const f=(l,x,k='')=>`<label class="f ${k}">${l}${x}</label>`;
form[D.id]={
  isi(F){const x=F.no?ambil(F.no):{};F.wil??={prov:x.prov||'',kota:x.kota||'',pos:x.pos||''};const telp=f('No telepon',`<input id="i-telp" type="tel" value="${esc(x.telp||'')}" placeholder="0812 3456 7890" autocomplete="off">`),CH=A.channel||[],ch=x.channel&&!CH.includes(x.channel)?[x.channel,...CH]:CH;
    return `<div class="kepala"><h2 id="dj">${F.no?'Ubah '+D.nama:D.Nama+' baru'}</h2><button type="button" class="bulat" data-a="tutup" aria-label="Tutup">×</button></div>
    <p class="lengkap">Kode ${D.nama}<b>${esc(F.no?x.kode:kd(S.akhir+1))}</b></p>
    <div class="grid">${f('Nama '+D.nama,`<input id="i-nama" value="${esc(x.nama||'')}" autocomplete="off">`)}${D.lengkap?'':telp}${X(f('Channel penjualan',`<select id="i-ch"><option value="">Pilih channel</option>${ch.map(c=>`<option ${c===x.channel?'selected':''}>${esc(c)}</option>`).join('')}</select>`))}</div><p class="salah" id="mirip-cs" hidden></p>
    ${X(`<div class="grid">${telp}${f('Tanggal update',`<input id="i-tgl" type="date" value="${kini()}">`)}</div>`)}
    <div class="grid">${f('Alamat lengkap',`<textarea id="i-alamat" rows="2">${esc(x.alamat||'')}</textarea>`,'lebar')}</div><div class="grid" id="wil"></div>
    <p class="salah" id="salah" role="alert"></p><div class="kaki">${F.no?'':'<button type="submit" value="lagi">Simpan &amp; tambah lagi</button>'}<button type="submit" class="u" id="simpan">Simpan</button></div>`},
  sama(F){const n=v('i-nama'),x=n&&S.nama.get(nk(n));return x&&x.no!==F.no?x:null},
  hidup(){ERP.wilayah.gambar()},
  input(t,F){if(t.id==='i-nama'){const x=this.sama(F),w=$('mirip-cs');w.hidden=!x;w.textContent=x?`${x.nama} sudah ada dengan kode ${x.kode}.`:''}},
  async simpan(F,lagi){salah('');const isi={nama:v('i-nama'),...(D.lengkap?{channel:v('i-ch'),tanggal:$('i-tgl').value}:{}),telp:v('i-telp'),alamat:v('i-alamat'),...F.wil},ada=this.sama(F);
    if(!isi.nama)return salah(`Isi nama ${D.nama}.`);if(isi.nama.length>150)return salah(`Nama ${D.nama} terlalu panjang.`);if(ada)return salah(`Nama ini sudah dipakai ${ada.kode}. Tambahkan pembeda, misalnya ${isi.nama} (Bandung).`);
    if(D.lengkap){if(!isi.channel)return salah('Pilih channel penjualan.');if(!isi.tanggal)return salah('Isi tanggal update.')}if(isi.telp&&!TELP.test(isi.telp))return salah('No telepon minimal 5 angka, dan hanya boleh berisi angka, spasi, +, dan tanda hubung.');if(isi.alamat.length>500)return salah('Alamat terlalu panjang.');
    const x=F.no&&salin(ambil(F.no));if(!await tulis([x?{...isi,no:x.no,kode:x.kode,cek:x.nama}:baru(isi,S.akhir+1)],x?'Perubahan tersimpan.':`${isi.nama} tersimpan.`,()=>x?kembali(x,'Dikembalikan seperti semula.'):buang([isi.nama],D.Nama+' baru dibatalkan.')))return;
    tutup();render();if(lagi){bukaForm(D.id);$('i-nama').focus()}}};
// ---- import dari sheet Database Customer atau Database Vendor ----
const bacaTgl=x=>{if(x===''||x==null)return'';if(typeof x==='number')return x>20000&&x<80000?new Date(Math.round((x-25569)*864e5)).toISOString().slice(0,10):null;const s=String(x).trim();let m=/^(\d{4})-(\d\d?)-(\d\d?)/.exec(s);if(m)m=[0,m[3],m[2],m[1]];else m=/^(\d\d?)[\/.-](\d\d?)[\/.-](\d{4})$/.exec(s);if(!m)return null;const y=`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`,d=new Date(y+'T00:00:00Z');return isNaN(d)||d.toISOString().slice(0,10)!==y?null:y};
const LBL={...(D.lengkap?{channel:'Channel',tanggal:'Tanggal'}:{}),telp:'No telepon',alamat:'Alamat',prov:'Provinsi',kota:'Kota/kabupaten',pos:'Kode pos'};
ERP.impor[D.id]={judul:'Database '+D.Nama,sheet:['Database '+D.Nama,D.Nama],wajib:D.wajib,file:`template-${D.id}-becuanda.xlsx`,
  periksa(R){const T=ERP.bacaTabel(R,{nama:JUDUL[0],channel:'Channel Penjualan',tanggal:'Tanggal Update Customer',telp:[`No Telpon ${D.Nama}`,`No Telepon ${D.Nama}`,'No Telepon','No HP'],alamat:`Alamat Lengkap ${D.Nama}`,kota:['Kota/Kabupaten','Kabupaten','Kota / Kabupaten'],lama:'Kota',prov:'Provinsi',pos:['Kode Pos','Kodepos']},this.wajib);if(!T)return null;if(T.ix.kota<0)T.ix.kota=T.ix.lama;const CH=A.channel||[],ada=new Map(),out=[];
    for(const b of T.baris){const nama=rapi(b.nama),ket=[];if(!nama&&!rapi(b.telp)&&!rapi(b.alamat))continue;const c=rapi(b.channel),isi={nama,channel:CH.find(x=>nk(x)===nk(c))||c,tanggal:bacaTgl(b.tanggal),telp:typeof b.telp==='number'?String(b.telp).replace(/^8/,'08'):rapi(b.telp),alamat:rapi(b.alamat)},gb=rapi(b.kota)||rapi(b.lama),bg=gb.split(/,\s*/),kt=bg.length>2?bg[1]:gb,pv=rapi(b.prov),K=ERP.wilayah.kota(kt),P=ERP.wilayah.prov(pv);if(bg.length>2&&!nk(isi.alamat).includes(nk(bg[0])))isi.alamat=[isi.alamat,'Kec. '+bg[0]].filter(Boolean).join(', ');isi.pos=rapi(b.pos);isi.kota=K?.nama||'';isi.prov=K?.prov||P||'';
      if(!nama)ket.push('Nama kosong');else if(ada.has(nk(nama)))ket.push(`Nama sama dengan baris ${ada.get(nk(nama))}`);else ada.set(nk(nama),b.no);if(nama.length>150)ket.push('Nama terlalu panjang');if(c&&!CH.includes(isi.channel))ket.push(`Channel tidak ada di pilihan: ${c}`);if(kt&&!K)ket.push(`Kota/kabupaten tidak dikenal: ${kt}. Tulis lengkap, misalnya Kota Bandung atau Kabupaten Bandung`);if(pv&&!P)ket.push(`Provinsi tidak dikenal: ${pv}`);else if(K&&P&&K.prov!==P)ket.push(`${K.nama} ada di ${K.prov}, bukan ${P}`);if(isi.pos&&!/^\d{5}$/.test(isi.pos))ket.push(`Kode pos harus 5 angka: ${isi.pos}`);if(isi.tanggal===null)ket.push(`Tanggal tidak terbaca: ${b.tanggal}`);if(isi.telp&&!TELP.test(isi.telp))ket.push(`No telepon tidak wajar: ${isi.telp}`);if(isi.alamat.length>500)ket.push('Alamat terlalu panjang');
      const l=S.nama.get(nk(nama));let status='baru';if(ket.length)status='salah';else if(l){for(const k in LBL)if(T.ix[k]<0&&!(k==='prov'&&K)&&!(k==='alamat'&&isi.alamat))isi[k]=l[k]||'';else if((l[k]||'')!==isi[k]){const t=x=>(k==='tanggal'?tgl(x):x)||'–';ket.push(`${LBL[k]}: ${t(l[k])} → ${t(isi[k])}`)}status=ket.length?'ubah':'sama'}else if(D.lengkap&&!isi.channel)ket.push('Channel kosong');
      out.push({no:b.no,kode:l?.kode||'Otomatis',nama:nama||'–',status,ket,isi})}
    return{baris:out,kosong:0}},
  async simpan(l){const Q=data();let no=Q.akhir;const lama=[],tb=[],isi=l.map(b=>{const x=Q.nama.get(nk(b.isi.nama));if(x){lama.push(salin(x));return{...b.isi,no:x.no,kode:x.kode,cek:x.nama}}tb.push(b.isi.nama);return baru(b.isi,++no)});
    return tulis(isi,`${N(l.length)} ${D.nama} diimport.`,async()=>{if(lama.length&&!await tulis(lama.map(x=>({...x,hapus:false})),tb.length?'':'Import dibatalkan.'))return;if(tb.length)await buang(tb,'Import dibatalkan.')})},
  template(){return[['Database '+D.Nama,[[' '],[D.Nama],JUDUL,[`Contoh ${D.Nama} (hapus baris ini)`,...(D.lengkap?[A.channel[0],tgl(kini()),'081234567890','Jl. Contoh No. 1','']:['','Jl. Contoh No. 1']),'Jawa Barat','Kota Bandung','40111',...(D.lengkap?[]:['081234567890'])]]]]}};
}
