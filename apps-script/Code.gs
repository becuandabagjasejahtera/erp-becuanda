/**
 * ERP BECUANDA: penghubung web ERP dengan Google Sheets.
 * Dipasang di spreadsheet lewat Extensions > Apps Script. Dikirim otomatis dari GitHub, jangan diubah di sini.
 * Sheet COA: akun di kolom A sampai Q, akun arus kas di kolom R sampai U, data mulai baris 4.
 * Baris yang punya kode tetapi belum punya nama adalah slot kosong: tidak tampil di web, dan dipakai
 * saat akun dengan kode itu dibuat. Rumus, format, dan daftar pilihan di sheet tidak diubah.
 */
var COA = 'COA', AWAL = 4, LOG = 'Log ERP';

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('ERP BECUANDA')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function muatCoa() { return JSON.stringify(bacaCoa_(sheet_())); }

/** isi: JSON {akun:{kunci:{...}}, cf:{id:{...}}} berisi perubahan saja. Mengembalikan data terbaru. */
function simpanCoa(isi) {
  return terkunci_(function () {
    var ubah = JSON.parse(isi), sh = sheet_(), d = bacaCoa_(sh), ringkas = [];
    if (ubah.cf) { d.cf = terapkan_(d.cf, ubah.cf, function (c) { return c.id; }, ringkas, periksaCf_); }
    if (ubah.akun) { d.akun = terapkan_(d.akun, ubah.akun, function (a) { return kunci_(a.kode); }, ringkas, function (a) { periksaAkun_(a, d); }); periksaKode_(d.akun); }
    if (ubah.cf) { tulisCf_(sh, ubah.cf, d.cf); SpreadsheetApp.flush(); }
    if (ubah.akun) tulisAkun_(sh, ubah.akun, d.akun);
    catat_('COA', ringkas);
    SpreadsheetApp.flush();
    return JSON.stringify(bacaCoa_(sh));
  });
}
function terkunci_(kerja) { // satu orang menyimpan pada satu waktu
  var kunciTulis = LockService.getDocumentLock();
  if (!kunciTulis.tryLock(20000)) throw new Error('Sedang ada yang menyimpan. Coba lagi sebentar.');
  try { return kerja(); } finally { kunciTulis.releaseLock(); }
}

// ---------- baca ----------
function sheet_() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(COA);
  if (!sh) throw new Error('Sheet COA tidak ditemukan.');
  if (String(sh.getRange(3, 3).getValue()).trim() !== 'Kode' || String(sh.getRange(3, 18).getValue()).trim() !== 'Nomor Akun') throw new Error('Judul kolom sheet COA berubah. Kode harus di C3 dan Nomor Akun di R3.');
  return sh;
}
function teks_(x) { return String(x === null || x === undefined ? '' : x).replace(/\s+/g, ' ').trim(); }
function kunci_(k) { return 'k' + String(k).replace(/\./g, '_'); }
function cf_(x) { return teks_(x).split('|').map(function (s) { return s.trim(); }).filter(String).join(' | '); }
function idCf_(kode, nama) { return kunci_(teks_(kode)) + '~' + teks_(nama); }
function bacaCoa_(sh) {
  var n = Math.max(1, sh.getLastRow() - AWAL + 1), v = sh.getRange(AWAL, 1, n, 33).getValues(), akun = [], cf = [], type2 = [], analisis = [], adaCf = {};
  v.forEach(function (r) {
    if (teks_(r[2]) && teks_(r[3])) akun.push({ kode: teks_(r[2]).replace(/\s/g, ''), nama: teks_(r[3]), account: /^sub/i.test(r[5]) ? 'Sub' : 'Head', tipe: teks_(r[6]), type2: teks_(r[7]), pos: teks_(r[8]).toUpperCase(), saldo: teks_(r[9]).toUpperCase(), kasbank: !!teks_(r[10]), awal: Number(r[11]) || 0, cfd: cf_(r[13]), cfk: cf_(r[14]), analisis: teks_(r[15]), nonaktif: /^nonaktif$/i.test(teks_(r[16])) });
    var id = idCf_(r[17], r[18]);
    if (teks_(r[17]) && teks_(r[18]) && !adaCf[id]) { adaCf[id] = 1; cf.push({ id: id, kode: teks_(r[17]), nama: teks_(r[18]), kelompok: teks_(r[20]) }); }
    if (teks_(r[24]) && analisis.indexOf(teks_(r[24])) < 0) analisis.push(teks_(r[24]));
    if (teks_(r[31]) && type2.indexOf(teks_(r[31])) < 0) type2.push(teks_(r[31]));
  });
  return { akun: akun, cf: cf, type2: type2, analisis: analisis };
}

