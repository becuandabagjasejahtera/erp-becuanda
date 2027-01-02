// Dua pembatas yang berlaku di semua menu: Kunci Periode, dan tingkat hak akses setiap menu (lihat saja, catat baru saja, lihat dan ubah).
// Yang menolak tetap server (kunciP_ dan jalankan_ di Code.gs). Di sini tombolnya disembunyikan dan tanggalnya diperiksa lebih dulu supaya jelas.
{
const{$,esc,N,btn,halaman,aksi,form,st,render,pesan,bukaForm,tutup,panggil}=ERP,{tgl,kini,d,kepala}=ERP.gudang;
// ---- tingkat hak akses ----
// [menu yang dibutuhkan, tombol mencatat baru, tombol mengubah atau membatalkan]. Satu tombol cukup dibolehkan oleh salah satu menunya.
const mp='marketplace',T=[
 ['coa','coa-tambah coa-kbaru cf-tambah impor:coa','coa-ubah coa-aktif coa-hapus cf-ubah cf-hapus'],['proses','','pr-tambah pr-ubah pr-hapus pr-geser pr-letak'],
 ['produk','pd-tambah pd-salin impor:produk','pd-ubah pd-hapus pd-hapus-induk pd-induk pd-atur pd-opsi-ok'],['customer','cs-tambah impor:customer','cs-ubah cs-hapus'],['vendor','vn-tambah impor:vendor','vn-ubah vn-hapus'],
 ['material','mt-tambah mt-mirip impor:material','mt-ubah mt-hapus mt-barang'],['pr','pr2-tambah pr2-salin kb2-pr hb-pr','pr2-ubah pr2-hapus pr2-ke'],['po','po-tambah po-dari','po-ubah po-batal po-ke po-samakan'],
 [mp,'mp-impor mp-tambah','mp-ubah mp-cocok'],[mp+' so','al-buat','al-batal al-serah'],['siapkan','al-simpan al-setuju',''],['packing','al-terima al-kemas','al-kembali'],
 [mp+' keluar packing','mp-scan mp-titip mp-keluar al-scan al-keluar bk-so',''],['so piutang so-produksi','so-tambah so-mirip hb-pesan','so-ubah so-batal so-aktif so-pindah so-selesai so-samakan tg-tempo'],
 ['masuk','bm-tambah bm-dari','bm-batal bm-aktif'],['keluar keluar-produksi marketplace packing','bk-tambah kb2-ambil','bk-batal bk-aktif'],['retur batal-retur','rt-tambah rt-dari','rt-batal rt-aktif rt-kembali'],['batal-retur retur','br-terima br-susul','br-tutup br-buka br-urung'],
 ['kas uang-muka','kb-tambah kb-mirip kb-awal kb-impor kb-lanjut um-tambah um-dari um-kembali tg-bayar','kb-ubah kb-batal kb-aktif um-hub'],['settle','se-impor','se-alih'],['manual','jm-tambah jm-mirip','jm-ubah jm-batal jm-aktif'],
 ['struktur','','sp-tambah sp-ubah sp-salin sp-hapus'],['produksi','lp-tambah lp-mulai lp-dari','lp-selesai lp-ubah lp-batal lp-aktif'],['kirim','kg-tambah kg-dari','kg-batal kg-aktif'],['karyawan produksi','','kr-tambah kr-ubah kr-aktif kr-hapus'],['karyawan absensi','','kr-hp kr-hpputus'],
 ['absensi','','ab-isi ab-ubah ab-hapus ab-penuh ab-putus ab-lb ab-lbsemua ab-lbtolak ij-isi ij-putus impor:absensi'],['atur-sdm','','sd-atur sd-lokasi sd-jadwal sd-libur sd-hapusl sd-hapusj sd-hapusb'],['kasbon','kb2-tambah kb2-bayar','kb2-cicil kb2-batal'],['data-gaji','','gj-pokok dg-ubah dg-hapus'],['penggajian','','gj-buat gj-ubah gj-bayar gj-ke gj-kembali'],
 ['aset','poa-tambah','poa-ubah poa-batal poa-ke poa-terima poa-buka as-ubah'],['gudang','','gd-tambah gd-ubah gd-aktif gd-hapus'],['pindah','pg-kirim pg-terima','pg-batal pg-sisa'],['opname','op-tambah op-lanjut op-siap','op-akhir op-batal op-grup op-ulang']];
// menu yang bisa dipakai menyimpan, dan di antaranya yang masuk akal dibatasi mencatat baru saja
T.push(['cair','pj-tambah pj-mirip','pj-ubah pj-batal pj-ke pj-cairkan pj-urung'],['kas','bkt-tambah','bkt-hapus']);
const TULIS=new Set(T.flatMap(x=>x[0].split(' '))),CATAT=new Set(T.filter(x=>x[1]).flatMap(x=>x[0].split(' ')));CATAT.delete('siapkan');CATAT.delete('karyawan');CATAT.delete('piutang');
const TINGKAT=k=>TULIS.has(k)?[['','Lihat dan ubah'],...(CATAT.has(k)?[['catat','Lihat dan catat baru']]:[]),['lihat','Lihat saja']]:null;
let A=null;
function pasang(akun){A=akun.semua?null:akun.akses||null;document.getElementById('akses-css')?.remove();if(!A)return;
  const bisa=(m,ubah)=>m.split(' ').some(k=>akun.menu.includes(k)&&A[k]!=='lihat'&&!(ubah&&A[k]==='catat')),pilih=s=>{const[a,k]=s.split(':');return`[data-a="${a}"]${k?`[data-k="${k}"]`:''}`},L=[];
  for(const[m,baru,ubah]of T){if(baru&&!bisa(m))L.push(...baru.split(' '));if(ubah&&!bisa(m,1))L.push(...ubah.split(' '))}
  const c=document.createElement('style');c.id='akses-css';c.textContent=L.length?L.map(pilih).join(',')+'{display:none!important}':'';document.head.append(c)}
// ---- kunci periode ----
let K={t:''},muat=false;const KF=new Set(['kas','keluar','retur','masuk','manual','produksi','kirim','pindah','pindahterima','opname','kasbon','gajiby','batalterima','bataltutup','poaterima','cairbayar']);
const ambil=async()=>{if(!panggil)return;try{K=JSON.parse(await panggil('muatKunci'));halaman.kunci.gagal=''}catch(e){if(st.semua)halaman.kunci.gagal=/tidak dikenal/.test(e?.pesan||'')?'Server PT ini belum diperbarui.':e?.pesan||'Periksa koneksi.'}finally{muat=true;if(location.hash==='#kunci')render()}};
ERP.akses={TINGKAT,pasang,ambil,get kunci(){return K.t||''},tingkat:k=>A?.[k]||'',
  tanggal(F){const i=KF.has(F.k)&&$('i-tgl');return i&&K.t&&i.value&&i.value<=K.t?`Tanggal ${tgl(i.value)} ada di periode yang sudah dikunci, sampai ${tgl(K.t)}. Pakai tanggal setelah itu, atau minta Superadmin membuka kuncinya.`:''}};
if(panggil){
const akhirBln=(y,b)=>new Date(Date.UTC(y,b,0)).toISOString().slice(0,10),geser=(t,n)=>new Date(Date.parse(t+'T00:00:00Z')+n*864e5).toISOString().slice(0,10);
// akhir bulan yang sudah lewat, yang terbaru lebih dulu
const bulan=()=>{const[y,b]=kini().split('-').map(Number),l=[];for(let i=1;i<=3;i++)l.push(akhirBln(y,b-i));return l}, nmBln=t=>new Date(t+'T00:00:00Z').toLocaleDateString(ERP.bahasa.kini()==='en'?'en-GB':'id-ID',{month:'long',year:'numeric',timeZone:'UTC'});
halaman.kunci={judul:'Kunci Periode',siap:()=>muat,muat:ambil,tampil(){const B=bulan().filter(t=>t>(K.t||'')),r=K.r||[];return `<section>
    <div class="kpala"><h2>${K.t?`Terkunci sampai ${tgl(K.t)}`:'Belum ada periode yang dikunci'}</h2></div>
    <p class="mut umk">${K.t?`Transaksi bertanggal ${tgl(K.t)} dan sebelumnya tidak bisa ditambah, diubah, atau dibatalkan oleh siapa pun, termasuk Superadmin. Transaksi mulai ${tgl(geser(K.t,1))} tetap seperti biasa.`:'Setelah dikunci, transaksi sampai tanggal itu tidak bisa ditambah, diubah, atau dibatalkan oleh siapa pun, jadi laporannya tidak berubah lagi.'}</p>
    <div class="aksi">${B.map((t,i)=>btn('kp-kunci',`Kunci sampai akhir ${nmBln(t)}`,i?'':'u',`data-k="${t}"`)).join('')}${btn('kp-kunci','Pilih tanggal lain','','data-k=""')}${K.t?btn('kp-buka','Buka kunci'):''}</div>
    <p class="mut umk">Yang ikut terkunci: Kas & Bank, Jurnal Manual, Settlement, Barang Masuk, Barang Keluar, Retur, Pindah Gudang, Stock Opname, Produksi, Aset, Kasbon, dan Gaji. Pesanan, PR, PO, dan Master Data tidak dikunci.</p></section>
    <section><div class="kpala"><h2>Riwayat kunci</h2></div>${r.length?`<div class="scroll"><table class="stack"><thead><tr><th>Waktu</th><th>Oleh</th><th>Tindakan</th><th>Terkunci sampai</th><th>Alasan</th></tr></thead><tbody>${r.map(x=>`<tr><td data-l="Waktu">${esc(x[0])}</td><td data-l="Oleh">${esc(x[1])}</td><td data-l="Tindakan">${ERP.pill(x[2],x[2]==='Dibuka'?'kuning':'hijau')}</td><td data-l="Terkunci sampai">${x[4]?tgl(x[4]):'Tidak ada'}${x[3]?`<small class="mut str">Sebelumnya ${tgl(x[3])}</small>`:''}</td><td data-l="Alasan">${esc(x[5])}</td></tr>`).join('')}</tbody></table></div>`:'<p class="kosong">Belum pernah dikunci.</p>'}</section>`}};
aksi['kp-kunci']=b=>bukaForm('kunciper',{t:b.dataset.k});aksi['kp-buka']=()=>bukaForm('kunciper',{buka:true});
const kirim=async(t,ket,ok)=>{K=JSON.parse(await panggil('simpanKunci',{t,ket,cek:K.t||''}));tutup();pesan(ok);render()};
form.kunciper={isi(F){const kmr=geser(kini(),-1),sb=K.t&&akhirBln(+K.t.slice(0,4),+K.t.slice(5,7)-1);return `${kepala(F.buka?'Buka kunci periode':'Kunci periode')}${F.buka?`<p class="mut">Sekarang terkunci sampai ${tgl(K.t)}. Setelah diperbaiki, jangan lupa dikunci lagi.</p><label class="f">Terkunci sampai<input type="date" id="i-tgl" value="${sb}" max="${kmr}"></label><p class="mut">Kosongkan tanggalnya kalau semua periode mau dibuka.</p>`:F.t?`<p>Semua transaksi sampai <b>${tgl(F.t)}</b> tidak bisa ditambah, diubah, atau dibatalkan lagi. Pastikan datanya sudah lengkap.</p>`:`<label class="f">Terkunci sampai<input type="date" id="i-tgl" value="${kmr}" max="${kmr}"></label>`}<label class="f">${F.buka?'Alasan':'Catatan, boleh kosong'}<input id="i-ket" maxlength="200" autocomplete="off" placeholder="${F.buka?'Contoh: ada nota November yang belum masuk':''}"></label><p class="salah" id="salah" role="alert"></p><div class="kaki">${btn('tutup','Batal')}<button type="submit" class="u" id="simpan">${F.buka?'Buka kunci':'Kunci'}</button></div>`},
  async simpan(F){const s=$('salah'),t=F.t||$('i-tgl').value,ket=$('i-ket').value.trim();s.textContent='';if(!F.buka&&!t)return s.textContent='Isi tanggalnya.';if(t>=kini())return s.textContent='Periode yang dikunci harus sudah lewat.';if(F.buka&&t>=K.t)return s.textContent='Tanggalnya harus sebelum kunci yang sekarang.';if(!F.buka&&K.t&&t<=K.t)return s.textContent='Tanggalnya harus setelah kunci yang sekarang.';if(F.buka&&!ket)return s.textContent='Isi alasan membuka kuncinya.';
    try{await kirim(t,ket,F.buka?'Kunci periode dibuka.':`Terkunci sampai ${tgl(t)}.`)}catch(e){s.textContent=e?.pesan||'Tidak tersimpan. Periksa koneksi.'}}};
}
}
