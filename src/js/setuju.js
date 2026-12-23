// Persetujuan berjenjang untuk Permintaan dan Pesanan Pembelian. Siapa yang boleh menyetujui diperiksa di server (putuskan_ di Code.gs);
// di sini hanya tampilannya: langkah persetujuan, tombol, dan perkiraan status sebelum server menjawab.
{
const{$,esc,N,btn,pill,aksi,form,st,bisa,bukaForm,tutup}=ERP;
// perubahan yang belum dijawab server digabung ke data aslinya
const terap=(lama,x)=>{const y={...(lama||{}),...x},s=lama?.setuju;if(!s||x.status===undefined&&!x.barang)return y;
  if(x.barang)y.setuju={...s,saya:false,tahap:s.tahap.map(t=>({...t,oleh:'',waktu:''}))};
  else if(x.status==='Disetujui'){const t=s.tahap.map(t=>t.nama===x.tahap?{...t,oleh:st.saya||'Anda'}:t),b=t.find(t=>!t.oleh);y.setuju={...s,saya:false,tahap:t,berikut:b?.nama||''};if(b)y.status='Menunggu'}
  else y.setuju={...s,saya:false};return y};
const giliran=x=>x.status==='Menunggu'&&(!x.setuju||x.setuju.saya), berjenjang=x=>!!x.setuju?.berikut, buka=x=>x.setuju?.buka!==false;
const perlu=l=>l.filter(x=>berjenjang(x)&&giliran(x));
const jam=t=>esc(String(t||'').replace(' ',', '));
const jejak=x=>{const s=x.setuju;if(!s)return'';const T=s.tahap,r=s.riwayat||[];if(!T.length&&!r.length)return'';
  return `<div class="stj">${T.length?`<p class="jbrs"><b>Persetujuan</b></p><ol>${T.map(t=>{const kini=x.status==='Menunggu'&&t.nama===s.berikut;return `<li class="${t.oleh?'ya':kini?'kini':''}"><b>${esc(t.nama)}</b><small>${t.oleh?`${esc(t.oleh)}${t.waktu?`<br>${jam(t.waktu)}`:''}`:`${kini?'Menunggu ':''}${esc((t.orang||[]).join(' atau '))}`}</small></li>`}).join('')}</ol>`:''}${r.length?`<details><summary>Riwayat (${N(r.length)})</summary><ul>${[...r].reverse().map(e=>`<li><b>${esc(e.hasil)}</b>${e.jabatan?` oleh ${esc(e.jabatan)}`:''}, ${esc(e.nama)}<small>${jam(e.waktu)}${e.catatan?`. Alasan: ${esc(e.catatan)}`:''}</small></li>`).join('')}</ul></details>`:''}</div>`};
// tombol untuk dokumen yang sedang menunggu; a = awalan aksi ('pr2' atau 'po')
const tombol=(x,a)=>giliran(x)?btn('stj-tolak','Tolak','',`data-k="${x.nomor}" data-j="${a}"`)+btn(a+'-ke',berjenjang(x)?`Setujui sebagai ${esc(x.setuju.berikut)}`:'Setujui','u','data-k="Disetujui"'):`<span class="mut kiri">Menunggu persetujuan ${esc(x.setuju.berikut)}</span>`;
const lencana=(x,w)=>pill(x.status==='Menunggu'&&berjenjang(x)?`Menunggu ${x.setuju.berikut}`:x.status,w);
const info=(l,a)=>{const p=perlu(l);return p.length?`<div class="info tunggu prlu"><b>${N(p.length)} menunggu persetujuan Anda</b><div class="chips">${p.slice(0,8).map(x=>`<button type="button" data-a="${a}-lihat" data-k="${x.nomor}">${x.nomor}<small>${esc(x.vendor||x.oleh)}</small></button>`).join('')}</div></div>`:''};
const teksOk=(x)=>{const s=x.setuju,b=s?.tahap.filter(t=>!t.oleh)||[];return b.length>1?`${x.nomor} disetujui. Berikutnya menunggu ${b[1].nama}.`:`${x.nomor} disetujui.`};
aksi['stj-tolak']=b=>{if(bisa())bukaForm('tolak',{nomor:b.dataset.k,j:b.dataset.j})};
form.tolak={isi(F){return `<div class="kepala"><h2 id="dj">Tolak ${F.nomor}</h2><button type="button" class="bulat" data-a="tutup" aria-label="Tutup">×</button></div><label class="f">Alasan<textarea id="i-alasan" rows="3" maxlength="200" placeholder="Supaya pembuatnya tahu apa yang perlu diperbaiki"></textarea></label><p class="salah" id="salah" role="alert"></p><div class="kaki">${btn('tutup','Batal')}<button type="submit" class="u" id="simpan">Tolak</button></div>`},hidup(){$('i-alasan').focus()},
  async simpan(F){const a=$('i-alasan').value.trim();if(!a)return $('salah').textContent='Isi alasan penolakannya.';if(await ERP.setuju.tolak[F.j](F.nomor,a))tutup()}};
ERP.setuju={terap,giliran,berjenjang,buka,perlu,jejak,tombol,lencana,info,teksOk,tolak:{}};
}
