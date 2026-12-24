// Ambil dari Daftar HET: daftar harga puluhan ribu part di file sendiri (Link Data baris "Daftar HET"). Hanya yang dipilih yang masuk Database Produk,
// jadi ERP dan kasir tetap ringan. Tombolnya hanya muncul di PT yang punya file itu.
{
const{$,esc,N,ik,btn,aksi,form,st,bisa,bukaForm,tutup}=ERP;
const kosong='<p class="mut">Ketik kode part, nama, atau jenis motor. Beberapa kata boleh, misalnya <b>brake vario</b>. Nama part di daftar ini memakai bahasa Inggris.</p>';
let jeda,urut=0;
const tombol=F=>{const n=Object.keys(F.pilih).length,b=$('simpan');b.textContent=n?`Tambahkan ${N(n)} part`:'Tambahkan';b.disabled=!n};
function gambar(F){const w=$('ht-hasil');if(!w)return;const r=F.hasil;
  w.innerHTML=F.galat?`<p class="salah">${esc(F.galat)}</p>`:F.sibuk?'<p class="mut" role="status">Mencari…</p>':!r?kosong:!r.l.length?'<p class="kosong">Tidak ada part yang cocok.</p>':
  `<p class="mut">${r.n>r.l.length?`Menampilkan ${N(r.l.length)} dari ${N(r.n)} part. Tambahkan kata supaya lebih sempit.`:`${N(r.n)} part ditemukan.`}</p><div class="scroll"><table class="het"><thead><tr><th></th><th>Kode</th><th>Nama part</th><th>Motor</th><th class="r">HET</th><th class="r">Harga beli</th></tr></thead><tbody>${r.l.map(([k,n,h,b,m],i)=>{const ada=ERP.produkAda(k);return `<tr class="${ada?'batal':''}"><td><input type="checkbox" id="ht-${i}" data-ht="${i}" ${ada?'disabled':''} ${F.pilih[k]?'checked':''} aria-label="Pilih ${esc(n)}"></td><td class="tg"><label for="ht-${i}">${esc(k)}</label></td><td><label for="ht-${i}"><b>${esc(n)}</b><small class="htm">${esc(m)}</small></label>${ada?' <small class="mut">sudah ada</small>':''}</td><td>${esc(m)}</td><td class="r">${N(h)}</td><td class="r">${N(b)}</td></tr>`}).join('')}</tbody></table></div>`}
async function cari(F){const q=$('ht-q')?.value.trim()||'',u=++urut;F.galat='';if(q.replace(/[^a-z0-9]/gi,'').length<2){F.hasil=null;F.sibuk=false;return gambar(F)}F.sibuk=true;gambar(F);
  try{const r=JSON.parse(await ERP.panggil('muatHet',q));if(u!==urut||st.F!==F)return;F.hasil=r}catch(e){if(u!==urut||st.F!==F)return;F.galat=e?.pesan||'Tidak bisa mencari. Periksa koneksi.'}F.sibuk=false;gambar(F)}
aksi['pd-het']=()=>{if(bisa())bukaForm('het',{pilih:{}})};
form.het={isi:F=>`<div class="kepala"><h2 id="dj">Ambil dari Daftar HET</h2><button type="button" class="bulat" data-a="tutup" aria-label="Tutup">×</button></div>
  <input id="ht-q" type="search" placeholder="Cari kode part, nama, atau motor" aria-label="Cari di Daftar HET" autocomplete="off">
  <div id="ht-hasil" aria-live="polite"></div><p class="mut ket">Harga jual dan harga marketplace diisi HET, HPP diisi harga beli. Semuanya bisa diubah lagi di Database Produk.</p>
  <p class="salah" id="salah" role="alert"></p><div class="kaki">${btn('tutup','Batal')}<button type="submit" class="u" id="simpan" disabled>Tambahkan</button></div>`,
  hidup(F){F.pilih??={};F.sibuk=false;gambar(F);tombol(F);const i=$('ht-q');i.focus();i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(jeda);cari(F)}}},
  input(t,F){if(t.id==='ht-q'){clearTimeout(jeda);jeda=setTimeout(()=>st.F===F&&cari(F),600)}else if(t.dataset.ht!==undefined){const x=F.hasil.l[+t.dataset.ht];t.checked?F.pilih[x[0]]=x:delete F.pilih[x[0]];tombol(F)}},
  async simpan(F){const l=Object.values(F.pilih);if(!l.length)return $('salah').textContent='Centang part yang mau ditambahkan.';if(await ERP.tambahDariHet(l))tutup()}};
}