// ---------- ubah ----------
function terapkan_(daftar, ubah, idDari, ringkas, periksa) {
  var peta = {}, urut = [];
  daftar.forEach(function (x) { var k = idDari(x); if (!(k in peta)) urut.push(k); peta[k] = x; });
  Object.keys(ubah).forEach(function (k) {
    var u = ubah[k], lama = peta[k];
    if (u.hapus) { if (lama) { ringkas.push('Hapus ' + lama.kode + ' ' + lama.nama); delete peta[k]; } return; }
    if (u.buat && lama) throw new Error('Kode ' + lama.kode + ' baru saja dipakai untuk ' + lama.nama + '. Muat ulang halaman, lalu pakai kode lain.');
    var baru = {}; [lama || {}, u].forEach(function (o) { Object.keys(o).forEach(function (f) { baru[f] = o[f]; }); });
    delete baru.hapus; delete baru.buat; periksa(baru);
    if (!lama && urut.indexOf(k) < 0) urut.push(k);
    baru.kunci = k; peta[k] = baru; ringkas.push((lama ? 'Ubah ' : 'Tambah ') + baru.kode + ' ' + baru.nama);
  });
  return urut.filter(function (k) { return peta[k]; }).map(function (k) { return peta[k]; });
}
function periksaAkun_(a, d) {
  var s = 'Akun ' + a.kode + ': ';
  if (!/^[1-9]$|^[1-9]\.\d+-(\d+(-\d+)*)?$/.test(a.kode)) throw new Error(s + 'format kode belum benar.');
  if (!teks_(a.nama) || String(a.nama).length > 150) throw new Error(s + 'nama kosong atau terlalu panjang.');
  if (['Head', 'Sub'].indexOf(a.account) < 0 || ['LPK', 'LR'].indexOf(a.pos) < 0 || ['D', 'C'].indexOf(a.saldo) < 0) throw new Error(s + 'Account, Pos, atau Saldo belum benar.');
  if (a.type2 && d.type2.indexOf(a.type2) < 0) throw new Error(s + 'Type2 "' + a.type2 + '" tidak ada di daftar pilihan sheet COA.');
  if (a.analisis && d.analisis.indexOf(a.analisis) < 0) throw new Error(s + 'Analisis "' + a.analisis + '" tidak ada di daftar pilihan sheet COA.');
  [a.cfd, a.cfk].forEach(function (x) { if (x && !d.cf.some(function (c) { return c.kode + ' | ' + c.nama === x; })) throw new Error(s + 'akun arus kas "' + x + '" tidak ada.'); });
  if (typeof a.awal !== 'number' || !isFinite(a.awal)) throw new Error(s + 'saldo awal harus angka.');
}
function periksaCf_(c) {
  if (!/^[ABC](\d(\.\d{3})?)?$/.test(c.kode)) throw new Error('Nomor arus kas ' + c.kode + ' belum benar.');
  if (!teks_(c.nama) || String(c.nama).length > 150) throw new Error('Nama akun arus kas ' + c.kode + ' kosong atau terlalu panjang.');
}
function periksaKode_(l) { var ada = {}; l.forEach(function (a) { if (ada[a.kode]) throw new Error('Kode ' + a.kode + ' ada dua kali di sheet COA. Perbaiki di sheet dulu.'); ada[a.kode] = 1; }); }

