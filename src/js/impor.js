// Import dari Excel/CSV. Bagian umum (baca file, pratinjau, simpan) dipakai semua Master Data;
// setiap halaman menyediakan ERP.impor[nama] = {judul, sheet, kolom, periksa(baris), simpan(hasil), template()}.
{
const{$,esc,N,ik,plus,btn,pill,aksi,form,st,pesan,bisa,bukaForm,tutup}=ERP;
ERP.impor={};
const LIB=['https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js','https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'];
let janji=null,H=null;                                  // H = hasil baca file yang sedang dibuka
const lib=()=>janji??=(async()=>{for(const src of LIB){if(globalThis.XLSX)break;await new Promise(r=>{const s=document.createElement('script');s.src=src;s.onload=s.onerror=r;document.head.append(s)})}if(!globalThis.XLSX){janji=null;throw Error('lib')}return XLSX})();
ERP.pustakaExcel=lib;
const rapi=s=>String(s??'').replace(/\s+/g,' ').trim(), kecil=s=>rapi(s).toLowerCase();
// cari baris judul: baris pertama yang memuat semua kolom wajib
function judul(R,wajib){for(let i=0;i<Math.min(R.length,30);i++){const b=R[i].map(kecil);if(wajib.every(w=>b.includes(kecil(w))))return i}return-1}
ERP.bacaTabel=(R,kolom,wajib,mulai=0)=>{const h=judul(R,wajib);if(h<0)return null;const b=R[h].map(kecil),ix={};for(const[k,n]of Object.entries(kolom)){const cari=(Array.isArray(n)?n:[n]).map(kecil);ix[k]=b.findIndex((x,i)=>i>=mulai&&cari.includes(x))}
  return{ix,baris:R.slice(h+1).map((r,i)=>({no:h+2+i,...Object.fromEntries(Object.entries(ix).map(([k,x])=>[k,x<0?'':typeof r[x]==='number'?r[x]:rapi(r[x])]))}))}};
async function baca(file){const def=ERP.impor[st.F.jenis];H={nama:file.name,muat:true};gambar();
  try{if(file.size>25e6)throw Error('File terlalu besar. Batasnya 25 MB.');if(!/\.(xlsx|xlsm|xls|csv|txt|tsv)$/i.test(file.name))throw Error('Pakai file Excel (.xlsx) atau CSV.');
    const X=await lib(),data=new Uint8Array(await file.arrayBuffer()),csv=/\.(csv|txt|tsv)$/i.test(file.name),op={type:'array',raw:true,codepage:65001};
    const nm=csv?null:X.read(data,{...op,bookSheets:true}).SheetNames,pilih=nm&&(nm.filter(n=>def.sheet.some(s=>kecil(s)===kecil(n)))[0]),wb=X.read(data,{...op,...(pilih?{sheets:[pilih]}:{})});
    let P=null,sh='';for(const n of pilih?[pilih]:wb.SheetNames){const ws=wb.Sheets[n];if(!ws?.['!ref'])continue;P=def.periksa(X.utils.sheet_to_json(ws,{header:1,raw:true,defval:'',blankrows:true}));if(P){sh=n;break}}
    if(!P)throw Error(`Judul kolom tidak ditemukan. Harus ada kolom ${def.wajib.map(x=>`“${x}”`).join(' dan ')}, seperti di sheet ${def.sheet[0]} file 01.`);
    H={nama:file.name,sheet:csv?'':sh,...P}}
  catch(e){H={nama:file.name,galat:e.message==='lib'?'Pembaca Excel gagal dimuat. Periksa koneksi internet lalu coba lagi.':/^(File|Pakai|Judul)/.test(e.message)?e.message:'File tidak bisa dibaca. Pastikan filenya tidak rusak atau terkunci kata sandi.'}}
  if(st.F?.k==='impor')gambar()}
const LBL={baru:['Baru','hijau'],ubah:['Berbeda','kuning'],sama:['Sudah ada','abu'],salah:['Bermasalah','merah']};
const n=t=>H.baris.filter(b=>b.status===t).length;
function gambar(){const w=$('hasil-impor'),F=st.F;if(!w||!F)return;const s=$('simpan');s.disabled=true;s.textContent='Import';
  if(!H){w.innerHTML='';return}if(H.muat){w.innerHTML=`<p class="kosong" role="status">Membaca ${esc(H.nama)}…</p>`;return}if(H.galat){w.innerHTML=`<p class="salah" role="alert">${esc(H.galat)}</p>`;return}
  const T=F.lihat2||(n('baru')?'baru':n('salah')?'salah':n('ubah')?'ubah':'sama'),l=H.baris.filter(b=>b.status===T),jm=n('baru')+(F.perbarui?n('ubah'):0),ex=F.cf!==false?H.ekstra?.length||0:0;
  w.innerHTML=`<p style="margin:14px 0 10px"><b>${esc(H.nama)}</b>${H.sheet?`, sheet ${esc(H.sheet)}`:''}${H.kosong?`. <span class="mut">${N(H.kosong)} baris kode tanpa nama dilewati.</span>`:''}</p>
  <div class="chips grup" role="group" aria-label="Hasil pemeriksaan">${Object.entries(LBL).map(([k,[t]])=>`<button type="button" data-a="impor-lihat" data-k="${k}" id="im-${k}" aria-pressed="${T===k}">${t}<small>${n(k)}</small></button>`).join('')}</div>
  <div class="scroll pratinjau" tabindex="0" role="region" aria-label="Pratinjau"><table><thead><tr><th>Baris</th><th>Kode</th><th>Nama</th><th>${T==='salah'?'Masalah':T==='ubah'?'Yang berbeda':'Keterangan'}</th></tr></thead><tbody>${l.slice(0,300).map(b=>`<tr><td class="tg">${b.no}</td><td style="white-space:nowrap">${esc(b.kode)}</td><td>${esc(b.nama)}</td><td>${b.ket.length?b.ket.map(esc).join('<br>'):'<span class="mut">–</span>'}</td></tr>`).join('')||'<tr><td colspan="4"><p class="kosong">Tidak ada.</p></td></tr>'}</tbody></table></div>
  ${n('ubah')?`<label class="f c" style="margin-top:14px"><input type="checkbox" id="im-perbarui" ${F.perbarui?'checked':''}>Perbarui juga ${N(n('ubah'))} data yang berbeda dengan isi file</label>`:''}
  ${H.ekstra?.length?`<label class="f c" style="margin-top:14px"><input type="checkbox" id="im-ekstra" ${F.cf!==false?'checked':''}>${esc(H.ekstraLabel)}</label>`:''}`;
  s.textContent=jm||ex?`Import ${N(jm+ex)} data`:'Tidak ada yang diimport';s.disabled=!(jm||ex)}
aksi.impor=b=>{if(!bisa())return;H=null;bukaForm('impor',{jenis:b.dataset.k})};
aksi['impor-lihat']=b=>{st.F.lihat2=b.dataset.k;const id=b.id;gambar();$(id)?.focus()};
aksi['impor-template']=async()=>{const d=ERP.impor[st.F.jenis];try{const X=await lib(),wb=X.utils.book_new();for(const[nama,R]of d.template()){const ws=X.utils.aoa_to_sheet(R);ws['!cols']=(R[2]||R[0]).map(x=>({wch:Math.max(10,String(x).length+3)}));X.utils.book_append_sheet(wb,ws,nama)}await st.dl.save({filename:d.file,data:X.write(wb,{type:'array',bookType:'xlsx'})});$('salah').textContent=''}catch(e){if(e?.code!=='declined')$('salah').textContent='Template tidak bisa diunduh di sini.'}};
form.impor={isi(F){const d=ERP.impor[F.jenis];return `<div class="kepala"><h2 id="dj">Import ${esc(d.judul)}</h2><button type="button" class="bulat" data-a="tutup" aria-label="Tutup">×</button></div>
  <label class="taruh" id="taruh">${ik('impor')}<b>Pilih file Excel atau CSV</b><span>atau seret filenya ke sini. ${esc(d.ket?.[0]||`Formatnya sama dengan sheet ${d.sheet[0]} di file 01.`)}</span><input type="file" id="berkas" accept=".xlsx,.xlsm,.xls,.csv,.tsv,.txt"></label>
  <p class="mut" style="margin-top:10px">${esc(d.ket?.[1]||`Dari Google Sheets: File, Download, Microsoft Excel (.xlsx). Seluruh file 01 boleh dipilih, yang dibaca hanya sheet ${d.sheet[0]}.`)}</p>${st.dl?btn('impor-template',ik('unduh')+'Unduh template','l'):''}
  <div id="hasil-impor"></div><p class="salah" id="salah" role="alert"></p><div class="kaki"><button type="button" data-a="tutup">Batal</button><button type="submit" class="u" id="simpan" disabled>Import</button></div>`},
  hidup(){const t=$('taruh');for(const e of['dragenter','dragover'])t.addEventListener(e,x=>{x.preventDefault();t.classList.add('atas')});t.addEventListener('dragleave',()=>t.classList.remove('atas'));t.addEventListener('drop',x=>{x.preventDefault();t.classList.remove('atas');const f=x.dataTransfer.files[0];if(f)baca(f)});gambar()},
  input(t,F){if(t.id==='berkas'&&t.files[0]){F.lihat2='';baca(t.files[0]);t.value=''}if(t.id==='im-perbarui'){F.perbarui=t.checked;gambar();$('im-perbarui').focus()}if(t.id==='im-ekstra'){F.cf=t.checked;gambar();$('im-ekstra').focus()}},
  async simpan(F){if(!H?.baris)return;const l=H.baris.filter(b=>b.status==='baru'||(F.perbarui&&b.status==='ubah')),ex=F.cf!==false?H.ekstra||[]:[];$('salah').textContent='';if(await ERP.impor[F.jenis].simpan(l,ex)){H=null;tutup();ERP.render()}}};
}
