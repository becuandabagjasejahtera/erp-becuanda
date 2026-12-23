// Master Data > Database Material, daftar barang untuk pembelian. Isinya dua sumber:
// 1. material yang diisi di sini (Bahan Kain, Bahan Penolong, Aksesoris), dan
// 2. semua barang di Database Produk, otomatis, dengan kategori Barang Jadi. Yang bisa diatur di sini hanya satuan dan merk.
{
const{$,esc,N,nk,ik,plus,btn,pill,halaman,aksi,form,st,render,bisa,simpan,bukaForm,tutup,csv}=ERP;
const DOK='master/material', PER=100, AWALAN={'Bahan Kain':'BK','Bahan Penolong':'BP','Aksesoris':'AK'}, KAT=Object.keys(AWALAN), BARANG='Barang Jadi';
const SATUAN=['Pcs','Meter','Yard','Kg','Roll','Cone','Lusin','Gross','Pack','Set','Lembar'], KOL=['no','kode','nama','warna','merk','satuan','kategori','am','ak'], POLA=/^(BK|BP|AK)\d{10}$/;
let A=null, S, ui={cari:'',kat:null,urut:'',turun:false,hlm:0};
const rapi=s=>String(s??'').replace(/\s+/g,' ').trim(), v=i=>rapi($(i).value), salah=t=>{$('salah').textContent=t}, kb=k=>'b'+nk(k).replace(/[^a-z0-9]/g,c=>'_'+c.charCodeAt(0).toString(16));
const lengkap=x=>x.barang?x.nama+(x.merk?` (${x.merk})`:''):rapi(x.nama+' '+(x.warna||''))+(x.merk?` (${x.merk})`:'');
function data(){const isi=st.doc[DOK]?.isi||{},m=new Map(A.material.map(x=>['m'+x.no,x])),at=new Map((A.barang||[]).map(x=>[kb(x.kode),x]));
  for(const[k,x]of Object.entries(isi.material||{}))x.hapus?m.delete(k):m.set(k,{...(m.get(k)||{}),...x});for(const[k,x]of Object.entries(isi.barang||{}))at.set(k,{...(at.get(k)||{}),...x});
  const w=ERP.kolomSub().find(k=>/warna/i.test(k.nama))?.id,mt=[...m.values()].filter(x=>x.nama).sort((a,b)=>KAT.indexOf(a.kategori)-KAT.indexOf(b.kategori)||String(a.kode).localeCompare(String(b.kode)));
  const br=(halaman.produk?.barang?.()||[]).map(p=>{const a=at.get(kb(p.kode))||{};return{barang:true,kode:p.kode,nama:p.nama,warna:p.sub?.[w]||'',merk:a.merk||'',satuan:a.satuan||'Pcs',kategori:BARANG,am:p.am||'',ak:p.ak||''}});
  return{mt,br,l:[...mt,...br],unik:new Map(mt.map(x=>[nk(lengkap(x)),x])),akhir:Math.max(A.akhir||0,...mt.map(x=>x.no))}}
const kodeBaru=(k,l)=>AWALAN[k]?AWALAN[k]+String(Math.max(0,...l.filter(x=>String(x.kode).startsWith(AWALAN[k])&&POLA.test(x.kode)).map(x=>+x.kode.slice(2)))+1).padStart(10,'0'):'';
const ambil=no=>S.mt.find(x=>x.no===+no), salin=x=>Object.fromEntries(KOL.map(k=>[k,x[k]??'']));
function hasil(){const s=nk(ui.cari),l=S.l.filter(x=>(!ui.kat||x.kategori===ui.kat)&&(!s||nk([x.kode,lengkap(x),x.warna,x.satuan].join(' ')).includes(s)));if(ui.urut)l.sort((a,b)=>String(a[ui.urut]||'').localeCompare(String(b[ui.urut]||''))*(ui.turun?-1:1));return l}
const th=(k,t)=>`<th ${ui.urut===k?`aria-sort="${ui.turun?'descending':'ascending'}"`:''}><button type="button" class="ur" id="um-${k}" data-a="mt-urut" data-k="${k}">${t}<i aria-hidden="true">${ui.urut===k?(ui.turun?'↓':'↑'):''}</i></button></th>`;
halaman.material={daftar:()=>A?data().l.map(x=>({kode:x.kode,nama:lengkap(x),satuan:x.satuan,kategori:x.kategori,am:x.am||'',ak:x.ak||''})):[],judul:'Database Material',dok:DOK,siap:()=>!!A,
  async muat(){const r=await fetch('data/material.json');if(!r.ok)throw 0;A=await r.json()},
  tampil(){S=data();const jm=S.l.length,alat=`<div class="aksi">${btn('mt-tambah',plus('Material'),'u')}${jm?`<input id="q-mt" type="search" placeholder="Cari nama, kode, warna, atau merk" aria-label="Cari material" value="${esc(ui.cari)}">`:''}${btn('impor',ik('impor')+'Import','','data-k="material"')}${st.dl&&jm?btn('mt-csv',ik('unduh')+'Unduh CSV'):''}</div>`;
    if(!jm)return alat+'<section class="awal"><h2>Belum ada material</h2><p class="mut">Tambah kain, bahan penolong, atau aksesoris lewat tombol Material. Barang di Database Produk masuk ke sini otomatis.</p></section>';
    const l=hasil(),mx=Math.max(0,Math.ceil(l.length/PER)-1);ui.hlm=Math.min(ui.hlm,mx);const aw=ui.hlm*PER,t=l.slice(aw,aw+PER),cp=(k,n)=>`<button type="button" data-a="mt-kat" data-k="${k||''}" aria-pressed="${(ui.kat||'')===(k||'')}">${n}<small>${N(k?S.l.filter(x=>x.kategori===k).length:jm)}</small></button>`;
    return alat+`<div class="chips grup" role="group" aria-label="Kategori">${cp('','Semua')}${[...KAT,BARANG].map(k=>cp(k,k)).join('')}</div>
    <section><div class="kpala"><h2>Daftar material<span class="jm">${N(l.length)}</span></h2></div>${ui.kat===BARANG?'<p class="mut" style="margin:-6px 0 10px">Otomatis dari Database Produk. Nama, warna, kode, dan akunnya diubah di sana.</p>':''}<div class="scroll"><table class="stack cust"><thead><tr>${th('kode','Kode')}${th('nama','Nama material')}${th('warna','Warna')}${th('merk','Merk')}${th('satuan','Satuan')}${th('kategori','Kategori')}<th>Akun masuk</th><th>Akun keluar</th><th></th></tr></thead><tbody>
    ${t.map(x=>`<tr><td data-l="Kode" class="tg">${esc(x.kode)}</td><td data-l="Nama"><b>${esc(x.nama)}</b></td><td data-l="Warna">${esc(x.warna)}</td><td data-l="Merk">${esc(x.merk)}</td><td data-l="Satuan">${esc(x.satuan)}</td><td data-l="Kategori">${x.barang?pill(BARANG,'biru'):esc(x.kategori)}</td><td data-l="Akun masuk">${esc(ERP.akun.nama(x.am))}</td><td data-l="Akun keluar">${esc(ERP.akun.nama(x.ak))}</td><td class="kn"><button type="button" class="titik" data-a="titik" aria-label="Aksi ${esc(lengkap(x))}">⋯</button><template>${x.barang?btn('mt-barang','Ubah satuan / merk','',`data-k="${esc(x.kode)}"`)+btn('mt-produk','Buka di Database Produk','',`data-k="${esc(x.kode)}"`):btn('mt-ubah','Ubah','',`data-k="${x.no}"`)+btn('mt-mirip','Buat yang mirip','',`data-k="${x.no}"`)+btn('mt-hapus','Hapus','bhy',`data-k="${x.no}"`)}</template></td></tr>`).join('')||`<tr class="kosongr"><td colspan="9"><p class="kosong">${ui.kat&&!nk(ui.cari)?`Belum ada ${ui.kat===BARANG?'produk di Database Produk':ui.kat.toLowerCase()}.`:'Tidak ada material yang cocok.'}</p></td></tr>`}</tbody></table></div>
    ${mx?`<div class="hlm"><span>${N(aw+1)}–${N(aw+t.length)} dari ${N(l.length)}</span><div>${btn('mt-hlm','Sebelumnya','',`data-k="-1" id="hm-a" ${ui.hlm?'':'disabled'}`)}${btn('mt-hlm','Berikutnya','',`data-k="1" id="hm-b" ${ui.hlm<mx?'':'disabled'}`)}</div></div>`:''}</section>`},
  input(t){if(t.id==='q-mt'){ui.cari=t.value;ui.hlm=0;render()}}};
aksi['mt-kat']=b=>{ui.kat=b.dataset.k||null;ui.hlm=0;render()};aksi['mt-hlm']=b=>{ui.hlm+=+b.dataset.k;render();scrollTo(0,0)};
aksi['mt-urut']=b=>{const k=b.dataset.k;if(ui.urut!==k){ui.urut=k;ui.turun=false}else if(!ui.turun)ui.turun=true;else{ui.urut='';ui.turun=false}ui.hlm=0;render()};
const JUDUL=['Nama Material','Warna','Merk','Nama Material Fix','Satuan','Kategori','Kode Material','Akun Masuk','Akun Keluar'];
aksi['mt-csv']=()=>csv('material-becuanda.csv',[JUDUL,...S.l.map(x=>[x.nama,x.warna,x.merk,lengkap(x),x.satuan,x.kategori,x.kode,x.am||'',x.ak||''])]);
aksi['mt-produk']=b=>{halaman.produk.cari(b.dataset.k);location.hash='produk'};
const tulis=(l,ok,undo)=>simpan(DOK,{material:Object.fromEntries(l.map(x=>['m'+x.no,x]))},ok,undo), baru=(x,no,kode)=>({...x,no,kode,hapus:false,buat:true});
const tulisBarang=(x,ok,undo)=>simpan(DOK,{barang:{[kb(x.kode)]:{kode:x.kode,satuan:x.satuan,merk:x.merk}}},ok,undo);
// pembatalan mencari menurut nama lengkap, karena nomor baris bisa bergeser kalau orang lain menambah bersamaan
const buang=(nama,ok)=>{const l=nama.map(n=>data().unik.get(nk(n))).filter(Boolean);return tulis(l.map(x=>({no:x.no,hapus:true,cek:x.nama})),ok)};
const kembali=(x,ok)=>{const y=data().mt.find(q=>q.no===x.no);return tulis([{...x,hapus:false,cek:y?.nama}],ok)};
aksi['mt-tambah']=()=>{if(bisa())bukaForm('material',{kat:AWALAN[ui.kat]?ui.kat:''})};aksi['mt-ubah']=b=>{if(bisa())bukaForm('material',{no:+b.dataset.k})};aksi['mt-mirip']=b=>{if(bisa())bukaForm('material',{dari:+b.dataset.k})};
aksi['mt-barang']=b=>{if(bisa())bukaForm('barang',{kode:b.dataset.k})};
aksi['mt-hapus']=b=>{if(!bisa())return;const x=salin(ambil(b.dataset.k));tulis([{no:x.no,hapus:true,cek:x.nama}],`${lengkap(x)} dihapus.`,()=>tulis([baru(x,x.no,x.kode)],'Material dikembalikan.'))};
const f=(l,x,k='')=>`<label class="f ${k}">${l}${x}</label>`, dl=(id,l)=>`<datalist id="${id}">${[...new Map(l.filter(Boolean).map(x=>[nk(x),x])).values()].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`;
const kepala=t=>`<div class="kepala"><h2 id="dj">${t}</h2><button type="button" class="bulat" data-a="tutup" aria-label="Tutup">×</button></div>`;
const satuan=x=>f('Satuan',`<input id="i-satuan" list="dl-satuan" value="${esc(x)}" placeholder="Pilih atau ketik" autocomplete="off">${dl('dl-satuan',[...SATUAN,...S.l.map(x=>x.satuan)])}`), merk=x=>f('Merk',`<input id="i-merk" list="dl-merk" value="${esc(x)}" placeholder="Boleh kosong" autocomplete="off">${dl('dl-merk',S.l.map(x=>x.merk))}`);
// samakan huruf besar kecil dengan yang sudah ada: "meter" menjadi "Meter"
const sama=(x,l)=>l.find(y=>y&&nk(y)===nk(x))||x;
form.material={
  isi(F){const x=F.no?ambil(F.no):F.dari?ambil(F.dari):{kategori:F.kat},aw=ERP.akun.awal('material');F.akn??={am:x.am||aw.am,ak:x.ak||aw.ak};
    return `${kepala(F.no?'Ubah material':'Material baru')}
    <div class="grid">${f('Kategori',`<select id="i-kat"><option value="">Pilih kategori</option>${KAT.map(k=>`<option ${k===x.kategori?'selected':''}>${k}</option>`).join('')}</select>`)}${f('Nama material',`<input id="i-nama" value="${esc(x.nama||'')}" placeholder="Misalnya Katun Toyobo" autocomplete="off">`)}</div>
    <div class="grid">${f('Warna',`<input id="i-warna" list="dl-warna" value="${esc(F.dari?'':x.warna||'')}" placeholder="Boleh kosong" autocomplete="off">${dl('dl-warna',[...S.mt.map(x=>x.warna),...(ERP.kolomSub().find(k=>/warna/i.test(k.nama))?.l||[]).map(p=>p.nama)])}`)}${merk(x.merk||'')}${satuan(x.satuan||'')}</div><div class="grid duaak" id="akun"></div>
    <p class="lengkap" id="lk"></p><p class="salah" id="salah" role="alert"></p><div class="kaki">${F.no?'':'<button type="submit" value="lagi">Simpan &amp; tambah lagi</button>'}<button type="submit" class="u" id="simpan">Simpan</button></div>`},
  kode(F){const k=v('i-kat'),x=F.no&&ambil(F.no);return x&&x.kategori===k?x.kode:kodeBaru(k,S.mt)},
  hidup(){if(!$('da-am'))ERP.akun.gambar();const F=st.F,k=v('i-kat'),n=lengkap({nama:v('i-nama'),warna:v('i-warna'),merk:v('i-merk')}),d=v('i-nama')&&S.unik.get(nk(n));
    $('lk').innerHTML=`Kode dan nama lengkap<b>${esc(this.kode(F)||'Pilih kategori dulu')}${v('i-nama')?' &nbsp;'+esc(n):''}</b>${d&&d.no!==F.no?`<span class="neg">Sudah ada dengan kode ${esc(d.kode)}.</span>`:''}`},
  input(){this.hidup()},
  async simpan(F,lagi){salah('');const isi={nama:v('i-nama'),warna:sama(v('i-warna'),S.l.map(x=>x.warna)),merk:sama(v('i-merk'),S.l.map(x=>x.merk)),satuan:sama(v('i-satuan'),[...SATUAN,...S.l.map(x=>x.satuan)]),kategori:v('i-kat'),...F.akn},n=lengkap(isi),d=S.unik.get(nk(n));
    if(!AWALAN[isi.kategori])return salah('Pilih kategori dulu.');if(!isi.nama)return salah('Isi nama material.');if(!isi.satuan)return salah('Isi satuan, misalnya Meter atau Pcs.');const sa=ERP.akun.salah(F);if(sa)return salah(sa);if(isi.nama.length>150||isi.warna.length>60||isi.merk.length>60||isi.satuan.length>20)return salah('Isiannya terlalu panjang.');if(d&&d.no!==F.no)return salah(`${n} sudah ada dengan kode ${d.kode}.`);
    const x=F.no&&salin(ambil(F.no)),kode=this.kode(F);if(!await tulis([x?{...isi,no:x.no,kode,cek:x.nama}:baru(isi,S.akhir+1,kode)],x?'Perubahan tersimpan.':`${n} tersimpan.`,()=>x?kembali(x,'Dikembalikan seperti semula.'):buang([n],'Material baru dibatalkan.')))return;
    tutup();render();if(lagi){bukaForm('material',{kat:isi.kategori,akn:{am:isi.am,ak:isi.ak}});$('i-nama').value=isi.nama;$('i-merk').value=isi.merk;$('i-satuan').value=isi.satuan;form.material.hidup();$('i-warna').focus()}}};
form.barang={
  isi(F){const x=S.br.find(x=>x.kode===F.kode);return `${kepala('Satuan dan merk')}<p class="lengkap">${esc(x.kode)}<b>${esc(x.nama)}</b></p><div class="grid">${satuan(x.satuan)}${merk(x.merk)}</div><p class="mut ket">Nama, warna, kode, dan akunnya mengikuti Database Produk.</p><p class="salah" id="salah" role="alert"></p><div class="kaki"><button type="submit" class="u" id="simpan">Simpan</button></div>`},
  async simpan(F){const x=S.br.find(x=>x.kode===F.kode),y={kode:x.kode,satuan:sama(v('i-satuan'),[...SATUAN,...S.l.map(x=>x.satuan)]),merk:sama(v('i-merk'),S.l.map(x=>x.merk))};salah('');if(!y.satuan)return salah('Isi satuan, misalnya Pcs.');if(y.satuan.length>20||y.merk.length>60)return salah('Isiannya terlalu panjang.');
    const l={kode:x.kode,satuan:x.satuan,merk:x.merk};if(await tulisBarang(y,'Perubahan tersimpan.',()=>tulisBarang(l,'Dikembalikan seperti semula.'))){tutup();render()}}};
// ---- import dari sheet Database Material ----
ERP.impor.material={judul:'Database Material',sheet:['Database Material','Material'],wajib:['Nama Material','Kategori'],file:'template-material-becuanda.xlsx',
  periksa(R){const T=ERP.bacaTabel(R,{nama:JUDUL[0],warna:'Warna',merk:['Merk','Merek'],satuan:'Satuan',kategori:'Kategori',kode:JUDUL[6],am:'Akun Masuk',ak:'Akun Keluar'},this.wajib);if(!T)return null;const ada=new Map(),pk=new Set(S.mt.map(x=>x.kode)),out=[];
    for(const b of T.baris){const isi=Object.fromEntries(['nama','warna','merk','satuan','kategori'].map(k=>[k,rapi(b[k])])),kode=rapi(b.kode),ket=[];if(!isi.nama||nk(isi.kategori)===nk(BARANG))continue;   // barang jadi ikut Database Produk
      isi.kategori=KAT.find(k=>nk(k)===nk(isi.kategori))||isi.kategori;isi.satuan=sama(isi.satuan,[...SATUAN,...S.l.map(x=>x.satuan)]);const n=lengkap(isi),q=nk(n),l=S.unik.get(q),ia=ERP.akun.impor(b,'material',l);isi.am=ia.am;isi.ak=ia.ak;ket.push(...ia.ket);
      if(!AWALAN[isi.kategori])ket.push(isi.kategori?`Kategori tidak dikenal: ${isi.kategori}`:'Kategori kosong');if(ada.has(q))ket.push(`Sama dengan baris ${ada.get(q)}`);else ada.set(q,b.no);if(isi.nama.length>150||isi.warna.length>60||isi.merk.length>60||isi.satuan.length>20)ket.push('Isian terlalu panjang');
      let status='baru';if(ket.length)status='salah';else if(l){for(const[k,t]of[['satuan','Satuan'],['kategori','Kategori']])if(T.ix[k]>=0&&(l[k]||'')!==isi[k])ket.push(`${t}: ${l[k]||'–'} → ${isi[k]||'–'}`);for(const[k,t]of[['am','Akun masuk'],['ak','Akun keluar']])if(l[k]&&l[k]!==isi[k])ket.push(`${t}: ${l[k]} → ${isi[k]}`);if(T.ix.satuan<0)isi.satuan=l.satuan;status=ket.length?'ubah':'sama'}else{if(!isi.satuan)ket.push('Satuan kosong');if(POLA.test(kode)&&kode.startsWith(AWALAN[isi.kategori])&&!pk.has(kode)){isi.kode=kode;pk.add(kode)}}
      out.push({no:b.no,kode:l?.kode||isi.kode||'Otomatis',nama:n,status,ket,isi})}
    return{baris:out,kosong:0}},
  async simpan(l){const Q=data();let no=Q.akhir;const semua=[...Q.mt,...l.filter(b=>b.isi.kode).map(b=>b.isi)],lama=[],tb=[],isi=l.map(b=>{const n=nk(lengkap(b.isi)),x=Q.unik.get(n);if(x){lama.push(salin(x));return{...b.isi,no:x.no,kode:x.kategori===b.isi.kategori?x.kode:kodeBaru(b.isi.kategori,semua),cek:x.nama}}tb.push(lengkap(b.isi));const y=baru(b.isi,++no,b.isi.kode||kodeBaru(b.isi.kategori,semua));semua.push(y);return y});
    return tulis(isi,`${N(l.length)} material diimport.`,async()=>{if(lama.length&&!await tulis(lama.map(x=>({...x,hapus:false})),tb.length?'':'Import dibatalkan.'))return;if(tb.length)await buang(tb,'Import dibatalkan.')})},
  template(){return[['Database Material',[['Database Material'],['Material'],JUDUL,['Katun Toyobo (hapus baris ini)','Hitam','Toyobo','','Meter','Bahan Kain','',...Object.values(ERP.akun.awal('material'))]]]]}};
}