// ---------- tulis ----------
function aman_(x) { x = teks_(x); return x === '' ? '' : "'" + x; }             // tanda petik: teks tidak dibaca sebagai rumus atau tanggal
function urutKode_(k) { return (k.match(/[A-Z]|\d+|[.\-]/g) || []).map(function (x) { return /\d/.test(x) ? ('00000' + x).slice(-5) : x === "." ? "!" : x === "-" ? "#" : x; }).join(''); }
function pas_(sh, kolom, nilai) { // samakan dengan tulisan di daftar pilihan sheet, misalnya "c" dan "C"
  var v = sh.getRange(AWAL, kolom, 10, 1).getValues();
  for (var i = 0; i < v.length; i++) if (teks_(v[i][0]).toUpperCase() === String(nilai).toUpperCase()) return teks_(v[i][0]);
  return nilai;
}
function tulisan_(x) { return typeof x === 'string' ? aman_(x) : x; }
function sisip_(baris, kode, kolomKode) { // letak baris baru supaya kode tetap berurutan
  var u = urutKode_(kode), akhir = 0;
  for (var i = 0; i < baris.length; i++) { var k = teks_(baris[i][kolomKode]); if (!k) continue; if (urutKode_(k) > u) return i; akhir = i + 1; }
  return akhir;
}
/** Menulis baris yang berubah saja. Kalau ada baris yang disisipkan, semua baris di bawahnya ikut ditulis ulang. blok: [[kolom mulai, jumlah], ...] */
function tulisBlok_(sh, baris, kena, mulai, blok, asal) {
  var no = [], n = baris.length;
  for (var i = 0; i < n; i++) if (kena.indexOf(baris[i]) >= 0 || i >= mulai) no.push(i);
  if (!no.length) return [];
  if (AWAL + n - 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), AWAL + n - 1 - sh.getMaxRows());
  for (var a = 0; a < no.length;) {
    var b = a; while (b + 1 < no.length && no[b + 1] === no[b] + 1) b++;
    blok.forEach(function (x) { sh.getRange(AWAL + no[a], x[0], b - a + 1, x[1]).setValues(baris.slice(no[a], no[b] + 1).map(function (r) { return r.slice(x[0] - asal, x[0] - asal + x[1]).map(tulisan_); })); });
    a = b + 1;
  }
  return no;
}
function tulisAkun_(sh, ubah, l) {
  var akhir = 0, kena = [], mulai = Infinity, peta = {}, semua = sh.getRange(AWAL, 1, Math.max(1, sh.getLastRow() - AWAL + 1), 17).getValues();
  semua.forEach(function (r, i) { if (teks_(r[2])) akhir = i + 1; });
  var baris = semua.slice(0, akhir); l.forEach(function (a) { peta[kunci_(a.kode)] = a; });
  Object.keys(ubah).forEach(function (k) {
    var a = peta[k], cocok = baris.filter(function (r) { return kunci_(teks_(r[2]).replace(/\s/g, '')) === k; });
    var r = cocok.filter(function (r) { return teks_(r[3]); })[0] || cocok[0];
    if (!a) { if (r) { r[3] = ''; r[11] = ''; r[16] = ''; kena.push(r); } return; }     // dihapus: kodenya tetap jadi slot kosong
    if (!r) { r = []; for (var i = 0; i < 17; i++) r.push(''); r[2] = a.kode; var di = sisip_(baris, a.kode, 2); baris.splice(di, 0, r); mulai = Math.min(mulai, di < baris.length - 1 ? di : Infinity); }
    r[3] = a.nama; r[5] = a.account + ' Account'; r[6] = a.tipe; r[7] = a.type2; r[8] = a.pos; r[9] = pas_(sh, 26, a.saldo); r[10] = a.kasbank ? 'Kas & Bank' : ''; r[11] = a.awal || '';
    r[13] = a.cfd; r[14] = a.cfk; r[15] = a.analisis; r[16] = a.nonaktif ? 'Nonaktif' : ''; kena.push(r);
  });
  if (l.some(function (a) { return a.nonaktif; }) && !teks_(sh.getRange(3, 17).getValue())) sh.getRange(3, 17).setValue('Status');
  tulisBlok_(sh, baris, kena, mulai, [[3, 2], [6, 7], [14, 4]], 1);
  for (var i = akhir; i < baris.length; i++) { // baris yang baru dipakai: lengkapi rumusnya
    var b = AWAL + i;
    sh.getRange(b, 1, 1, 2).setFormulas([['=ROW(B' + b + ')', '=LEFT(C' + b + ',3)&"-"']]); sh.getRange(b, 5).setFormula('=C' + b + '&" | "&D' + b);
  }
}
function tulisCf_(sh, ubah, l) {
  var akhir = 0, kena = [], mulai = Infinity, semua = sh.getRange(AWAL, 18, Math.max(1, sh.getLastRow() - AWAL + 1), 4).getValues();
  semua.forEach(function (r, i) { if (teks_(r[0])) akhir = i + 1; });
  var baris = semua.slice(0, akhir), asal = baris.map(function (r) { return idCf_(r[0], r[1]); }), awal = baris.slice(), pakai = {};
  l.forEach(function (c) { pakai[c.kunci] = c; });
  Object.keys(ubah).forEach(function (k) {
    var c = pakai[k], ada = awal.filter(function (r, i) { return teks_(r[1]) && asal[i] === k; });   // satu akun bisa tertulis di beberapa baris
    if (!c) { ada.forEach(function (r) { r[1] = ''; kena.push(r); }); return; }
    if (!ada.length) {
      var r = baris.filter(function (r) { return teks_(r[0]) === c.kode && !teks_(r[1]); })[0];
      if (!r) { r = ['', '', '', '']; var di = sisip_(baris, c.kode, 0); baris.splice(di, 0, r); mulai = Math.min(mulai, di < baris.length - 1 ? di : Infinity); }
      ada = [r];
    }
    ada.forEach(function (r) { r[0] = c.kode; r[1] = c.nama; r[3] = c.kelompok; kena.push(r); });
  });
  tulisBlok_(sh, baris, kena, mulai, [[18, 2], [21, 1]], 18).forEach(function (i) {
    var b = AWAL + i, sel = sh.getRange(b, 20); if (teks_(baris[i][0])) sel.setFormula('=R' + b + '&" | "&S' + b); else sel.clearContent();
  });
}
function catat_(menu, ringkas) {
  if (!ringkas.length) return;
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(LOG);
  if (!sh) { sh = ss.insertSheet(LOG, ss.getNumSheets()); sh.appendRow(['Waktu', 'Pengguna', 'Menu', 'Perubahan']); sh.setFrozenRows(1); }
  var siapa = ''; try { siapa = Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail(); } catch (e) { }
  sh.appendRow([new Date(), siapa || 'Tidak diketahui', menu, aman_(ringkas.slice(0, 20).join('; ') + (ringkas.length > 20 ? '; dan ' + (ringkas.length - 20) + ' lainnya' : ''))]);
}

