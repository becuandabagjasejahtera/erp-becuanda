// Hanya untuk PT selain PT pertama. Kodenya sama persis untuk semua PT; yang berbeda hanya server datanya (pt.json).
// Semua PT memakai domain yang sama, jadi simpanan di browser diberi tanda PT supaya login, logo, dan antrean kasir tidak tertukar.
(()=>{const p=PT.kode+'/',S=Storage.prototype,k2=k=>/^erp-(?!cetak-|oto-cetak)/.test(k=String(k))?p+k:k;
for(const f of['getItem','setItem','removeItem']){const asli=S[f];S[f]=function(k,...x){return asli.call(this,k2(k),...x)}}})();
