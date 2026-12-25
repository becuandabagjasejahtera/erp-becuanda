// Faktur Penjualan di kertas struk (58 atau 80 mm). Susunannya sama untuk POS dan Pesanan Non Marketplace.
{
const{$,esc,N,ik,ikm,btn,aksi,form,st,pesan,bukaForm,panggil}=ERP;
const{Q,tgl,kini,kepala}=ERP.gudang, BL=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'], tgB=s=>{const[y,b,h]=s.split('-');return `${h} ${BL[b-1]} ${y}`};
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{}return null};
// baris: ['g'] logo, ['c',teks,tebal] di tengah, ['l',teks], ['p',kiri,kanan,tebal], ['-'] garis putus, [' '] jarak
const susun=(x,T)=>{const g=['-'],k=String(T.kaki||'').trim();return[T.logo&&['g'],['c',T.toko,1],...String(T.alamat||'').split('\n').filter(Boolean).map(s=>['c',s]),T.telp&&['c',T.telp],['c','|FAKTUR PENJUALAN|'],['c',x.nomor],x.ganti&&['c','Pengganti '+x.ganti],['c',tgB(x.tanggal)],g,['l',x.customer||'Umum'],g,['p','Nama Produk','Total Harga'],g,
  ...x.baris.flatMap(b=>[['l',b.nama],['p',`${Q(b.qty)} ${b.satuan||''} x ${N(b.harga)}`.replace(/  +/,' '),N(b.jumlah)]]),g,['p','Sub Total',N(x.sub)],x.diskon&&['p','Diskon',N(x.diskon)],x.ppn&&['p','PPN',N(x.ppn)],g,['p','Total',N(x.total),1],[' '],x.status&&['c',`|${x.status}|`,1],x.status==='BELUM LUNAS'&&x.tempo&&['p','Jatuh tempo',tgl(x.tempo)],
  ...(x.status==='BELUM LUNAS'?[g,...(x.um?[['p','Uang muka',N(x.um)]]:[]),['p','Kurang bayar',N(Math.max(0,x.total-(x.um||0))),1]]:x.status==='DIBATALKAN'?[]:[x.bayar&&['p',x.bayar,N(x.uang??x.total)],x.kembali&&['p','Kembali',N(x.kembali)]]),x.termasuk&&['c','Harga sudah termasuk PPN'],g,['p',x.kasir||'',x.waktu||''],k&&[' '],k&&['c',k.length>30?k:`--${k.toLocaleUpperCase('id')}--`]].filter(Boolean)};
const toko=async()=>{let k={};try{k=await ERP.cetak.ambilKop()||{}}catch{}const p=k.pos||{},ada=p.toko&&p.toko!=='BECUANDA';return{toko:ada?p.toko:k.nama||p.toko||'BECUANDA',alamat:p.alamat||k.alamat||'',telp:p.alamat?'':k.telp||'',kaki:p.kaki??'Terima kasih',kertas:p.kertas===80?80:58,logo:k.logo&&k.lw&&k.lh?k.logo:'',lw:k.lw,lh:k.lh}};
const ukLogo=(T,w)=>{const s=Math.min((w===58?36:48)/T.lw,24/T.lh);return[T.lw*s,T.lh*s]};
const css=w=>`.ctk>.fkt{width:${w}mm;max-width:100%}.fkt{width:${w}mm;padding:3mm;background:#fff;font:${w===58?'10.5px':'12.5px'}/1.45 "DejaVu Sans Mono",Consolas,Menlo,"Droid Sans Mono","Courier New",monospace;color:#000}.fkt div{display:flex;justify-content:space-between;gap:8px}.fkt div span:last-child{white-space:nowrap}.fkt p{margin:0;overflow-wrap:anywhere}.fkt .c{text-align:center}.fkt .b{font-weight:700}.fkt hr{border:0;border-top:1px dashed #000;margin:.5em 0}.fkt img{display:block;margin:0 auto 3mm}.fkt .j{height:1em}`;
const html=(x,T,w)=>`<div class="fkt">${susun(x,T).map(b=>b[0]==='g'?(([a,t])=>`<img src="${T.logo}" alt="" style="width:${a.toFixed(1)}mm;height:${t.toFixed(1)}mm">`)(ukLogo(T,w)):b[0]==='-'?'<hr>':b[0]===' '?'<p class="j"></p>':b[0]==='p'?`<div class="${b[3]?'b':''}"><span>${esc(b[1])}</span><span>${esc(b[2])}</span></div>`:`<p class="${b[0]} ${b[2]?'b':''}">${esc(b[1])}</p>`).join('')}</div>`;
// PDF: huruf Courier, lebar setiap huruf sama, jadi pemenggalan barisnya cukup menghitung huruf
const pecah=(s,n)=>{const o=[];let k='';for(let q of String(s).split(/\s+/).filter(Boolean)){while(q.length>n){if(k){o.push(k);k=''}o.push(q.slice(0,n));q=q.slice(n)}const c=k?k+' '+q:q;if(c.length>n){o.push(k);k=q}else k=c}if(k)o.push(k);return o};
function pdf(x,T,w){const n=w===58?34:44,L=3,R=w-3,z=(w-6)/n/.6/.352778,h=z*.352778*1.42,op=[];let y=3;const t=(s,X,b,al)=>op.push(['t',X,y,z,b,s,al,'#000000']);
  for(const b of susun(x,T)){if(b[0]==='g'){const[a,c]=ukLogo(T,w);op.push(['i',(w-a)/2,y,a,c]);y+=c+3}else if(b[0]===' ')y+=h;else{y+=h;if(b[0]==='-')t('-'.repeat(n),L,0,'l');else if(b[0]==='p')pecah(b[1],Math.max(8,n-b[2].length-1)).concat(b[1]?[]:['']).forEach((s,i)=>{if(i)y+=h;t(s,L,b[3],'l');if(!i)t(b[2],R,b[3],'r')});else pecah(b[1],n).forEach((s,i)=>{if(i)y+=h;t(s,b[0]==='c'?w/2:L,b[2],b[0])})}}
  return ERP.cetak.pdf([op],T,w,Math.ceil(y+5),true)}