// ========== Database Produk ==========
// Kolom A nama, B kode, C sampai AB centang proses (nama proses di baris 3), AC barcode (rumus), AD harga jual, AE HPP, AF harga marketplace.
var PRODUK = 'Database Produk';
function muatProduk() { return JSON.stringify(bacaProduk_(sheetProduk_())); }
function simpanProduk(isi) {
  return terkunci_(function () {
    var ubah = JSON.parse(isi).produk || {}, sh = sheetProduk_(), d = bacaProduk_(sh), ringkas = [];
    d.produk = terapkan_(d.produk, ubah, function (p) { return kunciProduk_(p.kode); }, ringkas, function (p) { periksaProduk_(p, d.proses); });
    tulisProduk_(sh, ubah, d.produk);
    catat_('Database Produk', ringkas);
    SpreadsheetApp.flush();
    return JSON.stringify(bacaProduk_(sh));
  });
}
function sheetProduk_() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PRODUK);
  if (!sh) throw new Error('Sheet Database Produk tidak ditemukan.');
  var j = sh.getRange(3, 1, 1, 32).getValues()[0];
  if (teks_(j[0]) !== 'Nama Barang' || teks_(j[1]) !== 'Kode Produk' || teks_(j[29]) !== 'Harga Jual' || teks_(j[30]) !== 'HPP' || teks_(j[31]) !== 'Harga Jual Marketplace') throw new Error('Judul kolom sheet Database Produk berubah. Nama Barang harus di A3, Kode Produk di B3, dan harga di AD3 sampai AF3.');
  return sh;
}
function kunciProduk_(k) { return 'p' + String(k).toUpperCase().replace(/\s+/g, '').replace(/[^A-Z0-9]/g, function (c) { return '_' + c.charCodeAt(0).toString(16); }); }
function judulProses_(sh) { return sh.getRange(3, 3, 1, 26).getValues()[0].map(function (x) { x = teks_(x); return x.charAt(0) === '#' ? '' : x; }); }
function barisProduk_(sh) { // baris terakhir yang berisi; rumus kosong di bawahnya tidak dihitung
  var v = sh.getRange(AWAL, 1, Math.max(1, sh.getLastRow() - AWAL + 1), 2).getValues(), n = 0;
  v.forEach(function (r, i) { if (teks_(r[0]) || teks_(r[1])) n = i + 1; });
  return n;
}
function bacaProduk_(sh) {
  var j = judulProses_(sh), n = barisProduk_(sh), v = n ? sh.getRange(AWAL, 1, n, 32).getValues() : [], produk = [];
  v.forEach(function (r) {
    if (!teks_(r[0]) || !teks_(r[1])) return;
    produk.push({ kode: teks_(r[1]), nama: teks_(r[0]), proses: j.filter(function (x, i) { return x && r[2 + i] === true; }), jual: Number(r[29]) || 0, hpp: Number(r[30]) || 0, mp: Number(r[31]) || 0 });
  });
  return { produk: produk, proses: j.filter(String) };
}
function periksaProduk_(p, proses) {
  var s = 'Produk ' + p.kode + ': ';
  if (!/^[A-Za-z0-9 ._\/-]{1,40}$/.test(p.kode || '')) throw new Error(s + 'format kode belum benar.');
  if (!teks_(p.nama) || String(p.nama).length > 200) throw new Error(s + 'nama kosong atau terlalu panjang.');
  ['jual', 'hpp', 'mp'].forEach(function (k) { p[k] = p[k] || 0; if (typeof p[k] !== 'number' || !isFinite(p[k]) || p[k] < 0) throw new Error(s + 'harga harus angka dan tidak boleh minus.'); });
  p.proses = p.proses || [];
  p.proses.forEach(function (x) { if (proses.indexOf(x) < 0) throw new Error(s + 'proses "' + x + '" tidak ada di judul kolom sheet.'); });
}
function tulisProduk_(sh, ubah, l) {
  var j = judulProses_(sh), kena = [], baru = [], peta = {}, ada = {}, n = barisProduk_(sh), kosong = 0;
  var baris = n ? sh.getRange(AWAL, 1, n, 32).getValues() : [];
  l.forEach(function (p) { peta[kunciProduk_(p.kode)] = p; });
  baris.forEach(function (r) { if (teks_(r[1])) { var k = kunciProduk_(teks_(r[1])); if (!ada[k]) ada[k] = r; } });
  Object.keys(ubah).forEach(function (k) {
    var p = peta[k], r = ada[k];
    if (!p) { if (r) { r[0] = r[1] = r[29] = r[30] = r[31] = ''; j.forEach(function (x, i) { r[2 + i] = false; }); kena.push(r); } return; }
    if (!r) { // pakai baris kosong pertama, atau tambah di bawah
      while (kosong < baris.length && (teks_(baris[kosong][0]) || teks_(baris[kosong][1]))) kosong++;
      if (kosong === baris.length) { r = []; for (var i = 0; i < 32; i++) r.push(''); baris.push(r); } else r = baris[kosong];
      baru.push(kosong);
    }
    r[0] = p.nama; r[1] = p.kode; r[29] = p.jual || ''; r[30] = p.hpp || ''; r[31] = p.mp || '';
    j.forEach(function (x, i) { r[2 + i] = !!x && p.proses.indexOf(x) >= 0; });
    kena.push(r);
  });
  tulisBlok_(sh, baris, kena, Infinity, [[1, 28], [30, 3]], 1);
  if (!baru.length) return;
  var a = Math.min.apply(null, baru), z = Math.max.apply(null, baru), f = sh.getRange(AWAL + a, 29, z - a + 1, 1).getFormulas(); // rumus barcode
  baru.forEach(function (i) { if (!f[i - a][0]) sh.getRange(AWAL + i, 29).setFormula('="*"&B' + (AWAL + i) + '&"*"'); });
}

