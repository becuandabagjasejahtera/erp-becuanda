// Pilihan akun COA untuk barang: akun masuk (didebit saat barang diterima, dikredit saat keluar) dan akun keluar (didebit saat barang keluar).
// Dipakai form produk dan material. Disimpan sebagai "kode | nama", sama dengan penulisan di jurnal.
{
const{$,esc,nk,ik,aksi,halaman,st}=ERP;
const BAGIAN={produk:[['am','Akun masuk','Didebit saat barang diterima'],['ak','Akun keluar','Didebit saat barang terjual']],material:[['am','Akun masuk','Didebit saat diterima'],['ak','Akun keluar (terjual)','Didebit saat dijual'],['akp','Akun keluar (produksi)','Didebit saat ke produksi']],kas:[['lawan','Akun','Untuk apa atau dari mana uangnya']]}, bagian=()=>BAGIAN[['material','kas'].includes(st.F?.k)?st.F.k:'produk'];
const AWAL={produk:['sedia','hpp'].map(ERP.kodeA),material:['material','bahan','wip'].map(ERP.kodeA)};
const daftar=()=>(halaman.coa?.akunSub?.()||[]).filter(a=>!['kas','manual'].includes(st.F?.k)||!a.kasbank), tulis=a=>a?`${a.kode} | ${a.nama}`:'', kodeDari=s=>String(s||'').split('|')[0].trim();
const cari=s=>{const k=kodeDari(s),l=daftar();return l.find(a=>a.kode===k)||l.find(a=>nk(a.nama)===nk(s))||null}, kini=s=>tulis(cari(s))||s||'';
const cocok=F=>{const kt=(F.qa||'').toLowerCase().split(/\s+/).filter(Boolean);return daftar().filter(a=>(!a.nonaktif||a.kode===kodeDari(F.akn[F.da]))&&kt.every(k=>(a.kode+' '+a.nama).toLowerCase().includes(k)))};
const isi=F=>cocok(F).map(a=>`<button type="button" class="op satu" data-a="ak-pil" data-n="${esc(a.kode)}" aria-pressed="${kodeDari(F.akn[F.da])===a.kode}"><i></i><b class="akd">${esc(a.kode)}</b><span>${esc(a.nama)}</span></button>`).join('')||'<p class="mut">Tidak ditemukan. Tambah dulu di menu COA.</p>';
const gambar=()=>{const F=st.F,w=$('akun');if(!w)return;w.innerHTML=bagian().map(([k,t,ket])=>{const n=kini(F.akn[k]);return `<div class="f"><span>${t} <small class="mut">${ket}</small></span><div class="dd"><button type="button" class="ddb ${n?'':'ksg'}" id="da-${k}" data-a="ak-buka" data-k="${k}" aria-haspopup="true" aria-expanded="${F.da===k}" aria-label="${t}: ${esc(n||'belum dipilih')}"><span>${esc(n)||(F.akb?.[k]?'Berbeda per sub':'Pilih akun')}</span>${ik('panah')}</button>${F.da===k?`<div class="ddp cbf" id="ak-dd"><input id="i-akun" placeholder="Cari kode atau nama akun" aria-label="Cari akun" autocomplete="off"><div class="ddl" id="ak-isi">${isi(F)}</div></div>`:''}</div></div>`}).join('')};
const letak=()=>{const c=$('ak-dd'),e=$('da-'+st.F?.da);if(!c||!e)return;const r=e.getBoundingClientRect(),h=c.offsetHeight;c.style.width=Math.min(Math.max(r.width,280),innerWidth-24)+'px';c.style.left=Math.max(12,Math.min(r.left,innerWidth-c.offsetWidth-12))+'px';c.style.top=(r.bottom+h+8>innerHeight&&r.top>h+8?r.top-h-4:Math.min(r.bottom+4,Math.max(8,innerHeight-h-8)))+'px'};
const tutup=fokus=>{const F=st.F,k=F?.da;if(!k)return;F.da='';F.qa='';gambar();if(fokus)$('da-'+k)?.focus()};
const pilih=k=>{const F=st.F;F.akn[F.da]=tulis(daftar().find(a=>a.kode===k));tutup(true);ERP.form[F.k].akunDipilih?.(F)};
aksi['ak-buka']=b=>{const F=st.F;F.da=F.da===b.dataset.k?'':b.dataset.k;F.qa='';gambar();if(F.da){letak();$('i-akun').focus({preventScroll:true});const p=$('ak-isi').querySelector('[aria-pressed=true]');if(p)$('ak-isi').scrollTop=p.offsetTop-$('ak-isi').offsetTop-60}};
aksi['ak-pil']=b=>pilih(b.dataset.n);
document.addEventListener('input',e=>{if(e.target.id==='i-akun'){st.F.qa=e.target.value;$('ak-isi').innerHTML=isi(st.F);$('ak-isi').scrollTop=0;letak()}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='i-akun'){e.preventDefault();const l=cocok(st.F);if(nk(st.F.qa||'')&&l.length)pilih(l[0].kode)}});
document.addEventListener('click',e=>{if(st.F?.da&&e.target.isConnected&&!e.target.closest('.dd,#simpan,button[value=lagi]'))tutup()});
$('dlg').addEventListener('cancel',e=>{if(st.F?.da){e.preventDefault();tutup(true)}});$('dlg').addEventListener('scroll',letak);addEventListener('resize',letak);
ERP.akun={gambar,kini,cari:s=>tulis(cari(s)),nama:s=>cari(s)?.nama||String(s||'').split('|').slice(1).join('|').trim(),
  awal:jenis=>Object.fromEntries(BAGIAN[jenis].map(([k],i)=>[k,tulis(cari(AWAL[jenis][i]))])),
  dipakai:kode=>(halaman.material?.daftar?.()||[]).filter(x=>['am','ak','akp'].some(k=>kodeDari(x[k])===kode)).length,
  // pesan kesalahan kalau belum lengkap
  salah:F=>F.da&&F.qa?'Pilih akun dari daftar dulu.':(t=>t?`Pilih ${t[1].toLowerCase()}.`:'')(bagian().find(([k])=>!F.akn[k]&&!F.akb?.[k])),
  // import: teks di file -> akun; mengembalikan {am, ak, ket:[masalah]}
  impor(b,jenis,lama){const d=this.awal(jenis),o={ket:[]};for(const[k,t]of BAGIAN[jenis]){const s=String(b[k]??'').trim();if(!s)o[k]=lama?.[k]||d[k];else{o[k]=tulis(cari(s));if(!o[k])o.ket.push(`${t} tidak ada di COA: ${s}`)}}return o}};
}
