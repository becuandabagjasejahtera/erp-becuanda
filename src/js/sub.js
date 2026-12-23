// Kolom sub produk yang namanya ditentukan sendiri (Jenis, Warna, Ukuran) beserta pilihannya. Tidak punya menu: diatur langsung di form produk.
// fungsi "sub" = membedakan sub produk dan masuk ke kode serta nama; "ket" = keterangan saja.
{
const{$,esc,N,nk,btn,halaman,st,simpan}=ERP;
const DOK='master/sub', MAKS=6;
const TERPAKAI=['Nama Barang','Kode Produk','Kode Induk','Nama Induk','Barcode','Harga Jual','HPP','Harga Jual Marketplace','Akun Masuk','Akun Keluar'];
let A=null;
// kuning -> Kuning; yang sudah memakai huruf besar dibiarkan
const besar=x=>{x=String(x).trim().replace(/\s+/g,' ');return x===x.toLowerCase()?x.replace(/(^| )[a-z]/g,c=>c.toUpperCase()):x};
const sandi=s=>String(s).toLowerCase().replace(/\s+/g,' ').trim().replace(/[^a-z0-9]/g,c=>'_'+c.charCodeAt(0).toString(16)), idKolom=n=>'k'+sandi(n), idPilihan=(k,n)=>k+'~'+sandi(n);
function data(){const isi=st.doc[DOK]?.isi||{},gab=(l,o)=>{const m=new Map(l.map(x=>[x.id,x]));for(const[k,v]of Object.entries(o||{}))v.hapus?m.delete(k):m.set(k,{...(m.get(k)||{}),...v,id:k});return[...m.values()]};
  const kolom=gab(A.kolom,isi.kolom).sort((a,b)=>a.no-b.no),pil=gab(A.pilihan,isi.pilihan);for(const k of kolom)k.l=pil.filter(p=>p.kolom===k.id);return kolom}
ERP.kolomSub=()=>A?data():[];
// Hitam -> HTM, Biru Muda -> BRM, XL -> XL
function singkat(n,ada){const w=String(n).toUpperCase().replace(/[^A-Z0-9 ]/g,' ').trim().split(/\s+/),s1=w.join('');let s;const mati=x=>x[0]+x.slice(1).replace(/[AEIOU]/g,'');
  if(s1.length<=4&&(w.length===1&&s1.length<=3||/\d/.test(s1)||/^X+[SL]$/.test(s1)))s=s1;else if(w.length>1)s=(mati(w[0]).padEnd(2,w[0][1]||'X').slice(0,2)+w.slice(1).map(x=>x[0]).join('')).slice(0,4);else{s=mati(s1).slice(0,3);if(s.length<3)s=(s+s1.at(-1)).slice(0,3)}
  let r=s,i=2;while(ada.has(r))r=s.slice(0,5)+i++;return r}
// menambah pilihan baru dari halaman mana pun: {idKolom:[nama,...]}
ERP.tambahPilihan=(peta,ok)=>{const K=data(),isi={};for(const[id,l]of Object.entries(peta)){const k=K.find(k=>k.id===id);if(!k)continue;const sk=new Set(k.l.map(p=>p.singkat)),nm=new Set(k.l.map(p=>nk(p.nama)));for(let n of l){n=besar(n);if(!n||nm.has(nk(n)))continue;const s=singkat(n,sk);sk.add(s);nm.add(nk(n));isi[idPilihan(id,n)]={kolom:id,nama:n,singkat:s,hapus:false}}}
  return Object.keys(isi).length?simpan(DOK,{pilihan:isi},ok||'',ok?()=>simpan(DOK,{pilihan:Object.fromEntries(Object.keys(isi).map(k=>[k,{hapus:true}]))},'Dibatalkan.'):null):Promise.resolve(true)};
const pakai=(k,n)=>halaman.produk?.pakaiSub?.(k,n)||0;
halaman.sub={tanpaMenu:true,judul:'Kolom sub produk',dok:DOK,siap:()=>!!A,tampil:()=>'',async muat(){const r=await fetch('data/sub.json');if(!r.ok)throw 0;A=await r.json()}};
const rapi=x=>String(x).trim().replace(/\s+/g,' '), pecah=x=>x.split(/[,;\n]/).map(besar).filter(Boolean);
// panel di dalam form produk: id = kolom yang diatur, atau 'baru'
ERP.sub={bisaTambah:()=>data().length<MAKS,
  panel(id){const K=data(),k=K.find(k=>k.id===id)||{nama:'',fungsi:'sub',l:[]},baru=id==='baru',n=baru?0:pakai(id),i=K.indexOf(k);
    return `<div class="atur" role="group" aria-label="${baru?'Kolom baru':'Atur kolom '+esc(k.nama)}"><div class="grid"><label class="f">Nama judul kolom<input id="ik-judul" value="${esc(k.nama)}" placeholder="Misalnya Warna" autocomplete="off"></label><label class="f">Dipakai sebagai<select id="ik-fungsi" ${n?'disabled':''}><option value="sub" ${k.fungsi==='sub'?'selected':''}>Sub produk (masuk ke kode dan nama)</option><option value="ket" ${k.fungsi==='ket'?'selected':''}>Keterangan saja</option></select></label></div>
    ${baru?'<label class="f">Pilihan, pisahkan dengan koma<input id="ik-pil" placeholder="Hitam, Putih, Navy" autocomplete="off"></label>':k.l.length?`<div class="opl"><span>Pilihan</span><span>Singkatan</span><span></span>${k.l.map((p,j)=>{const u=pakai(id,p.nama);return `<input data-pn="${j}" value="${esc(p.nama)}" ${u?'readonly title="Sudah dipakai produk"':''} aria-label="Nama pilihan" autocomplete="off"><input data-ps="${j}" value="${esc(p.singkat)}" maxlength="6" aria-label="Singkatan ${esc(p.nama)}" autocomplete="off">${u?`<small>${N(u)} produk</small>`:btn('sb-buang','×','bulat',`data-j="${j}" aria-label="Hapus ${esc(p.nama)}"`)}`}).join('')}</div>`:'<p class="mut">Belum ada pilihan.</p>'}
    ${n?`<p class="mut">Kolom ini dipakai ${N(n)} produk. Nama judul dan singkatan masih bisa diubah, dan singkatan baru hanya berlaku untuk produk berikutnya.</p>`:''}
    <div class="aturk">${baru||n?'':btn('sb-hapus','Hapus kolom','bhy')}${baru?'':btn('sb-geser','↑','gs',`data-ke="-1" aria-label="Naikkan kolom" ${i?'':'disabled'}`)+btn('sb-geser','↓','gs',`data-ke="1" aria-label="Turunkan kolom" ${i<K.length-1?'':'disabled'}`)}<span class="jarak"></span>${btn('sb-batal','Batal')}${btn('sb-simpan',baru?'Buat kolom':'Simpan kolom','u')}</div></div>`},
  // mengembalikan {galat} atau {id, ganti:{namaLama:namaBaru}, baru:[pilihan baru]}
  async simpanPanel(id,buang){const K=data(),k=K.find(k=>k.id===id),nama=rapi($('ik-judul').value),fungsi=$('ik-fungsi').value,isi={kolom:{},pilihan:{}},ganti={};
    if(!nama)return{galat:'Isi nama judul kolom.'};if(nama.length>30)return{galat:'Nama judul terlalu panjang.'};if(TERPAKAI.some(x=>nk(x)===nk(nama))||/^\d+(_\d+)?_/.test(nama))return{galat:`Judul ${nama} sudah dipakai kolom lain di Database Produk.`};if(K.some(x=>x.id!==id&&nk(x.nama)===nk(nama)))return{galat:`Kolom ${nama} sudah ada.`};
    if(!k){const kid=idKolom(nama)+(K.some(x=>x.id===idKolom(nama))?'n'+Date.now().toString(36):''),sk=new Set,nm=new Set,l=[];for(const n of pecah($('ik-pil').value)){if(nm.has(nk(n)))continue;if(n.length>40)return{galat:`Pilihan ${n} terlalu panjang.`};nm.add(nk(n));const s=singkat(n,sk);sk.add(s);l.push(n);isi.pilihan[idPilihan(kid,n)]={kolom:kid,nama:n,singkat:s,hapus:false}}
      isi.kolom[kid]={no:Math.max(0,...K.map(k=>k.no))+1,nama,fungsi,hapus:false};return await simpan(DOK,isi,`Kolom ${nama} dibuat.`)?{id:kid,ganti,nama}:{}}
    const nm=new Set,sk=new Set;for(const[j,p]of k.l.entries()){if(buang.has(j)){isi.pilihan[p.id]={hapus:true};continue}const n=rapi(document.querySelector(`[data-pn="${j}"]`).value),s=rapi(document.querySelector(`[data-ps="${j}"]`).value).toUpperCase().replace(/ /g,'');
      if(!n||n.length>40)return{galat:'Nama pilihan kosong atau terlalu panjang.'};if(!/^[A-Z0-9]{1,6}$/.test(s))return{galat:`Singkatan ${n} harus 1 sampai 6 huruf atau angka.`};if(nm.has(nk(n)))return{galat:`Pilihan ${n} ada dua kali.`};if(sk.has(s))return{galat:`Singkatan ${s} dipakai dua kali.`};nm.add(nk(n));sk.add(s);if(n!==p.nama||s!==p.singkat){isi.pilihan[p.id]={kolom:id,nama:n,singkat:s};ganti[p.nama]=n}}
    if(nama!==k.nama||fungsi!==k.fungsi)isi.kolom[id]={nama,fungsi};if(!Object.keys(isi.kolom).length&&!Object.keys(isi.pilihan).length)return{id,ganti,nama};
    return await simpan(DOK,isi,'Kolom diubah.')?{id,ganti,nama}:{}},
  hapus(id){const k=data().find(k=>k.id===id);return simpan(DOK,{kolom:{[id]:{hapus:true}},pilihan:Object.fromEntries(k.l.map(p=>[p.id,{hapus:true}]))},`Kolom ${k.nama} dihapus.`)},
  geser(id,ke){const K=data(),i=K.findIndex(k=>k.id===id),a=K[i],c=K[i+ke];return c?simpan(DOK,{kolom:{[a.id]:{no:c.no},[c.id]:{no:a.no}}},'Urutan kolom diubah.'):Promise.resolve(false)}};
}
