// Master Data > Database Customer. Kolomnya sama dengan sheet Database Customer di file 01.
// Kode mengikuti nomor baris di sheet (CUSTOMER0000001 = baris data pertama), jadi baris yang dihapus dibiarkan kosong.
{
const{$,esc,N,nk,ik,plus,btn,halaman,aksi,form,st,render,bisa,simpan,bukaForm,tutup,csv}=ERP;
const DOK='master/customer', PER=100, KOL=['no','kode','nama','produk','channel','tanggal','telp','alamat','kota','prov'], TELP=/^[0-9+() .\/-]{5,40}$/;
let A=null, S, ui={cari:'',ch:null,urut:'',turun:false,hlm:0};
const kd=n=>'CUSTOMER'+String(n).padStart(7,'0'), rapi=s=>String(s??'').replace(/\s+/g,' ').trim(), v=i=>rapi($(i).value), salah=t=>{$('salah').textContent=t};
const tgl=s=>s?s.split('-').reverse().join('/'):'', kini=()=>{const d=new Date();return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
function data(){const m=new Map(A.customer.map(x=>['c'+x.no,x]));for(const[k,x]of Object.entries(st.doc[DOK]?.isi?.customer||{}))x.hapus?m.delete(k):m.set(k,{...(m.get(k)||{}),...x});
  const l=[...m.values()].filter(x=>x.nama).sort((a,b)=>a.no-b.no),ch=new Map();for(const x of l)ch.set(x.channel||'',(ch.get(x.channel||'')||0)+1);return{l,ch,nama:new Map(l.map(x=>[nk(x.nama),x])),akhir:l.at(-1)?.no||0}}
const ambil=no=>S.l.find(x=>x.no===+no), salin=x=>Object.fromEntries(KOL.map(k=>[k,x[k]??'']));
function hasil(){const s=nk(ui.cari),l=S.l.filter(x=>(ui.ch===null||(x.channel||'')===ui.ch)&&(!s||nk([x.kode,x.nama,x.produk,x.telp,x.alamat,x.kota,x.prov].join(' ')).includes(s)));
  if(ui.urut)l.sort((a,b)=>String(a[ui.urut]||'').localeCompare(String(b[ui.urut]||''))*(ui.turun?-1:1));return l}
const th=(k,t)=>`<th ${ui.urut===k?`aria-sort="${ui.turun?'descending':'ascending'}"`:''}><button type="button" class="ur" id="uc-${k}" data-a="cs-urut" data-k="${k}">${t}<i aria-hidden="true">${ui.urut===k?(ui.turun?'↓':'↑'):''}</i></button></th>`;
halaman.customer={judul:'Database Customer',dok:DOK,siap:()=>!!A,
  async muat(){const r=await fetch('data/customer.json');if(!r.ok)throw 0;A=await r.json()},
  tampil(){S=data();const jm=S.l.length,alat=`<div class="aksi">${btn('cs-tambah',plus('Customer'),'u')}${jm?`<input id="q-cs" type="search" placeholder="Cari nama, kode, telepon, kota, atau produk" aria-label="Cari customer" value="${esc(ui.cari)}">`:''}${btn('impor',ik('impor')+'Import','','data-k="customer"')}${st.dl&&jm?btn('cs-csv',ik('unduh')+'Unduh CSV'):''}</div>`;
    if(!jm)return alat+'<section class="awal"><h2>Belum ada customer</h2><p class="mut">Tambah satu per satu lewat tombol Customer, atau Import dari file 01 sheet Database Customer.</p></section>';
    if(ui.ch!==null&&!S.ch.has(ui.ch))ui.ch=null;const l=hasil(),mx=Math.max(0,Math.ceil(l.length/PER)-1);ui.hlm=Math.min(ui.hlm,mx);const aw=ui.hlm*PER,t=l.slice(aw,aw+PER);
    const cp=(k,n,j)=>`<button type="button" data-a="cs-ch" ${k===null?'':`data-k="${esc(k)}"`} aria-pressed="${ui.ch===k}">${esc(n)}<small>${N(j)}</small></button>`, urutCh=[...A.channel,...[...S.ch.keys()].filter(k=>!A.channel.includes(k))].filter(k=>S.ch.has(k));
    return alat+`<div class="chips grup" role="group" aria-label="Channel penjualan">${cp(null,'Semua',jm)}${urutCh.map(k=>cp(k,k||'Tanpa channel',S.ch.get(k))).join('')}</div>
    <section><div class="kpala"><h2>Daftar customer<span class="jm">${N(l.length)}</span></h2></div><div class="scroll"><table class="stack cust"><thead><tr>${th('kode','Kode')}${th('nama','Nama customer')}${th('channel','Channel penjualan')}<th>Produk yang dipesan</th><th>No telepon</th><th>Alamat</th>${th('kota','Kota/kabupaten')}${th('tanggal','Tanggal update')}<th></th></tr></thead><tbody>
    ${t.map(x=>`<tr><td data-l="Kode" class="tg">${esc(x.kode)}</td><td data-l="Nama"><b>${esc(x.nama)}</b></td><td data-l="Channel">${esc(x.channel)}</td><td data-l="Produk">${esc(x.produk)}</td><td data-l="Telepon" class="nt">${esc(x.telp)}</td><td data-l="Alamat" class="al">${esc(x.alamat)}</td><td data-l="Kota">${x.kota?esc(x.kota):''}${x.prov?`<small>${esc(x.prov)}</small>`:''}</td><td data-l="Update" class="tg">${tgl(x.tanggal)}</td><td class="kn"><button type="button" class="titik" data-a="titik" aria-label="Aksi ${esc(x.nama)}">⋯</button><template>${btn('cs-ubah','Ubah','',`data-k="${x.no}"`)}${btn('cs-hapus','Hapus','bhy',`data-k="${x.no}"`)}</template></td></tr>`).join('')||'<tr class="kosongr"><td colspan="9"><p class="kosong">Tidak ada customer yang cocok.</p></td></tr>'}</tbody></table></div>
    ${mx?`<div class="hlm"><span>${N(aw+1)}–${N(aw+t.length)} dari ${N(l.length)}</span><div>${btn('cs-hlm','Sebelumnya','',`data-k="-1" id="hc-a" ${ui.hlm?'':'disabled'}`)}${btn('cs-hlm','Berikutnya','',`data-k="1" id="hc-b" ${ui.hlm<mx?'':'disabled'}`)}</div></div>`:''}</section>`},
  input(t){if(t.id==='q-cs'){ui.cari=t.value;ui.hlm=0;render()}}};
aksi['cs-ch']=b=>{ui.ch=b.dataset.k??null;ui.hlm=0;render()};aksi['cs-hlm']=b=>{ui.hlm+=+b.dataset.k;render();scrollTo(0,0)};
aksi['cs-urut']=b=>{const k=b.dataset.k;if(ui.urut!==k){ui.urut=k;ui.turun=false}else if(!ui.turun)ui.turun=true;else{ui.urut='';ui.turun=false}ui.hlm=0;render()};
aksi['cs-csv']=()=>csv('customer-becuanda.csv',[JUDUL,...S.l.map(x=>[x.nama,x.produk,x.channel,tgl(x.tanggal),x.telp,x.alamat,x.kode,x.kota,x.prov])]);
const JUDUL=['Nama Customer','Produk Yang Di Pesan','Channel Penjualan','Tanggal Update Customer','No Telpon Customer','Alamat Lengkap Customer','Kode Customer','Kota/Kabupaten','Provinsi'];
const tulis=(l,ok,undo)=>simpan(DOK,{customer:Object.fromEntries(l.map(x=>['c'+x.no,x]))},ok,undo);
const baru=(x,no)=>({...x,no,kode:kd(no),hapus:false,buat:true});
// pembatalan mencari menurut nama, karena nomor bisa bergeser kalau orang lain menambah bersamaan
const buang=(nama,ok)=>{const l=nama.map(n=>data().nama.get(nk(n))).filter(Boolean);return tulis(l.map(x=>({no:x.no,hapus:true,cek:x.nama})),ok)};
const kembali=(x,ok)=>{const y=data().l.find(q=>q.no===x.no);return tulis([{...x,hapus:false,cek:y?.nama}],ok)};
aksi['cs-tambah']=()=>{if(bisa())bukaForm('customer')};aksi['cs-ubah']=b=>{if(bisa())bukaForm('customer',{no:+b.dataset.k})};
aksi['cs-hapus']=b=>{if(!bisa())return;const x=salin(ambil(b.dataset.k));tulis([{no:x.no,hapus:true,cek:x.nama}],`${x.nama} dihapus.`,()=>tulis([baru(x,x.no)],'Customer dikembalikan.'))};
aksi['cs-buang']=b=>{st.F.pd.splice(+b.dataset.k,1);form.customer.gambar();$('i-cpd').focus()};
const f=(l,x,k='')=>`<label class="f ${k}">${l}${x}</label>`;
const tambahPd=F=>{const x=v('i-cpd').replace(/,+$/,'').trim();if(x&&!F.pd.some(p=>nk(p)===nk(x)))F.pd.push(x);$('i-cpd').value='';form.customer.gambar()};
form.customer={
  isi(F){const x=F.no?ambil(F.no):{};F.wil??={kota:x.kota||'',prov:x.prov||''};F.pd??=(x.produk||'').split(/,\s+/).filter(Boolean);const ch=x.channel&&!A.channel.includes(x.channel)?[x.channel,...A.channel]:A.channel;
    return `<div class="kepala"><h2 id="dj">${F.no?'Ubah customer':'Customer baru'}</h2><button type="button" class="bulat" data-a="tutup" aria-label="Tutup">×</button></div>
    <p class="lengkap">Kode customer<b>${esc(F.no?x.kode:kd(S.akhir+1))}</b></p>
    <div class="grid">${f('Nama customer',`<input id="i-nama" value="${esc(x.nama||'')}" autocomplete="off">`)}${f('Channel penjualan',`<select id="i-ch"><option value="">Pilih channel</option>${ch.map(c=>`<option ${c===x.channel?'selected':''}>${esc(c)}</option>`).join('')}</select>`)}</div><p class="salah" id="mirip-cs" hidden></p>
    <div class="grid">${f('No telepon',`<input id="i-telp" type="tel" value="${esc(x.telp||'')}" placeholder="0812 3456 7890" autocomplete="off">`)}${f('Tanggal update',`<input id="i-tgl" type="date" value="${kini()}">`)}</div>
    <div class="grid">${f('Alamat lengkap',`<textarea id="i-alamat" rows="2">${esc(x.alamat||'')}</textarea>`,'lebar')}</div><div class="grid" id="wil"></div>
    <div class="f"><label for="i-cpd">Produk yang dipesan</label><div id="cpd" class="cpd"></div><input id="i-cpd" list="dl-pd" placeholder="Pilih dari Database Produk atau ketik, lalu Enter" autocomplete="off"><datalist id="dl-pd">${(halaman.produk?.namaBarang?.()||[]).map(n=>`<option value="${esc(n)}">`).join('')}</datalist></div>
    <p class="salah" id="salah" role="alert"></p><div class="kaki">${F.no?'':'<button type="submit" value="lagi">Simpan &amp; tambah lagi</button>'}<button type="submit" class="u" id="simpan">Simpan</button></div>`},
  gambar(){$('cpd').innerHTML=st.F.pd.map((p,i)=>`<span>${esc(p)}<button type="button" data-a="cs-buang" data-k="${i}" aria-label="Hapus ${esc(p)}">×</button></span>`).join('')},
  sama(F){const n=v('i-nama'),x=n&&S.nama.get(nk(n));return x&&x.no!==F.no?x:null},
  hidup(){this.gambar();ERP.wilayah.gambar()},
  input(t,F){if(t.id==='i-nama'){const x=this.sama(F),w=$('mirip-cs');w.hidden=!x;w.textContent=x?`${x.nama} sudah ada dengan kode ${x.kode}.`:''}
    if(t.id==='i-cpd'&&(/,\s*$/.test(t.value)||[...$('dl-pd').options].some(o=>o.value===t.value)))tambahPd(F)},
  async simpan(F,lagi){salah('');tambahPd(F);const isi={nama:v('i-nama'),produk:F.pd.join(', '),channel:v('i-ch'),tanggal:$('i-tgl').value,telp:v('i-telp'),alamat:v('i-alamat'),...F.wil},ada=this.sama(F);
    if(!isi.nama)return salah('Isi nama customer.');if(isi.nama.length>150)return salah('Nama customer terlalu panjang.');if(ada)return salah(`Nama ini sudah dipakai ${ada.kode}. Tambahkan pembeda, misalnya ${isi.nama} (Bandung).`);
    if(!isi.channel)return salah('Pilih channel penjualan.');if(isi.telp&&!TELP.test(isi.telp))return salah('No telepon hanya boleh berisi angka, spasi, +, dan tanda hubung.');if(!isi.tanggal)return salah('Isi tanggal update.');if(isi.alamat.length>500||isi.produk.length>1000)return salah('Alamat atau daftar produk terlalu panjang.');
    const x=F.no&&salin(ambil(F.no));if(!await tulis([x?{...isi,no:x.no,kode:x.kode,cek:x.nama}:baru(isi,S.akhir+1)],x?'Perubahan tersimpan.':`${isi.nama} tersimpan.`,()=>x?kembali(x,'Dikembalikan seperti semula.'):buang([isi.nama],'Customer baru dibatalkan.')))return;
    tutup();render();if(lagi){bukaForm('customer');$('i-nama').focus()}}};
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='i-cpd'&&e.target.value.trim()){e.preventDefault();tambahPd(st.F)}});
// ---- import dari sheet Database Customer ----
const bacaTgl=x=>{if(x===''||x==null)return'';if(typeof x==='number')return x>20000&&x<80000?new Date(Math.round((x-25569)*864e5)).toISOString().slice(0,10):null;const s=String(x).trim();let m=/^(\d{4})-(\d\d?)-(\d\d?)/.exec(s);if(m)m=[0,m[3],m[2],m[1]];else m=/^(\d\d?)[\/.-](\d\d?)[\/.-](\d{4})$/.exec(s);if(!m)return null;const y=`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`,d=new Date(y+'T00:00:00Z');return isNaN(d)||d.toISOString().slice(0,10)!==y?null:y};
const LBL={produk:'Produk',channel:'Channel',tanggal:'Tanggal',telp:'No telepon',alamat:'Alamat',kota:'Kota/kabupaten',prov:'Provinsi'};
ERP.impor.customer={judul:'Database Customer',sheet:['Database Customer','Customer'],wajib:['Nama Customer','Channel Penjualan'],file:'template-customer-becuanda.xlsx',
  periksa(R){const T=ERP.bacaTabel(R,{nama:JUDUL[0],produk:JUDUL[1],channel:JUDUL[2],tanggal:JUDUL[3],telp:['No Telpon Customer','No Telepon Customer'],alamat:JUDUL[5],kota:['Kota/Kabupaten','Kota','Kabupaten','Kota / Kabupaten'],prov:'Provinsi'},this.wajib);if(!T)return null;const ada=new Map(),out=[];
    for(const b of T.baris){const nama=rapi(b.nama),ket=[];if(!nama&&!rapi(b.telp)&&!rapi(b.alamat))continue;const c=rapi(b.channel),isi={nama,produk:rapi(b.produk),channel:A.channel.find(x=>nk(x)===nk(c))||c,tanggal:bacaTgl(b.tanggal),telp:typeof b.telp==='number'?String(b.telp).replace(/^8/,'08'):rapi(b.telp),alamat:rapi(b.alamat)},kt=rapi(b.kota),pv=rapi(b.prov),K=ERP.wilayah.kota(kt),P=ERP.wilayah.prov(pv);isi.kota=K?.nama||'';isi.prov=K?.prov||P||'';
      if(!nama)ket.push('Nama kosong');else if(ada.has(nk(nama)))ket.push(`Nama sama dengan baris ${ada.get(nk(nama))}`);else ada.set(nk(nama),b.no);if(nama.length>150)ket.push('Nama terlalu panjang');if(c&&!A.channel.includes(isi.channel))ket.push(`Channel tidak ada di pilihan: ${c}`);if(kt&&!K)ket.push(`Kota/kabupaten tidak dikenal: ${kt}. Tulis lengkap, misalnya Kota Bandung atau Kabupaten Bandung`);if(pv&&!P)ket.push(`Provinsi tidak dikenal: ${pv}`);else if(K&&P&&K.prov!==P)ket.push(`${K.nama} ada di ${K.prov}, bukan ${P}`);if(isi.tanggal===null)ket.push(`Tanggal tidak terbaca: ${b.tanggal}`);if(isi.telp&&!TELP.test(isi.telp))ket.push(`No telepon tidak wajar: ${isi.telp}`);if(isi.alamat.length>500||isi.produk.length>1000)ket.push('Alamat atau produk terlalu panjang');
      const l=S.nama.get(nk(nama));let status='baru';if(ket.length)status='salah';else if(l){for(const k in LBL)if(T.ix[k]<0&&!(k==='prov'&&K))isi[k]=l[k]||'';else if((l[k]||'')!==isi[k]){const t=x=>(k==='tanggal'?tgl(x):x)||'–';ket.push(`${LBL[k]}: ${t(l[k])} → ${t(isi[k])}`)}status=ket.length?'ubah':'sama'}else if(!isi.channel)ket.push('Channel kosong');
      out.push({no:b.no,kode:l?.kode||'Otomatis',nama:nama||'–',status,ket,isi})}
    return{baris:out,kosong:0}},
  async simpan(l){const D=data();let no=D.akhir;const lama=[],tb=[],isi=l.map(b=>{const x=D.nama.get(nk(b.isi.nama));if(x){lama.push(salin(x));return{...b.isi,no:x.no,kode:x.kode,cek:x.nama}}tb.push(b.isi.nama);return baru(b.isi,++no)});
    return tulis(isi,`${N(l.length)} customer diimport.`,async()=>{if(lama.length&&!await tulis(lama.map(x=>({...x,hapus:false})),tb.length?'':'Import dibatalkan.'))return;if(tb.length)await buang(tb,'Import dibatalkan.')})},
  template(){return[['Database Customer',[[' '],['Customer'],JUDUL,['Contoh Customer (hapus baris ini)','Baju Koko',A.channel[0],tgl(kini()),'081234567890','Jl. Contoh No. 1, Bandung','','Kota Bandung','Jawa Barat']]]]}};
}