const cetak=async(x,w)=>{const T=await toko();w??=T.kertas;ERP.cetak.cetakLepas({lebar:w,judul:x.nomor,css:css(w),html:html(x,T,w)})};
const unduh=async(x,w)=>{const T=await toko();w??=T.kertas;try{await st.dl.save({filename:`Faktur Penjualan ${x.nomor}.pdf`,data:pdf(x,T,w)});pesan(`PDF ${x.nomor} disimpan.`)}catch(e){if(e?.code!=='declined')pesan('PDF tidak bisa disimpan di sini.')}};
// Mengirim faktur sebagai file PDF lewat menu bagikan milik HP atau Windows (WhatsApp, email, dan lainnya).
// Kalau browsernya tidak bisa membagikan file, PDF-nya disimpan supaya bisa dilampirkan sendiri.
const kirim=async(x,w)=>{const T=await toko();w??=T.kertas;const n=`Faktur Penjualan ${x.nomor}.pdf`,g=new File([pdf(x,T,w)],n,{type:'application/pdf'});
  if(navigator.canShare?.({files:[g]}))try{return await navigator.share({files:[g]})}catch(e){if(e?.name==='AbortError')return;if(e?.name==='NotAllowedError')return pesan('File faktur sudah siap. Klik tombol kirimnya sekali lagi.')}
  try{await st.dl.save({filename:n,data:g});pesan('PDF faktur disimpan. Lampirkan file itu di WhatsApp.',()=>open('https://web.whatsapp.com/','_blank','noopener'),'Buka WhatsApp')}catch(e){if(e?.code!=='declined')pesan('Faktur tidak bisa dikirim dari browser ini.')}};
// ---- pratinjau faktur dari pesanan ----
const jam=()=>`${tgl(kini())} ${new Date().toTimeString().slice(0,5)}`, KET={'':'Tidak dicantumkan','BELUM LUNAS':'Belum lunas','LUNAS':'Lunas'};
aksi.faktur=b=>{const x=ERP.halaman.so.faktur(b.dataset.k);if(x)bukaForm('faktur',{x:{...x,kasir:st.saya||'',waktu:jam()}})};
form.faktur={isi(F){const x=F.x;return `${kepala(`Faktur ${x.nomor}`)}<div class="grid">${x.status==='DIBATALKAN'?'':`<label class="f">Status pembayaran<select id="i-fks">${Object.entries(KET).map(([k,t])=>`<option value="${k}" ${k===x.status?'selected':''}>${t}</option>`).join('')}</select></label><label class="f" id="fk-t">Jatuh tempo, boleh kosong<input type="date" id="i-fkt" value="${x.tempo||''}"></label>`}<label class="f">Lebar kertas<select id="i-fkw"><option value="58">58 mm</option><option value="80">80 mm</option></select></label></div><style>${css(80)}</style><div class="ctk" id="fk-p"><p class="mut" role="status">Menyiapkan pratinjau…</p></div><p class="salah" id="salah" role="alert"></p><div class="kaki">${btn('so-lihat','Lihat rincian','kiri',`data-k="${x.nomor}"`)}${st.dl?btn('fk-pdf',ik('unduh')+'PDF')+btn('fk-kirim',ikm('kirim')+'Kirim'):''}${btn('fk-cetak',ikm('cetak')+'Cetak','u')}</div>`},
  async hidup(F){this.tempo(F);const T=await toko();if(st.F!==F)return;F.T=T;F.w=+LS('erp-faktur-kertas')||(T.kertas===80?80:58);$('i-fkw').value=F.w;this.gambar(F)},
  tempo(F){if($('fk-t'))$('fk-t').hidden=F.x.status!=='BELUM LUNAS'},
  gambar(F){$('form').querySelector('style').textContent=css(F.w);$('fk-p').innerHTML=html(F.x,F.T,F.w)},
  input(t,F){if(t.id==='i-fks')F.x.status=t.value;if(t.id==='i-fkt')F.x.tempo=t.value;if(t.id==='i-fkw'){F.w=+t.value;LS('erp-faktur-kertas',t.value)}this.tempo(F);if(F.T)this.gambar(F)},async simpan(){aksi['fk-cetak']()}};
aksi['fk-cetak']=()=>{if(st.F?.T)cetak(st.F.x,st.F.w)};aksi['fk-pdf']=()=>{if(st.F?.T)unduh(st.F.x,st.F.w)};
aksi['fk-kirim']=()=>{if(st.F?.T)kirim(st.F.x,st.F.w)};
ERP.faktur={cetak,unduh,kirim,html,toko};
}
