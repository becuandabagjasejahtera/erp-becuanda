// Master Data > Proses Produksi. Sumber daftar proses untuk Database Produk dan Harga Makloon.
// No proses: 1, 2, 3 untuk tahap utama, 4_01, 4_02 untuk bagian dari tahap 4.
{
const{$,esc,N,nk,plus,btn,halaman,aksi,form,st,render,bisa,simpan,bukaForm,tutup}=ERP;
const DOK='master/proses', MAKS=26, POLA=/^[1-9]\d?(_\d{2})?$/;
let A=null, S;
const utama=k=>k.split('_')[0], anak=k=>+(k.split('_')[1]||0), dua=n=>String(n).padStart(2,'0'), penuh=p=>`${p.kode}_${p.nama}`;
const urut=(a,b)=>utama(a.kode)-utama(b.kode)||anak(a.kode)-anak(b.kode);
function data(){const m=new Map(A.proses.map(x=>[x.id||'x'+x.kode,x]));for(const[k,v]of Object.entries(st.doc[DOK]?.isi?.proses||{}))v.hapus?m.delete(k):m.set(k,{...(m.get(k)||{}),...v});
  const l=[...m].map(([id,p])=>({...p,id})).sort(urut);return{l,T:tahap(l)}}
// kelompokkan per tahap utama; nama tahap = kata depan yang sama, misalnya Finishing
function tahap(l){const T=[];for(const p of l){const u=utama(p.kode);if(T.at(-1)?.u!==u)T.push({u,l:[]});T.at(-1).l.push(p)}
  for(const t of T){const k=t.l.map(p=>p.nama.split(' ')),s=[];if(t.l.length>1)for(let i=0;i<k[0].length&&k.every(x=>x[i]===k[0][i]);i++)s.push(k[0][i]);t.nama=t.l.find(p=>!anak(p.kode))?.nama||s.join(' ')||(t.l.length>1?'Tahap '+t.u:t.l[0].nama)}
  return T}
ERP.tahapProses=daftar=>tahap(daftar.map(x=>{const m=/^(\d+(?:_\d{2})?)_(.*)$/.exec(x)||[0,'0',x];return{kode:m[1],nama:m[2],penuh:x}}));
const pakai=p=>halaman.produk?.pakaiProses?.(penuh(p))||0;
const panah=(id,ke,mati,nama)=>`<button type="button" class="gs" id="gs-${id}-${ke}" data-a="pr-geser" data-k="${id}" data-ke="${ke}" ${mati?'disabled':''} aria-label="${ke<0?'Naikkan':'Turunkan'} ${esc(nama)}">${ke<0?'↑':'↓'}</button>`;
halaman.proses={judul:'Proses Produksi',dok:DOK,siap:()=>!!A,daftar:()=>A?data().l.map(penuh):null,
  async muat(){const r=await fetch('data/proses.json');if(!r.ok)throw 0;A=await r.json()},
  tampil(){S=data();
    const br=(p,d,t,i)=>{const n=pakai(p);return `<tr class="s"><td><div class="n" style="--d:${d}"><span class="kd nop">${esc(p.kode)}</span><b>${esc(p.nama)}</b></div></td><td class="sm mut">${esc(penuh(p))}</td><td class="r sm">${n?N(n)+' produk':'–'}</td><td class="kn">${d?panah(p.id,-1,!i,p.nama)+panah(p.id,1,i===t.l.length-1,p.nama):panah('t'+t.u,-1,t===S.T[0],p.nama)+panah('t'+t.u,1,t===S.T.at(-1),p.nama)}<button type="button" class="titik" data-a="titik" aria-label="Aksi ${esc(p.nama)}">⋯</button><template>${btn('pr-ubah','Ubah','',`data-k="${p.id}"`)}${n?'':btn('pr-hapus','Hapus','bhy',`data-k="${p.id}"`)}</template></td></tr>`};
    const isi=S.T.map(t=>t.l.length===1&&!anak(t.l[0].kode)?br(t.l[0],0,t,0):`<tr class="hd2"><td><div class="n" style="--d:0"><span class="kd nop">${t.u}</span><b>${esc(t.nama)}</b></div></td><td class="sm mut">${N(t.l.length)} bagian</td><td class="sm"></td><td class="kn">${btn('pr-tambah',plus('').trim(),'bulat',`data-u="${t.u}" aria-label="Tambah bagian ${esc(t.nama)}" title="Tambah bagian ${esc(t.nama)}"`)}${panah('t'+t.u,-1,t===S.T[0],t.nama)}${panah('t'+t.u,1,t===S.T.at(-1),t.nama)}<span class="titik"></span></td></tr>`+t.l.map((p,i)=>br(p,1,t,i)).join('')).join('');
    return `<div class="aksi">${btn('pr-tambah',plus('Proses'),'u')}<p class="mut">Urutan di sini menjadi pilihan proses di Database Produk dan Harga Makloon.</p></div>
    <section><div class="kpala"><h2>Daftar proses<span class="jm">${N(S.l.length)}</span></h2></div>${S.l.length?`<div class="scroll"><table class="pohon proses"><thead><tr><th>No dan nama proses</th><th>Nama lengkap</th><th class="r">Dipakai</th><th></th></tr></thead><tbody>${isi}</tbody></table></div>`:'<p class="kosong">Belum ada proses. Klik tombol Proses untuk menambah, misalnya Cutting.</p>'}</section>`}};
// ubah = [[kode sekarang, isi baru]]. Id dicari saat disimpan, karena bisa berubah setelah penyimpanan sebelumnya.
const tulis=(ubah,ok,undo)=>{const l=data().l,isi={};for(const[k,x]of ubah){const p=l.find(p=>p.kode===k);let id=p?.id||'x'+x.kode;if(!p&&(l.some(q=>q.id===id)||isi[id]))id+='n'+Date.now().toString(36);if(p||!x.hapus)isi[id]=x.hapus?{hapus:true,cek:p.nama}:{kode:x.kode,nama:x.nama,hapus:false,buat:!p,...(p?{cek:p.nama}:{})}}return simpan(DOK,{proses:isi},ok,undo)};
const ambil=id=>S.l.find(p=>p.id===id);
aksi['pr-geser']=async b=>{if(!bisa())return;const k=b.dataset.k,ke=+b.dataset.ke,ubah=[];
  if(k[0]==='t'){const i=S.T.findIndex(t=>'t'+t.u===k),a=S.T[i],c=S.T[i+ke];if(!c)return;for(const[t,u]of[[a,c.u],[c,a.u]])for(const p of t.l)ubah.push([p.kode,{kode:p.kode.replace(/^\d+/,u),nama:p.nama}])}
  else{const p=ambil(k),t=S.T.find(t=>t.l.includes(p)),q=t.l[t.l.indexOf(p)+ke];if(!q)return;ubah.push([p.kode,{kode:q.kode,nama:p.nama}],[q.kode,{kode:p.kode,nama:q.nama}])}
  document.querySelectorAll('.gs').forEach(x=>x.disabled=true);const balik=ubah.map(([k,x])=>[x.kode,{kode:k,nama:x.nama}]);if(!await tulis(ubah,'Urutan diubah.',()=>tulis(balik,'Urutan dikembalikan.')))render()};
aksi['pr-hapus']=b=>{if(!bisa())return;const p=ambil(b.dataset.k);tulis([[p.kode,{hapus:true}]],`${p.nama} dihapus.`,()=>tulis([['',{kode:p.kode,nama:p.nama}]],'Proses dikembalikan.'))};
const baru=u=>u?`${u}_${dua(Math.max(0,...(S.T.find(t=>t.u===u)?.l||[]).map(p=>anak(p.kode)))+1)}`:String(Math.max(0,...S.T.map(t=>+t.u))+1);
aksi['pr-tambah']=b=>{if(bisa())bukaForm('proses',{u:b.dataset.u||''})};aksi['pr-ubah']=b=>{if(bisa())bukaForm('proses',{id:b.dataset.k})};
aksi['pr-letak']=b=>{const F=st.F,n=$('i-nama').value,lama=S.T.find(t=>t.u===F.u);F.u=b.dataset.u;$('i-kode').value=baru(F.u);const t=S.T.find(t=>t.u===F.u);let x=n;if(lama&&x.startsWith(lama.nama+' '))x=x.slice(lama.nama.length+1);if(t&&!x.startsWith(t.nama))x=t.nama+' '+x;$('i-nama').value=x;form.proses.hidup();$('i-nama').focus()};
form.proses={
  isi(F){const p=F.id?ambil(F.id):{kode:baru(F.u),nama:F.u?S.T.find(t=>t.u===F.u).nama+' ':''},f=(l,x)=>`<label class="f">${l}${x}</label>`;
    return `<div class="kepala"><h2 id="dj">${F.id?'Ubah proses':'Proses baru'}</h2><button type="button" class="bulat" data-a="tutup" aria-label="Tutup">×</button></div>
    ${F.id?'':`<div class="f langkah" role="group" aria-label="Letak"><span>Letak</span><div class="chips" id="letak"><button type="button" data-a="pr-letak" data-u="">Tahap baru</button>${S.T.map(t=>`<button type="button" data-a="pr-letak" data-u="${t.u}">Bagian dari ${t.u}. ${esc(t.nama)}</button>`).join('')}</div></div>`}
    <div class="grid kdnm">${f('No',`<input id="i-kode" value="${esc(p.kode)}" autocomplete="off">`)}${f('Nama proses',`<input id="i-nama" value="${esc(p.nama)}" autocomplete="off">`)}</div><p class="lengkap">Nama lengkap<b id="lk"></b></p>
    ${F.id&&pakai(p)?`<p class="mut ket">Dipakai ${N(pakai(p))} produk. Kalau nama atau nomornya diubah, produk itu ikut diperbarui.</p>`:''}<p class="salah" id="salah" role="alert"></p><div class="kaki">${F.id?'':'<button type="submit" value="lagi">Simpan &amp; tambah lagi</button>'}<button type="submit" class="u" id="simpan">Simpan</button></div>`},
  hidup(){const F=st.F;$('lk').textContent=($('i-kode').value.trim()||'…')+'_'+($('i-nama').value.trim()||'…');$('letak')?.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.u===(F.u||'')))},
  input(){this.hidup()},
  async simpan(F,lagi){const kode=$('i-kode').value.trim(),nama=$('i-nama').value.trim().replace(/\s+/g,' '),salah=t=>{$('salah').textContent=t},l=S.l.filter(p=>p.id!==F.id);salah('');
    if(!POLA.test(kode))return salah('No harus seperti 4 untuk tahap utama, atau 4_01 untuk bagiannya.');if(!nama)return salah('Isi nama proses.');if(nama.length>60)return salah('Nama proses terlalu panjang.');
    const k=l.find(p=>p.kode===kode),n=l.find(p=>nk(p.nama)===nk(nama));if(k)return salah(`No ${kode} sudah dipakai ${k.nama}. Pakai tombol panah di daftar untuk menukar urutan.`);if(n)return salah(`Nama ini sudah ada di No ${n.kode}.`);
    if(!F.id&&l.length>=MAKS)return salah(`Maksimal ${MAKS} proses, sesuai jumlah kolom di sheet Database Produk.`);
    const p=F.id&&ambil(F.id);if(!await tulis([[p?p.kode:'',{kode,nama}]],p?'Perubahan tersimpan.':`${nama} tersimpan.`,()=>p?tulis([[kode,{kode:p.kode,nama:p.nama}]],'Dikembalikan seperti semula.'):tulis([[kode,{hapus:true}]],'Proses baru dibatalkan.')))return;
    const u=F.u;tutup();render();if(lagi){S=data();bukaForm('proses',{u:u&&S.T.some(t=>t.u===u)?u:''});const e=$('i-nama');e.focus();e.setSelectionRange(99,99)}}};
}
