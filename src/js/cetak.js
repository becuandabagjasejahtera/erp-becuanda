// Cetakan A4: Permintaan Pembelian, Pesanan Pembelian, dan Surat Jalan.
// Satu susunan dipakai untuk pratinjau di layar, printer, dan PDF, jadi hasilnya selalu sama.
{
const{$,esc,ik,ikm,btn,halaman,aksi,form,st,pesan,bukaForm,tutup,panggil}=ERP;
const W=210,H=297,L=16,R=194,DASAR=280,INK='#15171c',MUT='#5d6470',GRS='#cfd3da',LMB='#f1f3f6',HJ='#1d7a46',MR='#b3202b',PT=.352778;
const nq=new Intl.NumberFormat('id-ID',{maximumFractionDigits:3}),n2=new Intl.NumberFormat('id-ID',{maximumFractionDigits:2}),n0=new Intl.NumberFormat('id-ID',{maximumFractionDigits:0});
const BLN=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'], tgl=s=>{if(!s)return'';const[y,b,h]=s.split('-');return `${+h} ${BLN[b-1]} ${y}`};
const SAT=['','satu','dua','tiga','empat','lima','enam','tujuh','delapan','sembilan','sepuluh','sebelas'];
const kata=n=>n<12?SAT[n]:n<20?kata(n-10)+' belas':n<100?kata(Math.floor(n/10))+' puluh '+kata(n%10):n<200?'seratus '+kata(n-100):n<1000?kata(Math.floor(n/100))+' ratus '+kata(n%100):n<2000?'seribu '+kata(n-1000):n<1e6?kata(Math.floor(n/1e3))+' ribu '+kata(n%1e3):n<1e9?kata(Math.floor(n/1e6))+' juta '+kata(n%1e6):n<1e12?kata(Math.floor(n/1e9))+' miliar '+kata(n%1e9):kata(Math.floor(n/1e12))+' triliun '+kata(n%1e12);
const terbilang=n=>{const s=(kata(Math.round(n)).replace(/\s+/g,' ').trim()||'nol')+' rupiah';return s[0].toUpperCase()+s.slice(1)};
const ukur=(s,z,b)=>ERP.ukurTeks(s,z,b);
function lipat(s,z,b,w){const o=[];for(const br of String(s??'').split('\n')){let k='';for(let q of br.split(/\s+/).filter(Boolean)){while(ukur(q,z,b)>w){let i=q.length;while(i>1&&ukur(q.slice(0,i),z,b)>w)i--;if(k){o.push(k);k=''}o.push(q.slice(0,i));q=q.slice(i)}const c=k?k+' '+q:q;if(k&&ukur(c,z,b)>w){o.push(k);k=q}else k=c}if(k)o.push(k)}return o}

// ---- susunan halaman ----
// d: {judul,nomor,tanda,kiri:{judul,nama,baris[]},info:[[label,nilai]],kolom,baris,jumlah:[[label,nilai]],terbilang,catatan:[[judul,teks]],ttd:[{judul,nama,waktu,ket}]}
function susun(d,kop){const hal=[];let op,y;
  const t=(s,x,py,z=9,b=0,al='l',w=INK)=>{if(s!==''&&s!=null)op.push(['t',x,py,z,b,String(s),al,w])},kt=(x,py,w,h,c=GRS)=>op.push(['r',x,py,w,h,c]);
  const judulTabel=()=>{kt(L,y,R-L,7.4,LMB);for(const k of d.kolom)t(k.l,k.al==='r'?k.x+k.w:k.al==='c'?k.x+k.w/2:k.x,y+4.9,8,1,k.al||'l',MUT);y+=7.4};
  const lanjut=tabel=>{op=[];hal.push(op);y=18;t(d.judul,L,y,10,1);t(d.nomor,R,y,9.5,0,'r',MUT);kt(L,y+3,R-L,.25);y+=8;if(tabel)judulTabel()};
  op=[];hal.push(op);
  // kepala surat
  let kx=L;const LG=kop.logo&&kop.lw&&kop.lh;if(LG){const s=Math.min(38/kop.lw,18/kop.lh),lw=kop.lw*s,lh=kop.lh*s;op.push(['i',L,14,lw,lh]);kx=L+lw+5}
  const lbr=122-kx;let ky=19;for(const s of lipat(kop.nama||'BECUANDA',14,1,lbr)){t(s,kx,ky,14,1);ky+=5.8}ky-=.8;
  for(const s of[...lipat(kop.alamat,8.5,0,lbr),...lipat([kop.telp&&'Telp. '+kop.telp,kop.email].filter(Boolean).join('   '),8.5,0,lbr),...lipat(kop.npwp&&'NPWP '+kop.npwp,8.5,0,lbr)]){t(s,kx,ky,8.5,0,'l',MUT);ky+=4.1}
  t(d.judul,R,19.5,15,1,'r');t(d.nomor,R,25.5,10,0,'r',MUT);let ry=30;
  if(d.kodeBar){const c=ERP.kode128(d.kodeBar),m=62/c.lebar;for(const[s,l]of c.g)kt(R-62+s*m,28.5,l*m,11,INK);ry=42}
  if(d.tanda){const w=ukur(d.tanda,8.5,1)+6,by=d.kodeBar?41.6:28.6;kt(R-w,by,w,5.8,MR);t(d.tanda,R-w/2,by+4,8.5,1,'c','#ffffff');ry=by+7.4}
  y=Math.max(ky,ry,LG?34:0)+1.5;kt(L,y,R-L,.6,INK);y+=8;
  // tujuan dan keterangan
  const y0=y;let a=y0;if(d.kiri){t(d.kiri.judul,L,a,8,0,'l',MUT);a+=5;for(const s of lipat(d.kiri.nama||'-',11,1,84)){t(s,L,a,11,1);a+=4.9}for(const b of d.kiri.baris||[])for(const s of lipat(b,9,0,84)){t(s,L,a,9);a+=4.3}}
  let b=y0;const ix=d.kiri?112:L,iv=ix+34;for(const[l,v]of d.info){const q=lipat(v||'-',9,1,R-iv);t(l,ix,b,9,0,'l',MUT);q.forEach((s,i)=>t(s,iv,b+i*4.3,9,1));b+=Math.max(1,q.length)*4.3+1}
  y=Math.max(a,b)+3;judulTabel();
  // barang
  for(const r of d.baris){const S=d.kolom.map((k,i)=>{const c=r[i],q=typeof c==='object'&&c?c:{s:c};return[...lipat(q.s,9,q.b,k.w).map(s=>[s,9,q.b,INK]),...(q.k||[]).filter(Boolean).flatMap(x=>lipat(x,7.8,0,k.w).map(s=>[s,7.8,0,MUT]))]}),n=Math.max(1,...S.map(x=>x.length)),h=n*4.2+3.2;
    if(y+h>DASAR){lanjut(1)}S.forEach((q,i)=>{const k=d.kolom[i];if(k.kotak){const bx=k.x+k.w/2-2,by=y+1.7,v=r[i];kt(bx,by,4,.25,INK);kt(bx,by+3.8,4,.25,INK);kt(bx,by,.25,4,INK);kt(bx+3.8,by,.25,4.05,INK);if(v)t('X',bx+2.02,by+3.3,8.5,1,'c');return}q.forEach(([s,z,tb,w],j)=>t(s,k.al==='r'?k.x+k.w:k.al==='c'?k.x+k.w/2:k.x,y+5+j*4.2,z,tb,k.al||'l',w))});y+=h;kt(L,y,R-L,.18)}
  // jumlah di kanan, terbilang dan catatan di kiri
  const J=d.jumlah||[],lk=J.length?98:R-L,C=[...(d.terbilang?[['Terbilang',d.terbilang]]:[]),...(d.catatan||[])].filter(c=>c[1]).flatMap(([j,s])=>[[j,8,0,MUT,4.4],...lipat(s,9,0,lk).map((s,i,l)=>[s,9,0,INK,i===l.length-1?6.4:4.3])]);
  const hj=J.length*5.6+(J.length>1?3:0);y+=6;if(y+hj>DASAR)lanjut();let jy=y,cy=y,pj=hal.length-1;
  J.forEach(([l,v],i)=>{const z=i===J.length-1;if(z){if(i){kt(126,jy-3,R-126,.3,INK);jy+=2.2}t(l,126,jy+.6,10.5,1);t(v,R,jy+.6,10.5,1,'r')}else{t(l,126,jy,9,0,'l',MUT);t(v,R,jy,9,0,'r')}jy+=5.6});
  for(const[s,z,tb,w,h]of C){if(cy>DASAR){lanjut();cy=y}t(s,L,cy,z,tb,'l',w);cy+=h}
  y=hal.length-1>pj?cy:Math.max(cy,jy);
  // tanda tangan, maksimal empat sebaris
  const T=d.ttd||[];for(let i=0;i<T.length;i+=4){const g=T.slice(i,i+4),n=Math.max(3,g.length),lb=(R-L-(n-1)*6)/n;if(y+36>DASAR+2)lanjut();y+=4;g.forEach((q,j)=>{const x=L+j*(lb+6),m=x+lb/2;lipat(q.judul,8.5,0,lb).slice(0,2).forEach((s,k)=>t(s,m,y+k*3.8,8.5,0,'c',MUT));if(q.waktu){t('Disetujui',m,y+15.5,10,1,'c',HJ);t(q.waktu.replace(' ',', '),m,y+19.7,7.8,0,'c',MUT)}else if(q.ket)t(q.ket,m,y+17,8.5,0,'c',MUT);
      const nm=lipat(q.nama||'',9,1,lb)[0]||'';if(nm)t(nm,m,y+25.4,9,1,'c');kt(x+2,y+27,lb-4,.25,INK);if(!q.nama)t('Nama dan tanda tangan',m,y+30.6,7.5,0,'c',MUT)});y+=33}
  hal.forEach((o,i)=>{op=o;kt(L,286,R-L,.18);t(`${kop.nama||'BECUANDA'}   ${d.nomor}`,L,290,7.5,0,'l',MUT);t(`Halaman ${i+1} dari ${hal.length}`,R,290,7.5,0,'r',MUT)});return hal}

// ---- keluaran ----
const f3=x=>+x.toFixed(3);
const svg=(op,kop)=>`<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><rect width="${W}" height="${H}" fill="#fff"/>${op.map(q=>q[0]==='r'?`<rect x="${f3(q[1])}" y="${f3(q[2])}" width="${f3(q[3])}" height="${f3(q[4])}" fill="${q[5]}"/>`:q[0]==='i'?`<image x="${f3(q[1])}" y="${f3(q[2])}" width="${f3(q[3])}" height="${f3(q[4])}" href="${kop.logo}" preserveAspectRatio="none"/>`:`<text x="${f3(q[1])}" y="${f3(q[2])}" font-size="${f3(q[3]*PT)}" fill="${q[7]}" ${q[4]?'font-weight="700"':''} ${q[6]==='c'?'text-anchor="middle"':q[6]==='r'?'text-anchor="end"':''}>${esc(q[5])}</text>`).join('')}</svg>`;
function pdf(hal,kop,W=210,H=297,mono=false){const lebar=(s,z,b)=>mono?s.length*z*.6*PT:ukur(s,z,b);const k=72/25.4,n=x=>+x.toFixed(3),wr=c=>[1,3,5].map(i=>n(parseInt(c.slice(i,i+2),16)/255)).join(' '),o=['',''],isi=s=>s.replace(/[\\()]/g,'\\$&');
  o[1]='<</Type/Catalog/Pages 2 0 R>>';o[3]=`<</Type/Font/Subtype/Type1/BaseFont/${mono?'Courier':'Helvetica'}/Encoding/WinAnsiEncoding>>`;o[4]=`<</Type/Font/Subtype/Type1/BaseFont/${mono?'Courier':'Helvetica'}-Bold/Encoding/WinAnsiEncoding>>`;const ada=hal[0].some(q=>q[0]==='i');if(ada){const g=atob(kop.logo.split(',')[1]);o[5]=`<</Type/XObject/Subtype/Image/Width ${kop.lw}/Height ${kop.lh}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${g.length}>>stream\n${g}\nendstream`}const kids=[];
  for(const op of hal){let s='';for(const q of op)if(q[0]==='r')s+=`${wr(q[5])} rg ${n(q[1]*k)} ${n((H-q[2]-q[4])*k)} ${n(q[3]*k)} ${n(q[4]*k)} re f\n`;else if(q[0]==='i')s+=`q ${n(q[3]*k)} 0 0 ${n(q[4]*k)} ${n(q[1]*k)} ${n((H-q[2]-q[4])*k)} cm /G Do Q\n`;else{const u=q[6]==='l'?0:lebar(q[5],q[3],q[4]);s+=`${wr(q[7])} rg BT /F${q[4]?2:1} ${q[3]} Tf ${n((q[1]-(q[6]==='c'?u/2:u))*k)} ${n((H-q[2])*k)} Td (${isi(q[5])}) Tj ET\n`}
    const i=o.length;o.push(`<</Length ${s.length}>>stream\n${s}endstream`);kids.push(o.length);o.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${n(W*k)} ${n(H*k)}]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>${ada?'/XObject<</G 5 0 R>>':''}>>/Contents ${i} 0 R>>`)}
  o[2]=`<</Type/Pages/Count ${kids.length}/Kids[${kids.map(x=>x+' 0 R').join(' ')}]>>`;let s='%PDF-1.4\n';const pos=[];for(let i=1;i<o.length;i++){pos[i]=s.length;s+=`${i} 0 obj\n${o[i]}\nendobj\n`}const x=s.length;s+=`xref\n0 ${o.length}\n0000000000 65535 f \n${pos.slice(1).map(p=>String(p).padStart(10,'0')+' 00000 n \n').join('')}trailer<</Size ${o.length}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;return ERP.pdfByte(s)}

// ---- isi setiap dokumen ----
const TOLAK={Ditolak:'DITOLAK',Batal:'DIBATALKAN',Menunggu:'BELUM DISETUJUI'};
const ttdSetuju=(x,pembuat,judul)=>{const s=x.setuju,T=s?.tahap||[];return[{judul,nama:pembuat},...(T.length?T.map(t=>({judul:`${t.nama==='Disetujui oleh'?'':'Disetujui oleh '}${t.nama}`,nama:t.oleh,waktu:t.oleh?t.waktu||' ':'',ket:t.oleh?'':'Menunggu'})):[{judul:'Disetujui oleh',nama:''}])]};
// jumlah yang ada menurut gudang. Belum diisi dan qty lebih dari 1: garis untuk ditulis tangan
const adaN=b=>b.ada===true?b.qty||1:+b.ada||0,penuh=b=>adaN(b)>=(b.qty||1),jumlahAda=b=>{const a=adaN(b),q=b.qty||1;return a?{s:nq.format(a),b:a<q,k:[a<q&&`kurang ${nq.format(q-a)}`]}:q>1?'_____':''};
const KEP_ALUR=(x,G)=>{const c=new Map();for(const o of G){const k=o.channel.split(' - ')[0];c.set(k,(c.get(k)||0)+1)};return{nomor:x.kode,kodeBar:x.kode,info:[['Dibuat',`${x.waktu}, ${x.oleh}`],['Channel',[...c].map(([k,n])=>`${k} ${n0.format(n)}`).join(', ')],['Jumlah pesanan',n0.format(G.length)],['Jumlah barang',x.jenis==='so'?n0.format(G.flatMap(o=>o.b).length)+' baris':nq.format(G.flatMap(o=>o.b).reduce((a,b)=>a+b.qty,0))+' pcs']]}};
const JENIS={
  pr:{nama:'Permintaan Pembelian',kembali:'pr2-lihat',cari:n=>halaman.pr.daftar().find(x=>x.nomor===n),
    isi:x=>({judul:'PERMINTAAN PEMBELIAN',nomor:x.nomor,kodeBar:x.nomor,tanda:TOLAK[x.status],kiri:{judul:'Diminta oleh',nama:x.oleh,baris:[x.perlu&&'Keperluan: '+x.perlu].filter(Boolean)},info:[['Tanggal',tgl(x.tanggal)],['Dibutuhkan',tgl(x.butuh)],['Jumlah barang',n0.format(x.barang.length)]],
      kolom:[{l:'No',x:18,w:8},{l:'Nama barang',x:27,w:80},{l:'Qty',x:109,w:20,al:'r'},{l:'Satuan',x:133,w:16},{l:'Keterangan',x:151,w:41}],baris:x.barang.map((b,i)=>[i+1,{s:b.nama,b:1,k:[b.kode]},nq.format(b.qty),b.satuan,b.ket]),ttd:ttdSetuju(x,x.oleh,'Diminta oleh')})},
  po:{nama:'Pesanan Pembelian',kembali:'po-lihat',cari:n=>halaman.po.daftar().find(x=>x.nomor===n),
    isi(x,F,kop){const h=ERP.hitungPo(x),v=(halaman.vendor?.daftar?.()||[]).find(y=>y.kode===x.vk)||{},adaP=x.barang.some(b=>b.ppnp),rp=n=>(n<0?'-':'')+'Rp'+n0.format(Math.abs(n));
      return{judul:'PURCHASE ORDER',nomor:x.nomor,kodeBar:x.nomor,tanda:TOLAK[x.status],kiri:{judul:'Kepada',nama:x.vendor,baris:[[v.alamat,v.kota,v.prov,v.pos].filter(Boolean).join(', '),v.telp&&'Telp. '+v.telp].filter(Boolean)},info:[['Tanggal',tgl(x.tanggal)],['Pembayaran',x.hari?`${n0.format(x.hari)} hari setelah barang diterima`:x.hari===0?'Cash':''],['Nomor PR',[...new Set(x.barang.map(b=>b.pr))].join(' ')]],
        kolom:[{l:'No',x:18,w:8},{l:'Nama barang',x:27,w:adaP?60:78},{l:'Qty',x:adaP?88:107,w:18,al:'r'},{l:'Satuan',x:adaP?109:128,w:14},{l:'Harga',x:adaP?121:140,w:24,al:'r'},...(adaP?[{l:'PPN',x:147,w:20,al:'r'}]:[]),{l:'Jumlah',x:168,w:24,al:'r'}],
        baris:x.barang.map((b,i)=>[i+1,{s:b.nama,b:1,k:[b.kode,b.ongkir&&'Ongkos kirim '+rp(b.ongkir)]},nq.format(b.qty),b.satuan,n2.format(b.harga),...(adaP?[b.ppnp?{s:n0.format(h.br[i].ppn),k:[n2.format(b.ppnp)+'%']}:'-']:[]),n0.format(h.br[i].jml)]),
        jumlah:[['Subtotal',rp(h.sub)],h.diskon&&[`Diskon${x.dpct?` ${n2.format(x.dpct)}%`:''}`,rp(-h.diskon)],h.ppn&&['PPN',rp(h.ppn)],h.ongkir&&['Ongkos kirim',rp(h.ongkir)],['Total',rp(h.total)]].filter(Boolean),terbilang:terbilang(h.total),catatan:[['Catatan',x.catatan],['Ketentuan',kop.catpo]],ttd:[...ttdSetuju(x,x.setuju?.oleh||'','Dibuat oleh'),{judul:'Diterima vendor',nama:''}]}}},
  poaset:{nama:'PO Aset',kembali:'poa-lihat',cari:n=>halaman.aset.daftar().find(x=>x.nomor===n),
    isi(x,F,kop){const v=(halaman.vendor?.daftar?.()||[]).find(y=>y.kode&&y.kode===x.vk)||{},h=x.barang.map(ERP.aset.nilai),jm=k=>h.reduce((a,b)=>a+b[k],0),rp=n=>'Rp'+n0.format(n);
      return{judul:'PURCHASE ORDER ASET',nomor:x.nomor,kodeBar:x.nomor,tanda:TOLAK[x.status],kiri:{judul:'Kepada',nama:x.vendor,baris:[[v.alamat,v.kota,v.prov,v.pos].filter(Boolean).join(', '),v.telp&&'Telp. '+v.telp].filter(Boolean)},info:[['Tanggal',tgl(x.tanggal)],['Pembayaran',x.cara==='Hutang'&&x.hari?`${n0.format(x.hari)} hari setelah barang diterima`:'Cash']],
        kolom:[{l:'No',x:18,w:8},{l:'Nama aset',x:27,w:78},{l:'Qty',x:107,w:18,al:'r'},{l:'Harga',x:132,w:28,al:'r'},{l:'Jumlah',x:164,w:28,al:'r'}],baris:x.barang.map((b,i)=>[i+1,{s:b.nama,b:1,k:[b.kode]},nq.format(b.qty),n2.format(b.harga),n0.format(h[i].jml)]),
        jumlah:[['Subtotal',rp(jm('jml'))],jm('ppn')&&['PPN',rp(jm('ppn'))],['Total',rp(jm('total'))]].filter(Boolean),terbilang:terbilang(jm('total')),catatan:[['Catatan',x.catatan],['Ketentuan',kop.catpo]],ttd:[...ttdSetuju(x,x.oleh||'','Dibuat oleh'),{judul:'Diterima vendor',nama:''}]}}},
  bukubesar:{nama:'Buku Besar',berkas:'Buku Besar',kembali:'tutup',teks:'Tutup',cari:n=>n,
    isi:n=>{const b=ERP.bukuBesar.cetak(n);return{judul:'BUKU BESAR',nomor:b.o.kode,kiri:{judul:'Akun',nama:b.o.nama,baris:[b.o.kode]},info:[['Periode',b.periode],['Saldo awal',b.awal],...(b.cari?[['Pencarian',b.cari]]:[])],
      kolom:[{l:'Tanggal',x:18,w:18},{l:'Transaksi',x:38,w:72},{l:'Debit',x:111,w:25,al:'r'},{l:'Kredit',x:138,w:25,al:'r'},{l:'Saldo',x:165,w:27,al:'r'}],baris:b.B.map(q=>{const[t,nm,j,k,d,kr,s]=b.baris(q);return[t,{s:j,b:1,k:[nm,k]},d,kr,s]}),
      jumlah:[['Saldo awal',b.awal],['Total debit',b.d],['Total kredit',b.k],['Saldo akhir',b.akhir]],catatan:b.lebih>0?[['Catatan',`Hanya 2.000 baris pertama yang dicetak. Pilih Ringkas per hari atau per bulan supaya semuanya masuk.`]]:[]}}},
  pindah:{nama:'Surat Jalan',berkas:'Surat Jalan',kembali:'pg-lihat',cari:n=>halaman.pindah.cari(n),
    isi(x,F,kop){const G=k=>ERP.gd.daftar().find(g=>g.k===k)||{nama:k},a=G(x.dari),b=G(x.ke),m=new Map();for(const q of x.barang){const o=m.get(q.kode)||{...q,qty:0};o.qty=Math.round((o.qty+q.qty)*1000)/1000;m.set(q.kode,o)}
      return{judul:'SURAT JALAN',nomor:x.nomor,kodeBar:x.nomor,tanda:x.status==='Batal'?'DIBATALKAN':'',kiri:{judul:'Kirim ke',nama:b.nama,baris:[b.alamat,b.pj&&'Penanggung jawab: '+b.pj].filter(Boolean)},info:[['Tanggal',tgl(x.tanggal)],['Keperluan','Pindah gudang'],['Dari',a.nama]],
        kolom:[{l:'No',x:18,w:8},{l:'Nama barang',x:27,w:88},{l:'Qty',x:117,w:20,al:'r'},{l:'Satuan',x:141,w:16},{l:'Diterima',x:159,w:33}],baris:[...m.values()].map((q,i)=>[i+1,{s:q.nama,b:1,k:[q.kode]},nq.format(q.qty),q.satuan,'']),jumlah:[],catatan:[['Catatan',x.catatan]],ttd:[{judul:'Disiapkan oleh '+a.nama,nama:x.oleh},{judul:'Pengirim',nama:''},{judul:'Diterima oleh '+b.nama,nama:x.penerima||''}]}}},
  // dua dokumen serah terima satu kode penyiapan: penjualan ke gudang, lalu gudang ke packing sekaligus bukti barang keluar terjual
  ambil:{nama:'Pesanan Penjualan',berkas:'Pesanan Penjualan',kembali:'al-buka',cari:n=>ERP.alur.rinci(n),
    isi(x){const G=ERP.alur.grup(x.l).filter(o=>o.tahap!=='Batal');let n=0;
      return{...KEP_ALUR(x,G),judul:'PESANAN PENJUALAN',kiri:{judul:'Diserahkan ke',nama:'Gudang, untuk disiapkan',baris:[]},kolom:[{l:'No',x:18,w:9},{l:'Kode order',x:28,w:42},{l:'Nama barang',x:72,w:66},{l:'Qty',x:139,w:12,al:'r'},{l:'Ada',x:154,w:14,al:'c',kotak:1},{l:'Jumlah ada',x:171,w:21,al:'c'}],baris:G.flatMap(o=>o.b.map((b,i)=>[i?'':++n,i?{s:'',k:[o.nomor]}:{s:o.nomor,b:1,k:[o.channel]},{s:b.nama,b:1,k:[b.kode||b.sku]},{s:nq.format(b.qty),b:b.qty>1,k:[x.jenis==='so'&&b.sku]},penuh(b),jumlahAda(b)])),
        catatan:[['Cara mengisi','Gudang mencentang kolom Ada kalau jumlahnya lengkap. Kalau kurang, kosongkan centangnya dan tulis jumlah yang ada. Pesanan yang barangnya tidak lengkap ditahan di gudang.']],ttd:[{judul:'Disetujui oleh (Penjualan)',nama:x.jual||'',waktu:x.jual?x.jamJ:''},{judul:'Diterima oleh (Gudang)',nama:''}]}}},
  siap:{nama:'Penyiapan Barang',berkas:'Penyiapan Barang',kembali:'al-buka',cari:n=>ERP.alur.rinci(n),
    isi(x){const S=ERP.alur.grup(x.l),G=S.filter(o=>['Siap','Packing','Dikemas','Keluar'].includes(o.tahap)),T=S.filter(o=>o.tahap==='Gudang'),b0=G.flatMap(o=>o.b),a=b0.filter(b=>b.gudang).at(-1),lengkap=G.length&&G.every(o=>o.tahap!=='Siap'),p=lengkap&&b0.filter(b=>b.packing).at(-1),kl=[...new Set(b0.map(b=>b.keluar).filter(Boolean))];let n=0;const K=KEP_ALUR(x,G);
      return{...K,judul:'PENYIAPAN BARANG',tanda:'',kiri:{judul:'Diserahkan ke',nama:'Packing',baris:['Bukti barang keluar terjual']},info:[...K.info.slice(1),['Selesai packing',`${n0.format(G.filter(o=>o.b[0].kemas).length)} dari ${n0.format(G.length)} pesanan`],['Nomor barang keluar',!kl.length?'Terisi setelah resi discan':kl.length>4?`${n0.format(kl.length)} nomor, lihat kolom Barang keluar`:kl.join(' ')]],
        kolom:[{l:'No',x:18,w:9},{l:'Kode order',x:28,w:42},{l:'Nama barang',x:72,w:66},{l:'Qty',x:139,w:12,al:'r'},{l:'Barang keluar',x:156,w:36}],baris:G.flatMap(o=>o.b.map((b,i)=>[i?'':++n,i?{s:'',k:[o.nomor]}:{s:o.nomor,b:1,k:[o.channel]},{s:b.nama,b:1,k:[b.kode||b.sku]},{s:nq.format(b.qty),b:b.qty>1,k:[x.jenis==='so'&&b.sku]},b.keluar?{s:'',k:[b.keluar]}:'-'])),
        catatan:T.length?[[`Ditahan di gudang, ${n0.format(T.length)} pesanan`,T.length>30?'Barangnya belum lengkap. Daftarnya ada di ERP.':T.map(o=>`${o.nomor}: ${o.b.filter(b=>!penuh(b)).map(b=>`${b.nama} kurang ${nq.format((b.qty||1)-adaN(b))}`).join(', ')}`).join('\n')]]:[],ttd:[{judul:'Disiapkan dan diserahkan oleh (Gudang)',nama:a?.gudang||'',waktu:a?.jamG||''},{judul:'Diterima oleh (Packing)',nama:p?.packing||'',waktu:p?.jamP||''}]}}},
  ambilb:{nama:'Daftar Ambil per Barang',berkas:'Daftar Ambil',kembali:'al-buka',cari:n=>ERP.alur.rinci(n),
    isi(x){const G=ERP.alur.grup(x.l).filter(o=>o.tahap!=='Batal'),m=new Map();for(const b of G.flatMap(o=>o.b)){const k=b.kode||b.nama+b.sku,o=m.get(k)||{...b,qty:0,n:0,ada:0};o.qty+=b.qty;o.n++;o.ada+=adaN(b);m.set(k,o)}
      return{...KEP_ALUR(x,G),judul:'DAFTAR AMBIL BARANG',kolom:[{l:'No',x:18,w:9},{l:'Nama barang',x:28,w:88},{l:'Di pesanan',x:117,w:20,al:'r'},{l:'Qty',x:138,w:13,al:'r'},{l:'Ada',x:154,w:14,al:'c',kotak:1},{l:'Jumlah ada',x:171,w:21,al:'c'}],baris:[...m.values()].sort((a,b)=>a.nama.localeCompare(b.nama,'id',{numeric:true})).map((b,i)=>[i+1,{s:b.nama,b:1,k:[b.kode||b.sku]},nq.format(b.n),{s:nq.format(b.qty),b:1},penuh(b),jumlahAda(b)]),ttd:[{judul:'Diambil oleh (Gudang)',nama:''}]}}},
  // surat kirim dari produksi: gudang tinggal scan nomor FG-nya di Barang Masuk
  kirim:{nama:'Surat Kirim ke Gudang',kembali:'kg-lihat',cari:n=>halaman.kirim.daftar().find(x=>x.nomor===n),
    isi:x=>({judul:'KIRIM KE GUDANG',nomor:x.nomor,kodeBar:x.nomor,tanda:x.status==='Batal'?'DIBATALKAN':'',kiri:{judul:'Kirim ke',nama:'Gudang',baris:['Scan barcode di kanan atas di menu Barang Masuk']},info:[['Tanggal',tgl(x.tanggal)],['Nomor SO',x.order],['Pengirim',x.pengirim],...(x.akhir?[['Kiriman terakhir','Ya']]:[])],
      kolom:[{l:'No',x:18,w:8},{l:'Nama barang',x:27,w:88},{l:'Qty',x:117,w:20,al:'r'},{l:'Satuan',x:141,w:16},{l:'Diterima',x:159,w:33}],baris:x.barang.map((b,i)=>[i+1,{s:b.nama,b:1,k:[b.kode]},nq.format(b.qty),b.satuan,'']),jumlah:[],catatan:[['Catatan',x.catatan]],ttd:[{judul:'Dikirim oleh (Produksi)',nama:x.pengirim||''},{judul:'Diterima oleh (Gudang)',nama:''}]})},
  kprod:{nama:'Kartu Produksi',kembali:'kp-kembali',cari:n=>ERP.kartuProduksi(n),
    isi:x=>({judul:'KARTU PRODUKSI',nomor:x.nomor,kodeBar:x.nomor,kiri:{judul:'Customer',nama:x.customer,baris:['Scan barcode di kanan atas saat mengisi Laporan Produksi']},info:[...(x.tanggal?[['Tanggal pesanan',tgl(x.tanggal)]]:[]),['Jumlah produk',n0.format(x.l.length)],['Total qty',nq.format(x.l.reduce((a,b)=>a+b.qo,0))+' pcs']],
      kolom:[{l:'Nama produk',x:18,w:56},{l:'Qty order',x:76,w:16,al:'r'},{l:'Proses',x:96,w:36},{l:'Tanggal',x:134,w:16},{l:'Nama',x:151,w:18},{l:'Bagus',x:170,w:10,al:'r'},{l:'Rijek',x:182,w:10,al:'r'}],
      baris:x.l.flatMap(b=>(b.proses.length?b.proses:['','','','']).map((p,i)=>[i?'':{s:b.produk,b:1,k:[b.kode]},i?'':nq.format(b.qo),p,'','','',''])),catatan:[['Catatan',x.catatan]]})},
  sj:{nama:'Surat Jalan',kembali:'bk-lihat',cari:n=>halaman.keluar.daftar().find(x=>x.nomor===n),
    awal(x){const s=(halaman.so?.daftar?.()||[]).find(s=>s.nomor===x.order),c=(halaman.customer?.daftar?.()||[]).find(c=>s?.ck&&c.kode===s.ck||c.nama===x.tujuan)||{};let l={};try{l=JSON.parse(localStorage.getItem('erp-sj')||'{}')[x.nomor]||{}}catch{}return{tujuan:x.tujuan||'',alamat:[c.alamat,c.kota,c.prov,c.pos].filter(Boolean).join(', '),telp:c.telp||'',kirim:'',kend:'',cat:x.catatan||'',...l}},
    isi(x,F,kop){const m=new Map(),v=F.v;for(const b of x.barang){const o=m.get(b.kode)||{...b,qty:0};o.qty=Math.round((o.qty+b.qty)*1000)/1000;m.set(b.kode,o)}const l=[...m.values()],sat=[...new Set(l.map(b=>b.satuan))];
      return{judul:'SURAT JALAN',nomor:x.nomor,kodeBar:x.nomor,tanda:x.status==='Batal'?'DIBATALKAN':'',kiri:{judul:x.jenis==='Produksi'?'Untuk proses':'Kirim ke',nama:v.tujuan,baris:[v.alamat,v.telp&&'Telp. '+v.telp].filter(Boolean)},info:[['Tanggal',tgl(x.tanggal)],['Nomor pesanan',x.order],['Pengirim',v.kirim],['No. kendaraan',v.kend]],
        kolom:[{l:'No',x:18,w:8},{l:'Nama barang',x:27,w:88},{l:'Qty',x:117,w:20,al:'r'},{l:'Satuan',x:141,w:16},{l:'Keterangan',x:159,w:33}],baris:l.map((b,i)=>[i+1,{s:b.nama,b:1,k:[b.kode]},nq.format(b.qty),b.satuan,'']),
        jumlah:sat.length===1?[['Total',`${nq.format(l.reduce((a,b)=>a+b.qty,0))} ${sat[0]}`]]:[],catatan:[['Catatan',v.cat],['Ketentuan',kop.catsj]],ttd:[{judul:'Disiapkan oleh (Gudang)',nama:''},{judul:'Pengirim',nama:v.kirim},{judul:'Diterima oleh',nama:''}]}}}};

// ---- pratinjau ----
let KOP=null;const ambilKop=async()=>{if(KOP)return KOP;const k=panggil?JSON.parse(await panggil('muatKop')):{};if(k.logo)try{Object.assign(k,await ERP.rapatLogo(k.logo))}catch{}return KOP=k};
const susunF=F=>{const J=JENIS[F.j];return susun(J.isi(J.cari(F.nomor),F,KOP),KOP)};
const SJ=[['tujuan','Kirim ke',120],['telp','Telepon',40],['alamat','Alamat',250],['kirim','Nama pengirim',60],['kend','No. kendaraan',20],['cat','Catatan',300]];
aksi.cetak=b=>bukaForm('cetak',{j:b.dataset.j,nomor:b.dataset.k});
form.cetak={isi(F){const J=JENIS[F.j],x=J.cari(F.nomor);F.v??=J.awal?.(x);return `<div class="kepala"><h2 id="dj">${J.nama} ${F.nomor}</h2><button type="button" class="bulat" data-a="tutup" aria-label="Tutup">×</button></div>
    ${F.v?`<div class="grid sjf">${SJ.map(([k,l,m])=>`<label class="f ${k==='alamat'?'lebar':''}">${l}<input id="i-sj-${k}" data-sj="${k}" maxlength="${m}" value="${esc(F.v[k])}" autocomplete="off"></label>`).join('')}</div>`:''}<div class="ctk" id="ctk"><p class="mut" role="status">Menyiapkan pratinjau…</p></div><p class="salah" id="salah" role="alert"></p>
    <div class="kaki">${btn(J.kembali,J.teks||'Lihat rincian','kiri',`data-k="${F.nomor}"`)}${st.dl?btn('cetak-pdf',ik('unduh')+'Unduh PDF'):''}${btn('cetak-print',ikm('cetak')+'Cetak','u')}</div>`},
  async hidup(F){try{await ambilKop()}catch{KOP=null;if(st.F===F)$('salah').textContent='Nama perusahaan gagal dimuat. Tutup lalu coba lagi.';return}if(st.F===F)this.gambar(F)},
  gambar(F){F.hal=susunF(F);$('ctk').innerHTML=F.hal.map((o,i)=>`<div role="img" aria-label="Halaman ${i+1}">${svg(o,KOP)}</div>`).join('')},
  input(t,F){const k=t.dataset.sj;if(!k)return;F.v[k]=t.value;if(['kirim','kend','cat'].includes(k))try{const l=JSON.parse(localStorage.getItem('erp-sj')||'{}');l[F.nomor]={kirim:F.v.kirim,kend:F.v.kend,cat:F.v.cat};const n=Object.keys(l);if(n.length>200)delete l[n[0]];localStorage.setItem('erp-sj',JSON.stringify(l))}catch{}if(KOP)this.gambar(F)},
  async simpan(){aksi['cetak-print']()}};
aksi['cetak-pdf']=async()=>{const F=st.F;if(!F?.hal)return;const bk=F.j==='sj'?'Surat Jalan':JENIS[F.j].berkas,nm=`${bk?bk+' ':''}${F.nomor}.pdf`;try{await st.dl.save({filename:nm,data:pdf(F.hal,KOP)});pesan(`${nm} dibuat.`)}catch(e){if(e?.code!=='declined')$('salah').textContent='PDF tidak bisa disimpan di sini.'}};
// Mencetak dari bingkai kecil yang isinya hanya dokumen itu, bukan dari halaman ERP, jadi pratinjau Chrome tidak ikut mengolah seluruh halaman.
// Di HP bingkai tidak selalu didukung, jadi dokumennya ditaruh sementara di halaman dan yang lain disembunyikan.
async function cetakLepas({html,css,lebar,tinggi,judul}){for(const i of['ctk-p','ctk-s'])$(i)?.remove();const HP=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||navigator.maxTouchPoints>1&&/Macintosh/.test(navigator.userAgent);
  const kertas=e=>`@page{size:${lebar}mm ${tinggi||Math.max(lebar+1,Math.ceil(e.getBoundingClientRect().height*25.4/96)+3)}mm;margin:0}`,beda=(d,t)=>{const s=d.createElement('style');s.textContent=t;return s};
  if(HP){const s=document.createElement('div'),e=document.createElement('div'),j=document.title;s.id='ctk-s';e.id='ctk-p';e.innerHTML=html;e.style.cssText=`position:absolute;left:-9999px;width:${lebar}mm`;s.append(beda(document,css));document.body.append(s,e);const k=kertas(e);e.style.cssText='';s.append(beda(document,`${k}@media screen{#ctk-p{display:none}}@media print{html,body{background:#fff!important;margin:0!important;padding:0!important;height:auto!important;overflow:visible!important}body>*{display:none!important}body>#ctk-p{display:block!important}}`));
    document.title=judul;await Promise.all([...e.querySelectorAll('img')].map(i=>i.decode().catch(()=>{})));const usai=()=>{document.title=j;e.remove();s.remove();removeEventListener('afterprint',usai)};addEventListener('afterprint',usai);print();return}
  // web: tab sendiri dengan proses sendiri, jadi kalau pratinjau Chrome macet, ERP tidak ikut macet
  if(globalThis.serverWeb&&!document.fullscreenElement)try{for(const k of Object.keys(localStorage))if(k.startsWith('erp-cetak-'))localStorage.removeItem(k);const id=Date.now().toString(36);localStorage.setItem('erp-cetak-'+id,JSON.stringify({html,css,lebar,tinggi,judul}));open(new URL((globalThis.PT?'../':'')+'cetak.html#'+id,location.href.split(/[?#]/)[0]),'_blank','noopener');return}catch{}
  const b=document.createElement('iframe');b.id='ctk-p';b.title='Cetakan';b.setAttribute('aria-hidden','true');b.tabIndex=-1;b.style.cssText=`position:fixed;left:-9999px;top:0;width:${lebar}mm;height:10mm;border:0`;
  b.onload=()=>{const w=b.contentWindow,d=w?.document;if(!d?.getElementById('isi'))return;d.head.append(beda(d,kertas(d.getElementById('isi'))));w.addEventListener('afterprint',()=>setTimeout(()=>b.remove(),500));setTimeout(()=>{const j=document.title;document.title=judul;w.focus();w.print();document.title=j},50)};
  b.srcdoc=`<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>${esc(judul)}</title><style>*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff;color:#000}${css}</style><\/head><body><div id="isi">${html}</div></body></html>`;document.body.append(b)}
aksi['cetak-print']=()=>{const F=st.F;if(F?.hal)cetakLepas({lebar:W,tinggi:H,judul:F.nomor,css:'.hlc{display:block;width:210mm;height:296.8mm;font-family:Arial,Helvetica,sans-serif;stroke:none;break-after:page}.hlc:last-child{break-after:auto}',html:F.hal.map(o=>svg(o,KOP).replace('<svg ','<svg class="hlc" ')).join('')})};
ERP.cetak={ambilKop,susun,svg,pdf,lipat,cetakLepas,terbilang,lupaKop(k){KOP=k||null},tombol:(j,n,k='',l='')=>btn('cetak',ikm('cetak')+(l||(j==='sj'?'Surat jalan':'Cetak')),k,`data-j="${j}" data-k="${n}"`)};
}
