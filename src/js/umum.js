// Pengaturan > Pengaturan Umum untuk setiap akun, tersimpan di perangkat itu.
// Pengaturan > Aturan Perusahaan hanya untuk Superadmin, tersimpan di server dan berlaku untuk semua akun PT ini.
{
const{$,esc,N,ikm,btn,halaman,aksi,st,render,pesan,panggil,menu:MENU,boleh}=ERP,{baca,tulis}=ERP.bahasa;
const AWAL={bahasa:'id',siap:{mp:1,so:1},pasar:{Shopee:14,'TikTok Shop':14,Tokopedia:14,Lazada:14,Website:3,Lainnya:14},ppn:11,tempo:30,tipis:14,lama:90,patok:{bersih:5,kotor:30,lancar:1.5,hutang:1,siklus:60}};
const lengkap=x=>({...AWAL,...x,siap:{...AWAL.siap,...x?.siap},pasar:{...AWAL.pasar,...x?.pasar},patok:{...AWAL.patok,...x?.patok}});
let pt=lengkap(),F=null,ubah=false,sibuk=false,galat='',hapus=false;
const terima=s=>{pt=lengkap(JSON.parse(s));F=null;ubah=false;galat='';ERP.bahasa.perusahaan(pt.bahasa)};
// siapkan(j): pesanan jenis ini (mp atau so) harus lewat Penyiapan Pesanan dan Packing sebelum keluar. Tanpa j: salah satunya
ERP.umum={get pt(){return pt},siapkan:j=>j?!!pt.siap[j]:!!(pt.siap.mp||pt.siap.so),awal:()=>baca('awal')};
// isian: kunci, tulisan, satuan, batas bawah, batas atas, boleh koma
const KOLOM=[
 ['Penjualan',[['ppn','PPN penjualan','%',0,100,1],['tempo','Tempo bawaan','hari',1,365]],'Berlaku untuk marketplace, kasir, dan Pesanan Non Marketplace yang baru. Isi PPN 0 kalau perusahaan belum PKP: penjualan dicatat tanpa PPN, dan PPN dari vendor masuk ke harga perolehan barang. Yang sudah tercatat tidak berubah.'],
 ['Perkiraan pencairan marketplace',Object.keys(AWAL.pasar).map(k=>['pasar.'+k,k==='Lainnya'?'Channel lain':k,'hari',0,120]),'Dihitung sejak barang keluar. Dipakai untuk jatuh tempo marketplace di menu Piutang.'],
 ['Stok',[['tipis','Stok menipis kalau cukup','hari ke bawah',1,365],['lama','Stok lama kalau lebih dari','hari',7,1000]],'Dipakai di Dashboard Gudang.'],
 ['Patokan Analisis Laporan',[['patok.bersih','Margin laba bersih, minimal','%',0,100,1],['patok.kotor','Margin laba kotor, minimal','%',0,100,1],['patok.lancar','Kemampuan bayar hutang, minimal','x',0,20,1],['patok.hutang','Hutang dibanding modal, maksimal','x',0,20,1],['patok.siklus','Siklus kas, maksimal','hari',1,1000]],'Menentukan warna hijau, kuning, dan merah di menu Analisis Laporan.']];
const ambil=k=>k.split('.').reduce((o,x)=>o[x],pt), teks=v=>String(v).replace('.',',');
const pilih=(id,l,kini,x='')=>`<label class="f">${l}<select id="${id}">${kini.map(([k,t,on])=>`<option value="${k}" ${on?'selected':''}>${t}</option>`).join('')}</select>${x?`<small class="mut">${x}</small>`:''}</label>`;
const deret=(a,l,kini,d)=>`<div class="f"><span>${l}</span><div class="chips umc" role="group" aria-label="${l}">${d.map(([k,t])=>`<button type="button" class="chip" id="um-${a}-${k||'x'}" data-a="um-${a}" data-k="${k}" aria-pressed="${k===kini}">${t}</button>`).join('')}</div></div>`;
const halAwal=()=>MENU.flatMap(m=>m.sub.filter(([k])=>k!=='umum'&&k!=='aturan'&&boleh(k)).map(([k,t])=>[k,m.id==='dash'?'Dashboard '+t:t]));
halaman.umum={judul:'Pengaturan Umum',siap:()=>true,async muat(){if(panggil&&!st.posKunci)try{terima(await panggil('muatUmum'))}catch{}},
  tampil(){const mati=baca('adegan')==='0',b=ERP.bahasa.kini();return `<section><div class="kpala"><h2>Tampilan di perangkat ini</h2></div><p class="mut umk">Hanya berlaku di browser ini, jadi setiap orang bisa memilih sendiri.</p><div class="grid">
    ${deret('bahasa','Bahasa / Language',b,[['id','Indonesia'],['en','English']])}
    ${deret('tema','Warna layar',baca('tema'),[['','Ikuti perangkat'],['light','Terang'],['dark','Gelap']])}
    ${deret('adegan','Gambar bergerak',mati?'0':'1',[['1','Tampilkan'],['0','Sembunyikan']])}
    ${pilih('um-awal','Halaman pertama setelah masuk',[['','Menu paling atas',!baca('awal')],...halAwal().map(([k,t])=>[k,t,k===baca('awal')])])}
    ${pilih('um-diam','Keluar otomatis kalau tidak dipakai',[['','Tidak pernah'],['15','Setelah 15 menit'],['30','Setelah 30 menit'],['60','Setelah 1 jam'],['240','Setelah 4 jam']].map(([k,t])=>[k,t,k===baca('diam')]),'Berguna untuk komputer yang dipakai bergantian.')}
    </div><p class="mut umk">Pilihan bahasa mengganti tulisan di sistem. Nama barang, customer, akun, dan catatan tetap seperti yang diketik. Cetakan, faktur, dan file CSV tetap berbahasa Indonesia.</p></section>
  ${globalThis.hapusSimpanan?`<section><div class="kpala"><h2>Salinan data di perangkat ini</h2></div><p class="mut umk">Supaya cepat terbuka, data terakhir disimpan terkunci di browser ini. Hapus kalau komputernya tidak dipakai lagi, atau kalau data yang tampil terasa tidak benar. Data di Google Sheets tidak ikut terhapus.</p>${hapus?`<p class="umy"><span>Hapus salinannya dan ambil ulang dari Google Sheets?</span>${btn('um-hapus','Ya, hapus','u')}${btn('um-batal','Batal')}</p>`:btn('um-tanya','Hapus salinan data')}</section>`:''}`},
  ganti(t){if(t.id==='um-awal'){tulis('awal',t.value);pesan('Tersimpan.')}if(t.id==='um-diam'){tulis('diam',t.value);pesan('Tersimpan.')}}};
// ---- Pengaturan > Aturan Perusahaan, hanya Superadmin ----
if(panggil)halaman.aturan={judul:'Aturan Perusahaan',siap:()=>true,tampil(){return `<section>
    <div class="grid">${pilih('um-bpt','Bahasa untuk akun yang belum memilih',[['id','Indonesia'],['en','English']].map(([k,t])=>[k,t,k===(F?.bahasa??pt.bahasa)]))}</div>
    <h3 class="umj">Pengeluaran barang terjual</h3><div class="grid">${[['mp','Pesanan Marketplace'],['so','Pesanan Non Marketplace']].map(([k,t])=>pilih('um-sp-'+k,t,[['1','Lewat penyiapan dan packing'],['0','Langsung di Barang Keluar']].map(([v,n])=>[v,n,v===String(F?.['siap.'+k]??pt.siap[k])]))).join('')}</div><p class="mut umk">Kalau langsung, pesanan yang masuk bisa dicatat di Barang Keluar (Terjual) tanpa kode penyiapan. Menu Penyiapan Pesanan dan Packing disembunyikan kalau keduanya langsung.</p>
    ${KOLOM.map(([j,l,k])=>`<h3 class="umj">${j}</h3><div class="grid umg">${l.map(([k,t,s])=>`<div class="f"><label for="um-${k}">${t}</label><span class="gab"><input id="um-${k}" data-um="${k}" inputmode="decimal" maxlength="6" autocomplete="off" value="${esc(F?.[k]??teks(ambil(k)))}"><span>${s}</span></span></div>`).join('')}</div><p class="mut umk">${k}</p>`).join('')}
    <div class="dkk"><p class="salah" id="um-s" role="alert">${esc(galat)}</p><span class="mut" id="um-ub">${ubah?'Ada perubahan yang belum disimpan.':''}</span>${btn('um-asal','Kembalikan ke bawaan')}${btn('um-simpan',sibuk?'Menyimpan…':'Simpan','u',sibuk?'disabled':'')}</div></section>`},
  input(t){const k=t.dataset.um||(t.id==='um-bpt'?'bahasa':t.id.startsWith('um-sp-')?'siap.'+t.id.slice(6):'');if(!k)return;(F??={})[k]=t.value;ubah=true;$('um-ub').textContent='Ada perubahan yang belum disimpan.'}};
aksi['um-bahasa']=b=>{if(b.dataset.k===ERP.bahasa.kini())return;if(st.sibuk)return pesan('Tunggu sebentar, perubahan terakhir masih disimpan.');if(ubah)return pesan('Simpan dulu perubahan di Aturan Perusahaan.');ERP.bahasa.pasang(b.dataset.k)};
aksi['um-tema']=b=>{tulis('tema',b.dataset.k);ERP.bahasa.tema(b.dataset.k);render()};
aksi['um-adegan']=b=>{tulis('adegan',b.dataset.k==='0'?'0':'1');render()};
aksi['um-asal']=()=>{F={bahasa:AWAL.bahasa,'siap.mp':'1','siap.so':'1'};for(const[,l]of KOLOM)for(const[k]of l)F[k]=teks(k.split('.').reduce((o,x)=>o[x],AWAL));ubah=true;galat='';render()};
aksi['um-tanya']=()=>{hapus=true;render()};aksi['um-batal']=()=>{hapus=false;render()};
aksi['um-hapus']=async()=>{if(st.sibuk)return pesan('Tunggu sebentar, perubahan terakhir masih disimpan.');try{await hapusSimpanan();location.reload()}catch{pesan('Salinan data tidak bisa dihapus. Coba lagi.')}};
aksi['um-simpan']=async()=>{if(sibuk)return;const x=structuredClone(pt);if(F?.bahasa)x.bahasa=F.bahasa;for(const k of['mp','so'])if(F?.['siap.'+k]!==undefined)x.siap[k]=+F['siap.'+k];galat='';
  for(const[,l]of KOLOM)for(const[k,t,,a,z,koma]of l){if(F?.[k]===undefined)continue;const s=F[k].trim(),n=(koma?/^\d+([.,]\d{1,2})?$/:/^\d+$/).test(s)?+s.replace(',','.'):NaN;if(!(n>=a&&n<=z)){galat=`${t} harus angka ${a} sampai ${N(z)}.`;render();$('um-'+k).focus();return}const p=k.split('.');p[1]?x[p[0]][p[1]]=n:x[k]=n}
  sibuk=true;render();try{terima(await panggil('simpanUmum',JSON.stringify(x)));st.versi++;pesan('Aturan perusahaan tersimpan.')}catch(e){galat=e?.pesan||'Tidak tersimpan. Periksa koneksi.'}finally{sibuk=false;render()}};
// keluar otomatis; waktunya dihitung dari sentuhan atau ketikan terakhir, termasuk setelah komputer tidur
let akhir=Date.now();const hidup=()=>{if(!lewat())akhir=Date.now()}, lewat=()=>{const m=+baca('diam');return m>0&&!st.posKunci&&!!globalThis.tokenAkun&&Date.now()-akhir>m*60000};
const periksa=()=>{if(lewat()&&!st.sibuk)aksi['keluar-akun']?.()};
for(const e of['pointerdown','keydown','wheel','touchstart'])addEventListener(e,hidup,{passive:true,capture:true});
setInterval(periksa,20000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)periksa()});
}
