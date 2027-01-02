// Diagram donat, garis, dan batang. Satu susunan untuk layar (ada keterangan saat disentuh) dan untuk cetakan.
// g: {jenis:'donat'|'garis'|'batang', judul, ket, fm:'rp'|'ps'|'x'|'hr', K:[label], N:[label lengkap], S:[{n,v}], L:[[nama,nilai,warna?]], tengah:[judul,nilai]}
{
const{esc}=ERP,{singkat}=ERP.dasbor,{N,rp}=ERP.kas;
const W=['#257de0','#f47230','#00b894','#f2a600','#ee7fac','#008a17'],INK='#15171c',MUT='#5d6470',GRS='#dfe3e9',ok=v=>v!=null&&isFinite(v),f=(n,d)=>new Intl.NumberFormat('id-ID',{maximumFractionDigits:d}).format(n);
const sb={rp:singkat,ps:v=>f(v*100,1)+'%',x:v=>f(v,1)+'x',hr:v=>f(v,0)},pjg={rp:v=>rp(Math.round(v)),ps:v=>f(v*100,1)+'%',x:v=>f(v,2)+'x',hr:v=>f(v,1)+' hari'};
// garis dengan kurang dari tiga titik tidak memberi gambaran apa pun, jadi digambar sebagai batang
const jenis=g=>g.jenis==='garis'&&g.K.length<3?'batang':g.jenis,isi=g=>g.L?g.L.map((x,i)=>[x[0],x[1],x[2],i]).filter(x=>x[1]>0):[],hampa=g=>g.L?!isi(g).length:!g.S.some(s=>s.v.some(v=>ok(v)&&v));
function skala(g){const a=g.S.flatMap(s=>s.v).filter(ok),mx=Math.max(0,...a),mn=Math.min(0,...a),l=(mx-mn||1)/4,p=10**Math.floor(Math.log10(l)),st=[1,2,2.5,5,10].find(x=>x*p>=l)*p,at=Math.ceil(mx/st-1e-9)*st,bw=Math.floor(mn/st+1e-9)*st,t=[];for(let v=bw;v<=at+st/9;v+=st)t.push(Math.abs(v)<st/9?0:v);return{at:at||st,bw,t}}
const kosong='Belum ada angkanya di periode ini',catatanMinus=g=>{const m=(g.L||[]).filter(x=>x[1]<0);return m.length?`Tidak digambar karena nilainya minus: ${m.map(x=>`${x[0]} ${pjg[g.fm||'rp'](x[1])}`).join(', ')}.`:''};

// ---- di layar ----
function layar(g){const fm=g.fm||'rp';if(hampa(g))return `<p class="kosong">${kosong}</p>`;
  if(g.L){const l=isi(g),T=l.reduce((a,x)=>a+x[1],0);let s=0;const tt=(a,r)=>[100+r*Math.sin(a*2*Math.PI),100-r*Math.cos(a*2*Math.PI)].map(x=>x.toFixed(2)).join(' '),C=l.map((x,i)=>{const a=s,z=s+=x[1]/T,w=x[2]?`light-dark(${x[2]},${x[2]})`:`var(--s${x[3]+1})`,b=z-a>.5?1:0,d=z-a>.9999?`M100 6A94 94 0 1 1 99.99 6ZM100 40A60 60 0 1 0 100.01 40Z`:`M${tt(a,94)}A94 94 0 ${b} 1 ${tt(z,94)}L${tt(z,60)}A60 60 0 ${b} 0 ${tt(a,60)}Z`;return{x,w,d,p:x[1]/T}});
    return `<div class="dnt"><svg viewBox="0 0 200 200" role="img" aria-label="${esc(g.judul)}">${C.map(c=>`<path d="${c.d}" style="fill:${c.w}" fill-rule="evenodd" tabindex="0" data-tip="${esc([c.x[0],pjg[fm](c.x[1]),f(c.p*100,1)+'%'].join('\n'))}"/>`).join('')}${g.tengah?`<text x="100" y="94">${esc(g.tengah[0])}</text><text x="100" y="117" class="b">${esc(g.tengah[1])}</text>`:''}</svg><ul>${C.map(c=>`<li><i style="background:${c.w}"></i><span>${esc(c.x[0])}</span><b>${f(c.p*100,1)}%</b><small>${pjg[fm](c.x[1])}</small></li>`).join('')}</ul></div>${catatanMinus(g)?`<p class="neg ket">${esc(catatanMinus(g))}</p>`:''}`}
  const{at,bw,t}=skala(g),n=g.K.length,h=v=>(v-bw)/(at-bw)*100,tiap=Math.ceil(n/12),grs=jenis(g)==='garis',ns=g.S.length,lg=ns>1?`<div class="lgd">${g.S.map((s,i)=>`<span class="s${i+1}"><i class="${grs?'grs':''}"></i>${esc(s.n)}</span>`).join('')}</div>`:'';
  const jalur=s=>{let d='',pen=0;s.v.forEach((v,i)=>{if(!ok(v)){pen=0;return}d+=`${pen?'L':'M'}${((i+.5)/n*100).toFixed(3)} ${(100-h(v)).toFixed(3)}`;pen=1});return d};
  return `${lg}<div class="gf dgm" role="img" aria-label="${esc(g.judul)}"><div class="gy">${t.map(v=>`<span class="${v<0?'neg':''}" style="bottom:${h(v)}%">${sb[fm](v)}</span>`).join('')}</div><div class="gp">${t.map(v=>`<i class="${v?'':'nol'}" style="bottom:${h(v)}%"></i>`).join('')}${grs?`<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${g.S.map((s,i)=>`<path class="s${i+1}" d="${jalur(s)}"/>`).join('')}</svg>`:''}<div class="gk">${g.K.map((k,i)=>`<div class="gc" tabindex="0" data-tip="${esc([g.N?.[i]||k,...g.S.map(s=>`${s.n}: ${ok(s.v[i])?pjg[fm](s.v[i]):'belum ada'}`)].join('\n'))}">${g.S.map((s,j)=>{const v=s.v[i];if(!ok(v))return'';return grs?`<u class="s${j+1}" style="bottom:${h(v)}%"></u>`:`<s class="s${j+1} ${v<0?'mns':''}" style="left:calc(50% + ${j-ns/2}*min(20px,${80/ns}%));width:calc(min(20px,${80/ns}%) - 2px);bottom:${h(Math.min(v,0))}%;height:${Math.abs(v)/(at-bw)*100}%"></s>`}).join('')}</div>`).join('')}</div></div><div class="gx">${g.K.map((k,i)=>`<span>${i%tiap?'':esc(k)}</span>`).join('')}</div></div>`}

// ---- di cetakan: digambar ke daftar gambar yang sama dengan teks dan garis. Mengembalikan tingginya ----
// ['p', titik, warna isi, warna garis, tebal]
const TC=g=>g.L?Math.max(46,isi(g).length*6.4+4):50;
function cetak(op,g,x,y,w){const fm=g.fm||'rp',t=(v,px,py,z=7.5,b=0,al='l',c=INK)=>op.push(['t',px,py,z,b,String(v),al,c]),lipat=ERP.cetak.lipat;t(g.judul,x,y+3,9.5,1);let a=y+4.6;if(g.ket){t(g.ket,x,a+2.4,7.8,0,'l',MUT);a+=4}a+=2;const H=TC(g);
  if(hampa(g)){t(kosong,x+w/2,a+H/2,8.5,0,'c',MUT);return}
  if(g.L){const l=isi(g),T=l.reduce((q,p)=>q+p[1],0),r=Math.min(H/2,23),cx=x+r+2,cy=a+H/2,lx=cx+r+9,tg=6.4;let s=0;const pt=(q,rr)=>[cx+rr*Math.sin(q*2*Math.PI),cy-rr*Math.cos(q*2*Math.PI)];
    l.forEach((p,i)=>{const d=p[1]/T,m=Math.max(2,Math.ceil(d*90)),L=[];for(let k=0;k<=m;k++)L.push(pt(s+d*k/m,r));for(let k=m;k>=0;k--)L.push(pt(s+d*k/m,r*.62));op.push(['p',L,p[2]||W[p[3]],l.length>1?'#ffffff':null,.55]);s+=d});
    if(g.tengah){t(g.tengah[0],cx,cy-.8,6.8,0,'c',MUT);t(g.tengah[1],cx,cy+3.4,9,1,'c')}
    const ty=cy-(l.length-1)*tg/2,kn=Math.min(x+w,lx+96),vw=Math.max(...l.map(p=>ERP.ukurTeks(pjg[fm](p[1]),8.2,0))),nw=kn-13-vw-2-lx-4.6,nmP=s=>{const q=lipat(s,8.2,0,nw);return q.length>1?(lipat(s,8.2,0,nw-3)[0]||'')+'...':q[0]||''};l.forEach((p,i)=>{const b=ty+i*tg;op.push(['r',lx,b-2.1,2.8,2.8,p[2]||W[p[3]]]);t(nmP(p[0]),lx+4.6,b+.3,8.2);t(pjg[fm](p[1]),kn-13,b+.3,8.2,0,'r');t(f(p[1]/T*100,1)+'%',kn,b+.3,8.2,1,'r')});const cm=catatanMinus(g);if(cm)t(lipat(cm,7,0,w)[0],x,a+H+2.6,7,0,'l','#b3202b');return}
  const{at,bw,t:sk}=skala(g),n=g.K.length,ns=g.S.length,grs=jenis(g)==='garis';if(ns>1){let q=x+12;g.S.forEach((s,i)=>{op.push(['r',q,a+(grs?.9:0),grs?5:2.6,grs?.7:2.6,W[i]]);t(s.n,q+(grs?6.4:4),a+2.3,7.8);q+=ERP.ukurTeks(s.n,7.8,0)+(grs?11:9)});a+=5}
  const gy=a+1.5,gh=H-(ns>1?11:6),gx=x+12,ujung=grs?16:0,gw=w-12-ujung,h=v=>gy+gh-(v-bw)/(at-bw)*gh,lb=gw/n,tiap=Math.ceil(9.5/lb);for(const v of sk){op.push(['r',gx,h(v)-.06,gw,v?.12:.22,v?GRS:'#9aa1ad']);t(sb[fm](v),gx-1.6,h(v)+.9,6.8,0,'r',v<0?'#b3202b':MUT)}g.K.forEach((k,i)=>i%tiap||t(k,gx+lb*(i+.5),gy+gh+4,6.8,0,'c',MUT));
  if(grs){const U=[];g.S.forEach((s,i)=>{let L=[];const tutup=()=>{if(L.length>1)op.push(['p',L,null,W[i],.6]);L=[]};s.v.forEach((v,j)=>ok(v)?L.push([gx+lb*(j+.5),h(v)]):tutup());tutup();s.v.forEach((v,j)=>{if(!ok(v))return;const X=gx+lb*(j+.5),Y=h(v),P=[];for(let k=0;k<14;k++)P.push([X+.85*Math.cos(k/7*Math.PI),Y+.85*Math.sin(k/7*Math.PI)]);op.push(['p',P,W[i],'#ffffff',.3])});const j=s.v.findLastIndex(ok);if(j>=0)U.push([h(s.v[j]),sb[fm](s.v[j]),gx+lb*(j+.5),s.v[j]<0?'#b3202b':INK])});
    U.sort((p,q)=>p[0]-q[0]);for(let k=1;k<U.length;k++)if(U[k][0]-U[k-1][0]<3)U[k][0]=U[k-1][0]+3;for(const u of U)t(u[1],Math.max(u[2]+2,gx+gw-lb/2+2),u[0]+.9,7.2,1,'l',u[3])}
  else{const bw1=Math.min(9,lb*.78/ns);g.S.forEach((s,i)=>s.v.forEach((v,j)=>{if(!ok(v)||!v)return;const X=gx+lb*(j+.5)+(i-ns/2)*bw1;op.push(['r',X+.2,Math.min(h(v),h(0)),bw1-.4,Math.max(.15,Math.abs(h(v)-h(0))),W[i]]);if(ERP.ukurTeks(sb[fm](v),6.4,0)<bw1+(ns>1?-.3:3))t(sb[fm](v),X+bw1/2,v<0?h(v)+2.8:h(v)-1,6.4,0,'c',v<0?'#b3202b':INK)}))}}
ERP.diagram={layar,cetak,tinggi:g=>TC(g)+(g.ket?4:0)+(catatanMinus(g)?4:0)+10,warna:W};
}
// Angka minus selalu merah, di tabel, kartu, dan jendela mana pun, tanpa setiap menu harus mengaturnya sendiri
{
const POLA=/^(\((Rp)?[\d.,]+\)|-(Rp)?\d[\d.,]*(%|x| (rb|jt|M|hari))?)$/,PILIH=['td.r','td.r b','td.r small','.angka','.jmt b','.rinci dd','.rinci dd b'].flatMap(s=>['main '+s,'dialog '+s]).join(',');let t=0;
const warnai=()=>{t=0;for(const e of document.querySelectorAll(PILIH))if(!e.firstElementChild&&!e.classList.contains('neg')&&POLA.test(e.textContent.trim()))e.classList.add('neg')};
new MutationObserver(()=>{t||=requestAnimationFrame(warnai)}).observe(document.body,{childList:true,subtree:true});
}
