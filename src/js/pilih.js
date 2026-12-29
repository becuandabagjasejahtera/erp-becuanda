// Daftar pilihan di bawah isian. Browser menampilkan <datalist> dengan bentuk dan letak yang berbeda-beda (kadang di samping), jadi di sini diganti daftar sendiri.
// Halaman tetap menulis <input list="..."> dan <datalist> seperti biasa; memilih sama dengan mengetik nilainya (event input lalu change).
{
const{esc,nk}=ERP,MAKS=60;let E=null,L=[],n=-1,W=null,saring='';
const daftar=e=>document.getElementById(e.dataset.dl),punya=e=>e?.tagName==='INPUT'&&(e.hasAttribute('list')||e.dataset.dl);
const kotak=()=>{const w=E.closest('dialog')||document.body;if(!W){W=document.createElement('div');W.className='ddp plh';W.id='plh';W.setAttribute('role','listbox');W.addEventListener('mousedown',e=>e.preventDefault());W.addEventListener('click',e=>{const b=e.target.closest('[data-pi]');if(b){e.stopPropagation();pilih(+b.dataset.pi)}})}if(W.parentNode!==w)w.append(W);return W};
const tutup=()=>{if(!E)return;E.setAttribute('aria-expanded','false');E=null;n=-1;if(W)W.hidden=true};
function letak(){if(!E||!W||W.hidden)return;if(!E.isConnected)return tutup();const r=E.getBoundingClientRect();if(!r.width)return tutup();W.style.width=Math.min(Math.max(r.width,240),innerWidth-24)+'px';W.style.left=Math.max(12,Math.min(r.left,innerWidth-W.offsetWidth-12))+'px';const h=W.offsetHeight;W.style.top=(r.bottom+h+8>innerHeight&&r.top>h+8?r.top-h-4:r.bottom+4)+'px'}
function gambar(){const d=E&&daftar(E);if(!d)return tutup();const s=saring.toLowerCase().split(/\s+/).filter(Boolean),k=nk(saring);let lebih=false;L=[];for(const o of d.options){const t=o.label===o.value?'':o.textContent.trim(),x=(o.value+' '+t).toLowerCase();if(k&&!s.every(w=>x.includes(w))&&!nk(x).includes(k))continue;if(L.length>=MAKS){lebih=true;break}L.push({v:o.value,t})}
  if(!L.length||L.length===1&&nk(L[0].v)===nk(E.value))return void(kotak().hidden=true);const w=kotak();if(n>=L.length)n=-1;
  w.innerHTML=`<div class="ddl">${L.map((o,i)=>`<button type="button" class="op" tabindex="-1" role="option" data-pi="${i}" aria-selected="${i===n}"><span>${esc(o.v)}${o.t?`<small>${esc(o.t)}</small>`:''}</span></button>`).join('')}${lebih?'<p class="mut">Ketik lebih lengkap untuk mempersempit.</p>':''}</div>`;w.hidden=false;E.setAttribute('aria-expanded','true');letak()}
function buka(e,s=''){if(e.disabled||e.readOnly)return;if(e.hasAttribute('list')){e.dataset.dl=e.getAttribute('list');e.removeAttribute('list');e.setAttribute('role','combobox');e.setAttribute('autocomplete','off')}if(E!==e)n=-1;E=e;saring=s;gambar()}
function pilih(i){const e=E,o=L[i];if(!e||!o)return;tutup();e.value=o.v;diam=true;e.dispatchEvent(new Event('input',{bubbles:true}));if(e.isConnected)e.dispatchEvent(new Event('change',{bubbles:true}));diam=false}
let diam=false;
// dibuka saat isiannya dipilih: semua pilihan tampil. Saat mengetik: disaring
document.addEventListener('focusin',e=>{if(punya(e.target)){if(!diam)buka(e.target,'')}else if(E&&!W?.contains(e.target))tutup()});
document.addEventListener('focusout',e=>{if(e.target===E)tutup()});
document.addEventListener('mousedown',e=>{if(punya(e.target)&&e.target===document.activeElement&&(!E||W?.hidden))buka(e.target,'')});
document.addEventListener('input',e=>{const t=e.target;if(diam||!punya(t))return;if(t===document.activeElement)queueMicrotask(()=>{if(t.isConnected&&t===document.activeElement&&t.value)buka(t,t.value);else if(t.isConnected&&t===document.activeElement)buka(t,'')})});
document.addEventListener('keydown',e=>{if(!E||e.target!==E||!W||W.hidden)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();n=(n+(e.key==='ArrowDown'?1:-1)+L.length+(n<0&&e.key==='ArrowUp'?1:0))%L.length;for(const b of W.querySelectorAll('[data-pi]'))b.setAttribute('aria-selected',+b.dataset.pi===n);W.querySelector('[aria-selected=true]')?.scrollIntoView({block:'nearest'})}
  else if(e.key==='Enter'&&n>=0){e.preventDefault();e.stopImmediatePropagation();pilih(n)}else if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();W.hidden=true}else if(e.key==='Enter')W.hidden=true},true);
document.addEventListener('scroll',e=>{if(E&&!W?.contains(e.target))letak()},true);addEventListener('resize',letak);addEventListener('hashchange',tutup);
}