// ========== Proses Produksi ==========
// Sheet Nama Proses: A no, B nama, D gabungan (rumus). Judul kolom C3 sampai AB3 di Database Produk dan daftar I5 di database_harga_makloon berupa rumus ke sheet ini.
var PROSES = 'Nama Proses', MAKLOON = 'database_harga_makloon', MAKS_PROSES = 26;
function muatProses() { return JSON.stringify({ proses: bacaProses_(sheetProses_()) }); }
function simpanProses(isi) {
  return terkunci_(function () {
    var ubah = JSON.parse(isi).proses || {}, sh = sheetProses_(), lama = bacaProses_(sh), ringkas = [], dari = {};
    lama.forEach(function (p) { dari['x' + p.kode] = penuhProses_(p); });
    Object.keys(ubah).forEach(function (k) { var u = ubah[k]; if (u.cek && !lama.some(function (p) { return 'x' + p.kode === k && p.nama === u.cek; })) throw new Error('Daftar proses baru saja diubah orang lain. Muat ulang halaman, lalu coba lagi.'); });
    var baru = terapkan_(lama, ubah, function (p) { return 'x' + p.kode; }, ringkas, periksaNamaProses_);
    var kode = {}, nama = {};
    baru.forEach(function (p) {
      p.nama = teks_(p.nama); p.asal = dari[p.kunci || 'x' + p.kode] || '';
      if (kode[p.kode]) throw new Error('No ' + p.kode + ' dipakai dua kali.'); kode[p.kode] = 1;
      if (nama[p.nama.toLowerCase()]) throw new Error('Nama proses ' + p.nama + ' dipakai dua kali.'); nama[p.nama.toLowerCase()] = 1;
    });
    if (baru.length > MAKS_PROSES) throw new Error('Maksimal ' + MAKS_PROSES + ' proses.');
    baru.sort(function (a, b) { var x = a.kode.split('_'), y = b.kode.split('_'); return x[0] - y[0] || (x[1] || 0) - (y[1] || 0); });
    var makloon = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(MAKLOON), nm = makloon ? Math.max(0, makloon.getLastRow() - 4) : 0, tarif = nm ? makloon.getRange(5, 5, nm, 1).getValues() : [];
    prosesDiProduk_(baru, tarif); // diperiksa dulu, baru semuanya ditulis
    tulisProses_(sh, baru);
    if (makloon) {
      var ke = {}, ganti = false; baru.forEach(function (p) { if (p.asal) ke[p.asal] = penuhProses_(p); });
      tarif.forEach(function (r) { var t = ke[teks_(r[0])]; if (t && t !== r[0]) { r[0] = t; ganti = true; } });
      var daftar = []; for (var i = 0; i < MAKS_PROSES; i++) daftar.push([rumusProses_(i)]);
      if (makloon.getMaxRows() < 4 + MAKS_PROSES) makloon.insertRowsAfter(makloon.getMaxRows(), MAKS_PROSES);
      makloon.getRange(5, 9, MAKS_PROSES, 1).setFormulas(daftar); SpreadsheetApp.flush();
      if (ganti) makloon.getRange(5, 5, nm, 1).setValues(tarif.map(function (r) { return [aman_(r[0])]; }));
    }
    catat_('Proses Produksi', ringkas);
    SpreadsheetApp.flush();
    return JSON.stringify({ proses: bacaProses_(sh) });
  });
}
function rumusProses_(i) { var b = AWAL + i, s = "'" + PROSES + "'!"; return '=IFERROR(IF(' + s + 'B' + b + '="","",' + s + 'A' + b + '&"_"&' + s + 'B' + b + '),"")'; }
function penuhProses_(p) { return p.kode + '_' + teks_(p.nama); }
function sheetProses_() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PROSES);
  if (!sh) throw new Error('Sheet Nama Proses tidak ditemukan.');
  if (teks_(sh.getRange(3, 1).getValue()) !== 'No' || teks_(sh.getRange(3, 2).getValue()) !== 'Nama Proses') throw new Error('Judul kolom sheet Nama Proses berubah. No harus di A3 dan Nama Proses di B3.');
  return sh;
}
function bacaProses_(sh) {
  return sh.getRange(AWAL, 1, Math.max(1, sh.getLastRow() - AWAL + 1), 2).getValues().filter(function (r) { return teks_(r[0]) && teks_(r[1]); }).map(function (r) { return { kode: teks_(r[0]), nama: teks_(r[1]) }; });
}
function periksaNamaProses_(p) {
  if (!/^[1-9]\d?(_\d{2})?$/.test(p.kode || '')) throw new Error('No proses harus seperti 4 atau 4_01.');
  if (!teks_(p.nama) || String(p.nama).length > 60) throw new Error('Nama proses kosong atau terlalu panjang.');
}
function tulisProses_(sh, l) {
  var lama = 0, n = l.length;
  sh.getRange(AWAL, 1, Math.max(1, sh.getLastRow() - AWAL + 1), 2).getValues().forEach(function (r, i) { if (teks_(r[0]) || teks_(r[1])) lama = i + 1; });
  if (n) {
    sh.getRange(AWAL, 1, n, 2).setValues(l.map(function (p) { return [aman_(p.kode), aman_(p.nama)]; }));
    sh.getRange(AWAL, 4, n, 1).setFormulas(l.map(function (p, i) { return ['=A' + (AWAL + i) + '&"_"&B' + (AWAL + i)]; }));
  }
  if (lama > n) { sh.getRange(AWAL + n, 1, lama - n, 2).clearContent(); sh.getRange(AWAL + n, 4, lama - n, 1).clearContent(); }
}
/** Menata ulang kolom proses di Database Produk. Centang setiap produk ikut pindah ke kolom proses yang sama. */
function prosesDiProduk_(baru, tarif) {
  var sh = sheetProduk_(), j = judulProses_(sh), n = barisProduk_(sh), v = n ? sh.getRange(AWAL, 3, n, MAKS_PROSES).getValues() : [], i;
  var tetap = {}; baru.forEach(function (p) { if (p.asal) tetap[p.asal] = 1; });
  j.forEach(function (x, k) {
    if (!x || tetap[x]) return;
    var jumlah = v.filter(function (r) { return r[k] === true; }).length;
    if (jumlah) throw new Error('Proses ' + x + ' masih dipakai ' + jumlah + ' produk, jadi tidak bisa dihapus.');
    if (tarif.some(function (r) { return teks_(r[0]) === x; })) throw new Error('Proses ' + x + ' masih dipakai di harga makloon, jadi tidak bisa dihapus.');
  });
  var judul = [], asal = [];
  for (i = 0; i < MAKS_PROSES; i++) { judul.push(rumusProses_(i)); asal.push(baru[i] && baru[i].asal ? j.indexOf(baru[i].asal) : -1); }
  sh.getRange(3, 3, 1, MAKS_PROSES).setFormulas([judul]);
  if (baru.length) sh.showColumns(3, baru.length);
  if (baru.length < MAKS_PROSES) sh.hideColumns(3 + baru.length, MAKS_PROSES - baru.length); // kolom cadangan
  if (n) sh.getRange(AWAL, 3, n, MAKS_PROSES).setValues(v.map(function (r) { return asal.map(function (x) { return x >= 0 && r[x] === true; }); }));
}
