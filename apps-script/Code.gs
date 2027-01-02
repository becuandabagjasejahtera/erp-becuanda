/**
 * ERP BECUANDA: penghubung web ERP dengan Google Sheets.
 * Dipasang di spreadsheet lewat Extensions > Apps Script. Dikirim otomatis dari GitHub, jangan diubah di sini.
 * Sheet COA: akun di kolom A sampai Q, akun arus kas di kolom R sampai U, data mulai baris 4.
 * Baris yang punya kode tetapi belum punya nama adalah slot kosong: tidak tampil di web, dan dipakai
 * saat akun dengan kode itu dibuat. Rumus, format, dan daftar pilihan di sheet tidak diubah.
 */
var COA = 'COA', AWAL = 4, LOG = 'Log ERP';

function doGet() {
  if (ANONIM) return ContentService.createTextOutput('BECUANDA System'); // di sini halaman tidak boleh ditampilkan, supaya google.script.run tidak bisa dipakai atas nama pemilik
  var halangan = FILE_PT ? periksaAkses_() : ''; if (halangan) return HtmlService.createHtmlOutput(halangan).setTitle('BECUANDA System').addMetaTag('viewport', 'width=device-width, initial-scale=1');
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('BECUANDA System')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** PT di pt.json: sebelum halaman tampil, pastikan akun Google ini bisa membuka file 01. Kalau tidak, tampilkan akunnya, sebabnya, dan tombol untuk membereskannya. */
function periksaAkses_() {
  var sebab = '', akun = '', izin = '', aman = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  try { SpreadsheetApp.openById(FILE_PT).getId(); return ''; } catch (e) { sebab = String(e && e.message || e).slice(0, 300); }
  try { akun = Session.getActiveUser().getEmail(); } catch (e) {} if (!akun) try { akun = Session.getEffectiveUser().getEmail(); } catch (e) {}
  try { izin = ScriptApp.getAuthorizationInfo(ScriptApp.AuthMode.FULL).getAuthorizationUrl() || ''; } catch (e) {}
  var tombol = function (u, x) { return '<p><a href="' + aman(u) + '" target="_blank" style="display:inline-block;background:#2a4fe0;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600">' + x + '</a></p>'; };
  return '<div style="font:16px/1.55 Arial,sans-serif;max-width:460px;margin:48px auto;padding:0 20px;color:#16181d"><h2>' + (izin ? 'Izin Google belum lengkap' : 'File database belum bisa dibuka') + '</h2>'
    + '<p>Anda sekarang masuk sebagai: <b>' + (akun ? aman(akun) : 'tidak terbaca') + '</b></p>'
    + (izin ? '<p>Klik tombol di bawah, pilih akun pemilik file, <b>centang semua kotak izin</b>, lalu klik Continue. Setelah itu muat ulang halaman ini.</p>' + tombol(izin, 'Beri izin')
      : '<p>Halaman ini harus dibuka dengan akun Google pemilik file database. Kalau akun di atas bukan pemiliknya, buka link ini di jendela penyamaran (Ctrl+Shift+N) dan masuk hanya dengan akun pemilik.</p>')
    + '<p style="color:#666;font-size:13px">Keterangan dari Google: ' + aman(sebab) + '</p></div>';
}

/** Pintu untuk web GitHub: tanpa login Google, jadi hanya perintah yang memeriksa sesi, password, atau kode sambungan HP. */
function doPost(e) {
  var x; try {
    if (!ANONIM) throw new Error('Alamat ini tidak menerima data.');
    var p = JSON.parse(e.postData.contents), F = { panggil: panggil, masukAkun: masukAkun, pindaiHp: pindaiHp, merek: merek, absenHubung: absenHubung, absenInfo: absenInfo, absenCatat: absenCatat, absenIzin: absenIzin, absenBatalIzin: absenBatalIzin, absenAlamat: absenAlamat, absenSlip: absenSlip };
    if (!Object.prototype.hasOwnProperty.call(F, p.f)) throw new Error('Perintah tidak dikenal.');
    x = { ok: F[p.f].apply(null, p.a || []) };
  } catch (err) { x = { err: String(err && err.message || err) }; }
  return ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON);
}

/** File 01. Lewat web GitHub (Apps Script API) file aktif bisa tidak tersedia, jadi alamatnya diingat dari pemakaian lewat link biasa. */
var INDUK_ = null;
function induk_() {
  if (INDUK_) return INDUK_;
  var ss = null, p = PropertiesService.getScriptProperties(), id = FILE_PT || p.getProperty('FILE_01'); if (!FILE_PT) try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
  if (ss) { if (id !== ss.getId()) p.setProperty('FILE_01', ss.getId()); }
  else if (!id) throw new Error('Buka web lewat link lama satu kali dulu, supaya file 01 dikenali.');
  else try { ss = SpreadsheetApp.openById(id); } catch (e) { throw new Error('File 01 tidak bisa dibuka. Pastikan akun ini punya akses Editor ke file itu.'); }
  return INDUK_ = ss;
}
function muatCoa() { jaga_(); return JSON.stringify(bacaCoa_(sheet_())); }

/** isi: JSON {akun:{kunci:{...}}, cf:{id:{...}}} berisi perubahan saja. Mengembalikan data terbaru. */
function simpanCoa(isi) { jaga_();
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
var DIKUNCI_ = false, BARU_ = {}, POS_ = false; // BARU_: nomor yang baru dibuat; POS_: penyimpanan ini berasal dari kasir
function terkunci_(kerja) { // satu orang menyimpan pada satu waktu
  if (DIKUNCI_) return kerja();
  var kunciTulis = LockService.getScriptLock();
  if (!kunciTulis.tryLock(20000)) throw new Error('Sedang ada yang menyimpan. Coba lagi sebentar.');
  NILAI_ = {}; DIKUNCI_ = true; try { return kerja(); } finally { DIKUNCI_ = false; kunciTulis.releaseLock(); }
}

// ---------- baca ----------
function sheet_() {
  var sh = induk_().getSheetByName(COA);
  if (!sh) throw new Error('Sheet COA tidak ditemukan.');
  if (String(sh.getRange(3, 3).getValue()).trim() !== 'Kode' || String(sh.getRange(3, 18).getValue()).trim() !== 'Nomor Akun') throw new Error('Judul kolom sheet COA berubah. Kode harus di C3 dan Nomor Akun di R3.');
  return sh;
}
/** Baris terakhir yang berisi di satu kolom. Dicari dari bawah, jadi baris kosong yang hanya berisi rumus tidak ikut dibaca. */
function akhirKolom_(sh, kolom) {
  var m = sh.getMaxRows(), c = sh.getRange(m, kolom);
  return teks_(c.getValue()) ? m : c.getNextDataCell(SpreadsheetApp.Direction.UP).getRow();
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

// Rumus selalu memakai titik koma, karena spreadsheet berformat Indonesia menolak koma.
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
function tulisBlok_(sh, baris, kena, mulai, blok, asal, kk) { // kk: kolom kunci, untuk mencatat user dan waktunya
  var no = [], n = baris.length;
  for (var i = 0; i < n; i++) if (kena.indexOf(baris[i]) >= 0 || i >= mulai) no.push(i);
  if (!no.length) return [];
  if (AWAL + n - 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), AWAL + n - 1 - sh.getMaxRows());
  if (kk) { var cb = {}, hn = {}; no.forEach(function (i) { var r = baris[i]; cb[i + 1] = r; if (kena.indexOf(r) >= 0) hn[kk.map(function (k) { return teks_(r[k - 1]); }).join('|')] = 1; }); capBaris_(sh, blok.reduce(function (a, x) { return Math.max(a, x[0] + x[1] - 1); }, 0), kk, cb, hn); }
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
  tulisBlok_(sh, baris, kena, mulai, [[3, 2], [6, 7], [14, 4]], 1, [3]);
  for (var i = akhir; i < baris.length; i++) { // baris yang baru dipakai: lengkapi rumusnya
    var b = AWAL + i;
    sh.getRange(b, 1, 1, 2).setFormulas([['=ROW(B' + b + ')', '=LEFT(C' + b + ';3)&"-"']]); sh.getRange(b, 5).setFormula('=C' + b + '&" | "&D' + b);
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
  var ss = induk_(), sh = ss.getSheetByName(LOG);
  if (!sh) { sh = ss.insertSheet(LOG, ss.getNumSheets()); sh.appendRow(['Waktu', 'Pengguna', 'Menu', 'Perubahan']); sh.setFrozenRows(1); }
  var siapa = '', sebab = 'Google tidak memberi email';
  try { siapa = Session.getActiveUser().getEmail(); } catch (e) { sebab = String(e.message || e).slice(0, 160); }
  if (!siapa) try { siapa = Session.getEffectiveUser().getEmail(); } catch (e) { sebab = String(e.message || e).slice(0, 160); }
  var b = sh.getLastRow() + 1; if (b > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 500);
  if (SESI_ && SESI_.nama) siapa = ANONIM ? SESI_.u : SESI_.u + ' (' + (siapa || 'Google tidak memberi email') + ')';
  sh.getRange(b, 1, 1, 4).setValues([[new Date(), siapa || 'Tidak diketahui (' + sebab + ')', menu, aman_(ringkas.slice(0, 20).join('; ') + (ringkas.length > 20 ? '; dan ' + (ringkas.length - 20) + ' lainnya' : ''))]]);
  sh.getRange(b, 1).setNumberFormat('dd/MM/yyyy HH:mm:ss');
}

// ========== Database Produk ==========
// A nama, B kode, C kode induk, D nama induk, E sampai J kolom dari sheet Sub Produk (judul di baris 3),
// K sampai AJ centang proses (judul di baris 3), AK barcode (rumus), AL harga jual, AM HPP, AN harga marketplace, AP akun masuk, AQ akun keluar.
var PRODUK = 'Database Produk', LEBAR = 43, KAKUN = 42, KSUB = 5, MAKS_SUB = 6, KPROSES = 11, KBARCODE = 37, KJUAL = 38;
function muatProduk() { jaga_(); return kirimProduk_(semuaProduk_()); }
function kirimProduk_(d) { if (d.besar) { SIAP_ = [d.besar.kepala].concat(d.besar.isi); return '{"besar":1}'; } return JSON.stringify({ produk: d.produk, proses: d.proses }); }
function simpanProduk(isi) { jaga_();
  return terkunci_(function () {
    var ubah = JSON.parse(isi).produk || {}, sh = sheetProduk_(); if (besar_(sh)) return simpanBesar_(sh, ubah);
    var d = bacaProduk_(sh), ringkas = [], sub = bacaSub_(sheetSub_());
    d.produk = terapkan_(d.produk, ubah, function (p) { return kunciProduk_(p.kode); }, ringkas, function (p) { periksaProduk_(p, d.proses, sub); });
    d.produk = tulisProduk_(sh, ubah, d.produk, d.mentah);
    try { samakanMaterial_(sheetMaterial_(), d); } catch (e) { } // kalau sheet material bermasalah, produk tetap tersimpan dan disamakan saat menu material dibuka
    catat_('Database Produk', ringkas);
    SpreadsheetApp.flush();
    d.produk = d.produk.map(function (p) { return { kode: teks_(p.kode), nama: teks_(p.nama), ki: p.ki, ni: p.ni, sub: p.sub, proses: d.proses.filter(function (x) { return p.proses.indexOf(x) >= 0; }), jual: p.jual, hpp: p.hpp, mp: p.mp, am: p.am, ak: p.ak }; });
    return kirimProduk_(d); // hasilnya sudah diketahui, sheet tidak perlu dibaca ulang
  });
}
function sheetProduk_() {
  var sh = induk_().getSheetByName(PRODUK);
  if (!sh) throw new Error('Sheet Database Produk tidak ditemukan.');
  var j = sh.getRange(3, 1, 1, LEBAR).getValues()[0], harus = { 1: 'Nama Barang', 2: 'Kode Produk', 3: 'Kode Induk', 4: 'Nama Induk', 38: 'Harga Jual', 39: 'HPP', 40: 'Harga Jual Marketplace', 42: 'Akun Masuk', 43: 'Akun Keluar' };
  Object.keys(harus).forEach(function (k) { if (teks_(j[k - 1]) !== harus[k]) throw new Error('Judul kolom sheet Database Produk berubah. ' + harus[k] + ' harus di ' + sh.getRange(3, Number(k)).getA1Notation() + '.'); });
  return sh;
}
function kunciProduk_(k) { return 'p' + String(k).toUpperCase().replace(/\s+/g, '').replace(/[^A-Z0-9]/g, function (c) { return '_' + c.charCodeAt(0).toString(16); }); }
function judulBaris3_(sh, kolom, n) { return sh.getRange(3, kolom, 1, n).getValues()[0].map(function (x) { x = teks_(x); if (x.charAt(0) === '#') throw new Error('Judul kolom di sheet Database Produk baris 3 rusak (' + x + '). Perbaiki dulu sebelum menyimpan.'); return x; }); }
function judulProses_(sh) { return judulBaris3_(sh, KPROSES, MAKS_PROSES); }
function judulSub_(sh) { return judulBaris3_(sh, KSUB, MAKS_SUB); }
function barisProduk_(sh) { // baris terakhir yang berisi; rumus kosong di bawahnya tidak dihitung
  return Math.max(0, akhirKolom_(sh, 1) - AWAL + 1, akhirKolom_(sh, 2) - AWAL + 1);
}
function bacaProduk_(sh) {
  var j = judulProses_(sh), js = judulSub_(sh), n = barisProduk_(sh), v = n ? sh.getRange(AWAL, 1, n, LEBAR).getValues() : [], produk = [];
  v.forEach(function (r) {
    if (!teks_(r[0]) || !teks_(r[1])) return;
    var sub = {}; js.forEach(function (x, i) { var t = teks_(r[KSUB - 1 + i]); if (x && t) sub[idKolom_(x)] = t; });
    var ki = teks_(r[2]), ni = teks_(r[3]); if (!ki || !ni) ki = ni = '';
    produk.push({ kode: teks_(r[1]), nama: teks_(r[0]), ki: ki, ni: ni, sub: sub, proses: j.filter(function (x, i) { return x && r[KPROSES - 1 + i] === true; }), jual: Number(r[KJUAL - 1]) || 0, hpp: Number(r[KJUAL]) || 0, mp: Number(r[KJUAL + 1]) || 0, am: teks_(r[KAKUN - 1]), ak: teks_(r[KAKUN]) });
  });
  return { produk: produk, proses: j.filter(String), mentah: { j: j, js: js, v: v } };
}
function akun_(x, s) { // akun barang ditulis "kode | nama", boleh kosong
  x = teks_(x); if (x && (x.length > 200 || !/^[1-9][\d.\-]*\d \| \S/.test(x))) throw new Error(s + 'penulisan akun "' + x + '" belum benar.');
  return x;
}
function periksaProduk_(p, proses, sub) {
  var s = 'Produk ' + p.kode + ': ';
  if (!/^[A-Za-z0-9 ._\/-]{1,60}$/.test(p.kode || '')) throw new Error(s + 'format kode belum benar.');
  if (!teks_(p.nama) || String(p.nama).length > 250) throw new Error(s + 'nama kosong atau terlalu panjang.');
  p.ki = teks_(p.ki); p.ni = teks_(p.ni); p.sub = p.sub || {};
  if (!p.ki !== !p.ni) throw new Error(s + 'kode induk dan nama induk harus diisi dua-duanya.');
  Object.keys(p.sub).forEach(function (id) {
    if (!teks_(p.sub[id])) { delete p.sub[id]; return; }
    var k = sub.kolom.filter(function (x) { return x.id === id; })[0]; if (!k) throw new Error(s + 'kolom sub produk sudah berubah. Muat ulang halaman.');
    if (!sub.pilihan.some(function (x) { return x.kolom === id && x.nama === teks_(p.sub[id]); })) throw new Error(s + k.nama + ' "' + p.sub[id] + '" belum ada di daftar pilihan.');
  });
  ['jual', 'hpp', 'mp'].forEach(function (k) { p[k] = p[k] || 0; if (typeof p[k] !== 'number' || !isFinite(p[k]) || p[k] < 0) throw new Error(s + 'harga harus angka dan tidak boleh minus.'); });
  p.am = akun_(p.am, s); p.ak = akun_(p.ak, s);
  p.proses = p.proses || [];
  p.proses.forEach(function (x) { if (proses.indexOf(x) < 0) throw new Error(s + 'proses "' + x + '" tidak ada di judul kolom sheet.'); });
}
function tulisProduk_(sh, ubah, l, mentah) {
  var j = mentah.j, js = mentah.js, baris = mentah.v, kena = [], baru = [], peta = {}, ada = {}, kosong = 0, i;
  l.forEach(function (p) { peta[kunciProduk_(p.kode)] = p; });
  baris.forEach(function (r) { if (teks_(r[1])) { var k = kunciProduk_(teks_(r[1])); if (!ada[k]) ada[k] = r; } });
  function isi(r, p) {
    r[0] = p ? p.nama : ''; r[1] = p ? p.kode : ''; r[2] = p ? p.ki : ''; r[3] = p ? p.ni : '';
    js.forEach(function (x, i) { r[KSUB - 1 + i] = p && x ? p.sub[idKolom_(x)] || '' : ''; });
    j.forEach(function (x, i) { r[KPROSES - 1 + i] = !!p && !!x && p.proses.indexOf(x) >= 0; });
    r[KJUAL - 1] = p && p.jual || ''; r[KJUAL] = p && p.hpp || ''; r[KJUAL + 1] = p && p.mp || ''; r[KAKUN - 1] = p ? p.am : ''; r[KAKUN] = p ? p.ak : ''; kena.push(r);
  }
  var kunci = Object.keys(ubah);
  kunci.forEach(function (k) { if (!peta[k] && ada[k]) isi(ada[k], null); });
  kunci.forEach(function (k) {
    var p = peta[k], r = ada[k]; if (!p) return;
    if (!r) { // pakai baris kosong pertama, atau tambah di bawah
      while (kosong < baris.length && (teks_(baris[kosong][0]) || teks_(baris[kosong][1]))) kosong++;
      if (kosong === baris.length) { r = []; for (i = 0; i < LEBAR; i++) r.push(''); baris.push(r); } else r = baris[kosong];
      baru.push(kosong);
    }
    isi(r, p);
  });
  tulisBlok_(sh, baris, kena, Infinity, [[1, KBARCODE - 1], [KJUAL, 3], [KAKUN, 2]], 1, [2]);
  var sudah = {}, urut = []; // urutan hasil = urutan baris di sheet
  baris.forEach(function (r) { var k = teks_(r[1]) && kunciProduk_(teks_(r[1])); if (k && peta[k] && !sudah[k]) { sudah[k] = 1; urut.push(peta[k]); } });
  if (!baru.length) return urut;
  var a = Math.min.apply(null, baru), z = Math.max.apply(null, baru), f = sh.getRange(AWAL + a, KBARCODE, z - a + 1, 1).getFormulas(); // rumus barcode
  baru.forEach(function (i) { if (!f[i - a][0]) sh.getRange(AWAL + i, KBARCODE).setFormula('="*"&B' + (AWAL + i) + '&"*"'); });
  return urut;
}

// ---- Database Produk yang isinya puluhan ribu barang ----
// Dibaca dan dikirim per 1.000 baris sheet dalam bentuk ringkas, dan dititipkan di cache supaya sheet tidak dibaca utuh setiap kali.
// K1 berisi rumus ringkasan isi sheet (jumlah isian, jumlah harga, jumlah centang proses). Kalau nilainya berubah, misalnya karena sheet diketik langsung, titipannya dibaca ulang.
var BANYAK = 20000, ISI_PD = 1000, SIAP_ = null; // SIAP_: potongan yang siap dikirim potong_
function besar_(sh) { return sh.getLastRow() > BANYAK; }
function versiPd_(sh) { var t = teks_(sh.getRange(1, KPROSES).getValue()); return /^\d+\|/.test(t) ? t : ''; }
/** Isi Database Produk untuk dibaca saja. Untuk menulis, baca sheetnya langsung. */
function semuaProduk_() {
  var sh = sheetProduk_(); if (!besar_(sh)) return bacaProduk_(sh);
  if (!NILAI_.pd) NILAI_.pd = uraiBesar_(ambilBesar_(sh)); return NILAI_.pd;
}
function ambilBesar_(sh) {
  var v = versiPd_(sh), t = v && ambilTitipan_('pd2'), l = t ? t.split('\n') : null;
  if (l && l[0] === v) return { kepala: l[1], isi: l.slice(2) };
  var b = bacaBesar_(sh, v); if (v) titipkan_('pd2', [v, b.kepala].concat(b.isi).join('\n')); return b;
}
function bacaBesar_(sh, v) {
  var j = judulProses_(sh), js = judulSub_(sh), n = barisProduk_(sh), a = sh.getRange(AWAL, 1, n, KPROSES - 1).getValues(), c = sh.getRange(AWAL, KJUAL, n, LEBAR - KJUAL + 1).getValues(), pr = v && v.split('|')[2] === '0' ? null : sh.getRange(AWAL, KPROSES, n, MAKS_PROSES).getValues(), K = { besar: 1, proses: j.filter(String), j: j, js: js, akun: [], sub: [] }, tb = tabelPd_(K), isi = [];
  for (var i = 0; i < n; i++) {
    if (i % ISI_PD === 0) isi.push([]); var r = a[i], h = c[i], kode = teks_(r[1]), nama = teks_(r[0]); if (!kode || !nama) continue;
    var sub = {}; js.forEach(function (x, k) { var t = teks_(r[KSUB - 1 + k]); if (x && t) sub[idKolom_(x)] = t; });
    isi[isi.length - 1].push(ringkasPd_({ kode: kode, nama: nama, ki: teks_(r[2]), ni: teks_(r[3]), sub: sub, proses: pr ? j.filter(function (x, k) { return x && pr[i][k] === true; }) : [], jual: Number(h[0]) || 0, hpp: Number(h[1]) || 0, mp: Number(h[2]) || 0, am: teks_(h[KAKUN - KJUAL]), ak: teks_(h[KAKUN - KJUAL + 1]) }, tb));
  }
  return { kepala: JSON.stringify(K), isi: isi.map(function (x) { return JSON.stringify(x); }) };
}
function tabelPd_(K) { // akun dan isian kolom sub yang sama ditulis sekali di kepala, barangnya cukup menyebut nomornya
  var peta = {}; ['akun', 'sub'].forEach(function (n) { K[n].forEach(function (x, i) { peta[n + JSON.stringify(x)] = i; }); });
  return function (n, x) { var k = n + JSON.stringify(x); return peta[k] === undefined ? (peta[k] = K[n].push(x) - 1) : peta[k]; };
}
function ringkasPd_(p, tb) { // [kode, nama, jual, hpp, mp, nomor akun masuk, nomor akun keluar, nomor isian sub atau -1, {isian lain kalau ada}]
  var r = [p.kode, p.nama, p.jual, p.hpp, p.mp, tb('akun', p.am || ''), tb('akun', p.ak || ''), Object.keys(p.sub || {}).length ? tb('sub', p.sub) : -1], x = {};
  if (p.ki && p.ni) { x.ki = p.ki; x.ni = p.ni; } if (p.proses && p.proses.length) x.proses = p.proses; if (Object.keys(x).length) r.push(x); return r;
}
function uraiBesar_(b) {
  var K = JSON.parse(b.kepala), l = []; b.isi.forEach(function (s) { JSON.parse(s).forEach(function (r) { var x = r[8] || {}; l.push({ kode: r[0], nama: r[1], ki: x.ki || '', ni: x.ni || '', sub: r[7] >= 0 ? K.sub[r[7]] : {}, proses: x.proses || [], jual: r[2], hpp: r[3], mp: r[4], am: K.akun[r[5]], ak: K.akun[r[6]] }); }); });
  return { produk: l, proses: K.proses, mentah: { j: K.j, js: K.js }, besar: b };
}
function simpanBesar_(sh, ubah) { // hanya baris yang berubah yang ditulis
  var d = uraiBesar_(ambilBesar_(sh)), K = JSON.parse(d.besar.kepala), kunci = Object.keys(ubah), ringkas = [], sub = bacaSub_(sheetSub_()), lama = {}, baru = {}, letak = {}, tulis = {}, kosong = 0, js = K.js, j = K.j;
  if (kunci.length > 3000) throw new Error('Paling banyak 3.000 produk sekali simpan. Bagi filenya, lalu import satu per satu.');
  d.produk.forEach(function (p) { lama[kunciProduk_(p.kode)] = p; });
  d.produk = terapkan_(d.produk, ubah, function (p) { return kunciProduk_(p.kode); }, ringkas, function (p) { periksaProduk_(p, d.proses, sub); });
  d.produk.forEach(function (p) { baru[kunciProduk_(p.kode)] = p; });
  var n = barisProduk_(sh), kol = sh.getRange(AWAL, 1, n, 2).getValues(); kol.forEach(function (r, i) { var k = teks_(r[1]); if (k) { k = kunciProduk_(k); if (letak[k] === undefined) letak[k] = i; } });
  kunci.forEach(function (k) { if (!baru[k] && letak[k] !== undefined) { tulis[letak[k]] = { lama: lama[k] }; kol[letak[k]] = ['', '']; } });
  kunci.forEach(function (k) { var p = baru[k], i = letak[k]; if (!p) return;
    if (i === undefined) { while (kosong < kol.length && (teks_(kol[kosong][0]) || teks_(kol[kosong][1]))) kosong++; i = kosong; if (i === kol.length) kol.push(['', '']); }
    tulis[i] = { p: p, lama: lama[k] || tulis[i] && tulis[i].lama }; kol[i] = [p.nama, p.kode]; });
  var no = Object.keys(tulis).map(Number).sort(function (a, b) { return a - b; }), ganti = {}; if (no.length) { siapkan_(sh, no[no.length - 1] + 1); var cb = {}; no.forEach(function (i) { cb[i + 1] = tulis[i].p ? tulis[i].p.kode : ''; }); capBaris_(sh, KAKUN + 1, [2], cb); }
  for (var a = 0; a < no.length;) {
    var z = a, blok; while (z + 1 < no.length && no[z + 1] === no[z] + 1) z++; blok = no.slice(a, z + 1).map(function (i) { ganti[Math.floor(i / ISI_PD)] = 1; return tulis[i]; });
    sh.getRange(AWAL + no[a], 1, blok.length, KPROSES - 1).setValues(blok.map(function (o) { var p = o.p, r = p ? [p.nama, p.kode, p.ki, p.ni] : ['', '', '', '']; for (var i = 0; i < MAKS_SUB; i++) r.push(p && js[i] ? p.sub[idKolom_(js[i])] || '' : ''); return r.map(tulisan_); }));
    if (blok.some(function (o) { return o.p && o.p.proses.length || o.lama && o.lama.proses.length; })) sh.getRange(AWAL + no[a], KPROSES, blok.length, MAKS_PROSES).setValues(blok.map(function (o) { return j.map(function (x) { return !!o.p && !!x && o.p.proses.indexOf(x) >= 0; }); }));
    sh.getRange(AWAL + no[a], KJUAL, blok.length, 3).setValues(blok.map(function (o) { return o.p ? [o.p.jual || '', o.p.hpp || '', o.p.mp || ''] : ['', '', '']; }));
    sh.getRange(AWAL + no[a], KAKUN, blok.length, 2).setValues(blok.map(function (o) { return (o.p ? [o.p.am || '', o.p.ak || ''] : ['', '']).map(tulisan_); }));
    a = z + 1;
  }
  var b = d.besar, tb = tabelPd_(K); Object.keys(ganti).map(Number).forEach(function (c) { b.isi[c] = JSON.stringify(kol.slice(c * ISI_PD, (c + 1) * ISI_PD).map(function (r) { return teks_(r[1]) && baru[kunciProduk_(teks_(r[1]))]; }).filter(Boolean).map(function (p) { return ringkasPd_(p, tb); })); });
  b.kepala = JSON.stringify(K);
  try { samakanMaterial_(sheetMaterial_(), d); } catch (e) { }
  catat_('Database Produk', ringkas); SpreadsheetApp.flush();
  var v = versiPd_(sh); if (v) titipkan_('pd2', [v, b.kepala].concat(b.isi).join('\n')); delete NILAI_.pd;
  return kirimProduk_(d);
}
// teks panjang di cache, dibagi karena satu nilai paling besar 100 KB
function titipkan_(nama, t) {
  var C = CacheService.getScriptCache(), u = 90000, n = Math.ceil(t.length / u), tanda = String(Date.now()), i, o = {}, k = 0;
  try { for (i = 0; i < n; i++) { o[nama + tanda + '_' + i] = t.substr(i * u, u); if (++k === 10 || i === n - 1) { C.putAll(o, 21600); o = {}; k = 0; } } C.put(nama, tanda + '|' + n, 21000); } catch (e) { C.remove(nama); }
}
function ambilTitipan_(nama) {
  var C = CacheService.getScriptCache(), x = String(C.get(nama) || '').split('|'), k = [], i, o; if (x.length !== 2) return ''; for (i = 0; i < Number(x[1]); i++) k.push(nama + x[0] + '_' + i);
  o = C.getAll(k); return k.every(function (y) { return o[y]; }) ? k.map(function (y) { return o[y]; }).join('') : '';
}

// ========== Sub Produk ==========
// Tempat menyimpan kolom sub produk yang diatur dari form produk. Sheet Sub Produk: A no, B nama kolom, C fungsi. E nama kolom, F pilihan, G singkatan. Judul E3 sampai J3 di Database Produk berupa rumus ke sheet ini.
var SUB = 'Sub Produk', FUNGSI = { sub: 'Sub produk', ket: 'Keterangan' };
function muatSub() { jaga_(); return JSON.stringify(bacaSub_(sheetSub_())); }
function sandi_(s) { return teks_(s).toLowerCase().replace(/[^a-z0-9]/g, function (c) { return '_' + c.charCodeAt(0).toString(16); }); }
function idKolom_(n) { return 'k' + sandi_(n); }
function sheetSub_() {
  var sh = induk_().getSheetByName(SUB);
  if (!sh) throw new Error('Sheet Sub Produk tidak ditemukan.');
  if (teks_(sh.getRange(3, 2).getValue()) !== 'Nama Kolom' || teks_(sh.getRange(3, 6).getValue()) !== 'Pilihan') throw new Error('Judul kolom sheet Sub Produk berubah. Nama Kolom harus di B3 dan Pilihan di F3.');
  return sh;
}
function bacaSub_(sh) {
  var v = sh.getRange(AWAL, 1, Math.max(1, sh.getLastRow() - AWAL + 1), 7).getValues(), kolom = [], pilihan = [], ada = {};
  v.forEach(function (r) { var n = teks_(r[1]); if (n && !ada[idKolom_(n)] && kolom.length < MAKS_SUB) { ada[idKolom_(n)] = 1; kolom.push({ id: idKolom_(n), no: kolom.length + 1, nama: n, fungsi: /^sub/i.test(teks_(r[2])) ? 'sub' : 'ket' }); } });
  v.forEach(function (r) { var k = idKolom_(r[4]), n = teks_(r[5]), id = k + '~' + sandi_(n); if (ada[k] && n && !ada[id]) { ada[id] = 1; pilihan.push({ id: id, kolom: k, nama: n, singkat: teks_(r[6]).toUpperCase() }); } });
  return { kolom: kolom, pilihan: pilihan };
}
function simpanSub(isi) { jaga_();
  return terkunci_(function () {
    var ubah = JSON.parse(isi), sh = sheetSub_(), lama = bacaSub_(sh), produk = sheetProduk_(), ringkas = [], asal = {}, id = function (x) { return x.id; };
    lama.kolom.forEach(function (k) { asal[k.id] = k; });
    var tandai = function (o, t) { Object.keys(o || {}).forEach(function (k) { o[k].kode = t; o[k].id = k; delete o[k].buat; }); return o || {}; };
    lama.kolom.forEach(function (k) { k.kode = 'kolom'; }); lama.pilihan.forEach(function (p) { p.kode = 'pilihan'; });
    var kolom = terapkan_(lama.kolom, tandai(ubah.kolom, 'kolom'), id, ringkas, function () { }), pilihan = terapkan_(lama.pilihan, tandai(ubah.pilihan, 'pilihan'), id, ringkas, function () { });
    kolom.sort(function (a, b) { return a.no - b.no; });
    if (kolom.length > MAKS_SUB) throw new Error('Maksimal ' + MAKS_SUB + ' kolom.');
    var nama = {}, tetap = {}; judulProses_(produk).concat(['Nama Barang', 'Kode Produk', 'Kode Induk', 'Nama Induk', 'Barcode', 'Harga Jual', 'HPP', 'Harga Jual Marketplace', 'Akun Masuk', 'Akun Keluar']).forEach(function (x) { nama[x.toLowerCase()] = 1; });
    kolom.forEach(function (k) {
      k.nama = teks_(k.nama); if (!k.nama || k.nama.length > 30 || !FUNGSI[k.fungsi]) throw new Error('Nama atau fungsi kolom belum benar.');
      if (nama[k.nama.toLowerCase()]) throw new Error('Judul ' + k.nama + ' sudah dipakai kolom lain.'); nama[k.nama.toLowerCase()] = 1; tetap[k.id] = k;
    });
    var opsi = {};
    pilihan = pilihan.filter(function (p) { return tetap[p.kolom]; });
    pilihan.forEach(function (p) {
      p.nama = teks_(p.nama); p.singkat = teks_(p.singkat).toUpperCase(); var a = p.kolom + '~' + p.nama.toLowerCase(), b = p.kolom + '#' + p.singkat;
      if (!p.nama || p.nama.length > 40 || !/^[A-Z0-9]{1,6}$/.test(p.singkat)) throw new Error('Pilihan ' + p.nama + ': nama atau singkatan belum benar.');
      if (opsi[a]) throw new Error('Pilihan ' + p.nama + ' ada dua kali.'); if (opsi[b]) throw new Error('Singkatan ' + p.singkat + ' dipakai dua kali.'); opsi[a] = opsi[b] = 1; opsi[p.kolom + '=' + p.nama] = 1;
    });
    // yang sudah dipakai produk tidak boleh hilang
    var js = judulSub_(produk), n = barisProduk_(produk), v = n ? produk.getRange(AWAL, KSUB, n, MAKS_SUB).getValues() : [];
    js.forEach(function (x, i) {
      if (!x) return; var k = idKolom_(x), dulu = asal[k], kini = tetap[k];
      v.forEach(function (r) {
        var t = teks_(r[i]); if (!t) return;
        if (!kini) throw new Error('Kolom ' + x + ' masih dipakai produk, jadi tidak bisa dihapus.');
        if (dulu && dulu.fungsi !== kini.fungsi) throw new Error('Kolom ' + x + ' sudah dipakai produk, jadi fungsinya tidak bisa diubah.');
        if (!opsi[k + '=' + t]) throw new Error(x + ' ' + t + ' masih dipakai produk, jadi tidak bisa diubah atau dihapus.');
      });
    });
    tulisSub_(sh, kolom, pilihan, tetap);
    var dari = [], judul = [];
    for (var i = 0; i < MAKS_SUB; i++) { dari.push(kolom[i] ? js.map(function (x) { return x ? idKolom_(x) : ''; }).indexOf(kolom[i].id) : -1); judul.push("=IFERROR(IF('" + SUB + "'!B" + (AWAL + i) + '="";"";\'' + SUB + "'!B" + (AWAL + i) + ');"")'); }
    produk.getRange(3, KSUB, 1, MAKS_SUB).setFormulas([judul]);
    if (kolom.length) produk.showColumns(KSUB, kolom.length);
    if (kolom.length < MAKS_SUB) produk.hideColumns(KSUB + kolom.length, MAKS_SUB - kolom.length);
    if (n) produk.getRange(AWAL, KSUB, n, MAKS_SUB).setValues(v.map(function (r) { return dari.map(function (x) { return x >= 0 ? aman_(r[x]) : ''; }); }));
    catat_('Sub Produk', ringkas); CacheService.getScriptCache().remove('pd2');
    SpreadsheetApp.flush();
    var hasil = bacaSub_(sh); hasil.produk = JSON.parse(muatProduk()); return JSON.stringify(hasil); // produk ikut dikirim supaya web tidak memanggil dua kali
  });
}
function tulisSub_(sh, kolom, pilihan, peta) {
  var n = Math.max(1, sh.getLastRow() - AWAL + 1), urut = {}; kolom.forEach(function (k, i) { urut[k.id] = i; });
  pilihan = pilihan.map(function (p, i) { return { p: p, i: i }; }).sort(function (a, b) { return urut[a.p.kolom] - urut[b.p.kolom] || a.i - b.i; }).map(function (x) { return x.p; });
  siapkan_(sh, Math.max(kolom.length, pilihan.length));
  sh.getRange(AWAL, 1, n, 3).clearContent(); sh.getRange(AWAL, 5, n, 3).clearContent();
  if (kolom.length) sh.getRange(AWAL, 1, kolom.length, 3).setValues(kolom.map(function (k, i) { return [i + 1, aman_(k.nama), FUNGSI[k.fungsi]]; }));
  if (pilihan.length) sh.getRange(AWAL, 5, pilihan.length, 3).setValues(pilihan.map(function (p) { return [aman_(peta[p.kolom].nama), aman_(p.nama), aman_(p.singkat)]; }));
}
function siapkan_(sh, n) { var kurang = AWAL + n - 1 - sh.getMaxRows(); if (kurang > 0) sh.insertRowsAfter(sh.getMaxRows(), kurang); }

// ========== Proses Produksi ==========
// Sheet Nama Proses: A no, B nama, D gabungan (rumus). Judul kolom K3 sampai AJ3 di Database Produk dan daftar I5 di database_harga_makloon berupa rumus ke sheet ini.
var PROSES = 'Nama Proses', MAKLOON = 'database_harga_makloon', MAKS_PROSES = 26;
function muatProses() { jaga_(); return JSON.stringify({ proses: bacaProses_(sheetProses_()) }); }
function simpanProses(isi) { jaga_();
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
    var makloon = induk_().getSheetByName(MAKLOON), nm = makloon ? Math.max(0, makloon.getLastRow() - 4) : 0, tarif = nm ? makloon.getRange(5, 5, nm, 1).getValues() : [];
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
    catat_('Proses Produksi', ringkas); CacheService.getScriptCache().remove('pd2');
    SpreadsheetApp.flush();
    return JSON.stringify({ proses: bacaProses_(sh), produk: JSON.parse(muatProduk()) });
  });
}
function rumusProses_(i) { var b = AWAL + i, s = "'" + PROSES + "'!"; return '=IFERROR(IF(' + s + 'B' + b + '="";"";' + s + 'A' + b + '&"_"&' + s + 'B' + b + ');"")'; }
function penuhProses_(p) { return p.kode + '_' + teks_(p.nama); }
function sheetProses_() {
  var sh = induk_().getSheetByName(PROSES);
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
  var sh = sheetProduk_(), j = judulProses_(sh), n = barisProduk_(sh), v = n ? sh.getRange(AWAL, KPROSES, n, MAKS_PROSES).getValues() : [], i;
  var tetap = {}; baru.forEach(function (p) { if (p.asal) tetap[p.asal] = 1; });
  j.forEach(function (x, k) {
    if (!x || tetap[x]) return;
    var jumlah = v.filter(function (r) { return r[k] === true; }).length;
    if (jumlah) throw new Error('Proses ' + x + ' masih dipakai ' + jumlah + ' produk, jadi tidak bisa dihapus.');
    if (tarif.some(function (r) { return teks_(r[0]) === x; })) throw new Error('Proses ' + x + ' masih dipakai di harga makloon, jadi tidak bisa dihapus.');
  });
  var judul = [], asal = [];
  for (i = 0; i < MAKS_PROSES; i++) { judul.push(rumusProses_(i)); asal.push(baru[i] && baru[i].asal ? j.indexOf(baru[i].asal) : -1); }
  sh.getRange(3, KPROSES, 1, MAKS_PROSES).setFormulas([judul]);
  if (baru.length) sh.showColumns(KPROSES, baru.length);
  if (baru.length < MAKS_PROSES) sh.hideColumns(KPROSES + baru.length, MAKS_PROSES - baru.length); // kolom cadangan
  if (n) sh.getRange(AWAL, KPROSES, n, MAKS_PROSES).setValues(v.map(function (r) { return asal.map(function (x) { return x >= 0 && r[x] === true; }); }));
}

// ========== Database Customer dan Database Vendor ==========
// kolom: nomor kolom di sheet (A = 1). blok: kolom yang ditulis, [kolom mulai, jumlah]. kode berupa rumus dari nomor baris.
// Kode mengikuti nomor baris, jadi baris yang dihapus dikosongkan saja dan data baru selalu ditaruh setelah baris terakhir.
// Tidak ditulis web: kolom B Database Customer, serta kolom D, E, dan J (daftar wilayah lama) Database Vendor.
var CHANNEL = ['Reseller/Agen', 'Reseller Lama', 'Reseller Baru', 'Marketplace', 'End Customer', 'Dropshipper'];
var KONTAK = {
  customer: { sheet: 'Database Customer', nama: 'Customer', lebar: 10, kode: 7, blok: [[1, 6], [8, 3]],
    kolom: { nama: 1, produk: 2, channel: 3, tanggal: 4, telp: 5, alamat: 6, prov: 8, kota: 9, pos: 10 },
    judul: { 1: 'Nama Customer', 2: 'Produk Yang Di Pesan', 3: 'Channel Penjualan', 4: 'Tanggal Update Customer', 5: 'No Telpon Customer', 6: 'Alamat Lengkap Customer', 7: 'Kode Customer', 8: 'Provinsi', 9: 'Kota/Kabupaten', 10: 'Kode Pos' } },
  vendor: { sheet: 'Database Vendor', nama: 'Vendor', lebar: 9, kode: 2, blok: [[1, 1], [3, 1], [6, 4]],
    kolom: { nama: 1, alamat: 3, prov: 6, kota: 7, pos: 8, telp: 9 },
    judul: { 1: 'Nama Vendor', 2: 'Kode Vendor', 3: 'Alamat Lengkap Vendor', 6: 'Provinsi', 7: 'Kota/Kabupaten', 8: 'Kode Pos', 9: 'No Telpon Vendor' } }
};
function muatCustomer() { jaga_(); return muatKontak_('customer'); }
function muatVendor() { jaga_(); return muatKontak_('vendor'); }
function simpanCustomer(isi) { jaga_(); return simpanKontak_('customer', isi); }
function simpanVendor(isi) { jaga_(); return simpanKontak_('vendor', isi); }
function muatKontak_(jenis) { jaga_(); return kirimKontak_(jenis, bacaKontak_(jenis, sheetKontak_(jenis))); }
function kirimKontak_(jenis, d) { var x = {}; x[jenis] = d.daftar; if (d.channel) x.channel = d.channel; return JSON.stringify(x); }
function sheetKontak_(jenis) {
  var K = KONTAK[jenis], sh = induk_().getSheetByName(K.sheet);
  if (!sh) throw new Error('Sheet ' + K.sheet + ' tidak ditemukan.');
  var j = sh.getRange(3, 1, 1, K.lebar).getValues()[0];
  Object.keys(K.judul).forEach(function (k) { if (teks_(j[k - 1]) !== K.judul[k]) throw new Error('Judul kolom sheet ' + K.sheet + ' berubah. ' + K.judul[k] + ' harus di ' + sh.getRange(3, Number(k)).getA1Notation() + '.'); });
  return sh;
}
function channel_(sh) { // ikut daftar pilihan di sel C4
  try { var a = sh.getRange(AWAL, 3).getDataValidation(), v = a && a.getCriteriaValues()[0]; if (v && v.length && typeof v[0] === 'string') return v.slice(); } catch (e) { }
  return CHANNEL;
}
function kodeKontak_(jenis, no) { return jenis.toUpperCase() + ('0000000' + no).slice(-7); }
function bacaKontak_(jenis, sh) {
  var K = KONTAK[jenis], tz = induk_().getSpreadsheetTimeZone(), l = [], pola = new RegExp('^' + jenis.toUpperCase() + '\\d+$');
  sh.getRange(AWAL, 1, Math.max(1, akhirKolom_(sh, 1) - AWAL + 1), K.lebar).getValues().forEach(function (r, i) {
    if (!teks_(r[0])) return;
    var kode = teks_(r[K.kode - 1]), c = { no: i + 1, kode: pola.test(kode) ? kode : kodeKontak_(jenis, i + 1) };
    Object.keys(K.kolom).forEach(function (k) { var x = r[K.kolom[k] - 1]; c[k] = k === 'tanggal' ? tanggal_(x, tz) : teks_(x); });
    l.push(c);
  });
  return { daftar: l, channel: K.kolom.channel ? channel_(sh) : null };
}
function hariIni_(tz) { return Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'); }
function balikTgl_(t) { return t.split('-').reverse().join('/'); }
// Kunci Periode: transaksi sampai tanggal ini tidak bisa ditambah, diubah, atau dibatalkan siapa pun sampai Superadmin membukanya. Semua perintah simpan yang memengaruhi jurnal atau stok memeriksanya di server.
var KP_ = null;
function bacaKunci_() { if (!KP_) KP_ = JSON.parse(props_().getProperty('KUNCI_PERIODE') || '{}'); return KP_; }
function terkunciP_(t) { var k = bacaKunci_().t; return !!(k && t && t <= k); }
function kunciP_(t, no) { if (terkunciP_(t)) throw new Error((no ? no + ' bertanggal ' : 'Tanggal ') + balikTgl_(t) + ' ada di periode yang sudah dikunci, sampai ' + balikTgl_(bacaKunci_().t) + '. Pakai tanggal setelah itu, atau minta Superadmin membuka kuncinya.'); }
function besok_(t) { return new Date(Date.parse(t + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10); }
function simpanKunci_(x) {
  return terkunci_(function () {
    KP_ = null; var k = bacaKunci_(), t = teks_(x && x.t), ket = teks_(x && x.ket).slice(0, 200), tz = zona_(); if (t && (!/^\d{4}-\d{2}-\d{2}$/.test(t) || t >= hariIni_(tz))) throw new Error('Periode yang dikunci harus sudah lewat.');
    if (teks_(x && x.cek) !== (k.t || '')) throw new Error('Kunci periode baru saja diubah. Muat ulang halaman.'); if (t === (k.t || '')) return JSON.stringify(k);
    var buka = (k.t || '') > t; if (buka && !ket) throw new Error('Isi alasan membuka kuncinya.');
    k.r = [[Utilities.formatDate(new Date(), tz, 'dd/MM/yyyy HH:mm'), SESI_.nama || SESI_.u, buka ? 'Dibuka' : 'Dikunci', k.t || '', t, ket]].concat(k.r || []).slice(0, 24); k.t = t;
    props_().setProperty('KUNCI_PERIODE', JSON.stringify(k)); catat_('Kunci Periode', [(buka ? 'Dibuka: ' : 'Dikunci: ') + (t ? 'terkunci sampai ' + balikTgl_(t) : 'tidak ada periode yang dikunci') + (ket ? ' (' + ket + ')' : '')]); return JSON.stringify(k);
  });
}
function cekHari_(t, tz, apa, lewati) { if (!lewati) kunciP_(t); if (t > hariIni_(tz)) throw new Error('Tanggal ' + apa + ', ' + balikTgl_(t) + ', tidak boleh setelah hari ini.'); }
var TGL_ = {}; // tanggal yang sama tidak diolah dua kali: memanggil Utilities untuk setiap baris lambat sekali kalau barisnya ribuan
function tanggal_(x, tz) {
  if (x instanceof Date) { var k = tz + x.getTime(); return TGL_[k] || (TGL_[k] = Utilities.formatDate(x, tz, 'yyyy-MM-dd')); }
  var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(teks_(x));
  return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : '';
}
function simpanKontak_(jenis, isi) { jaga_();
  return terkunci_(function () {
    var K = KONTAK[jenis], ubah = JSON.parse(isi)[jenis] || {}, sh = sheetKontak_(jenis), d = bacaKontak_(jenis, sh), peta = {}, akhir = 0, kena = {}, tambah = [], ringkas = [], tz = induk_().getSpreadsheetTimeZone();
    d.daftar.forEach(function (c) { peta[c.no] = c; akhir = Math.max(akhir, c.no); });
    Object.keys(ubah).map(function (k) { return ubah[k]; }).sort(function (a, b) { return a.no - b.no; }).forEach(function (u) {
      var no = Math.floor(Number(u.no)), lama = peta[no];
      if (!(no >= 1)) throw new Error('Nomor ' + jenis + ' belum benar.');
      if (u.cek && (!lama || lama.nama !== u.cek)) throw new Error('Data ' + jenis + ' baru saja diubah orang lain. Muat ulang halaman, lalu coba lagi.');
      if (u.hapus) { if (lama) { ringkas.push('Hapus ' + lama.kode + ' ' + lama.nama); delete peta[no]; kena[no] = 1; } return; }
      if (u.buat && (lama || no > akhir + 1)) { no = akhir + 1; lama = null; }
      if (!u.buat && !lama) throw new Error(K.nama + ' ini sudah dihapus orang lain. Muat ulang halaman.');
      var c = { no: no, kode: lama ? lama.kode : kodeKontak_(jenis, no) };
      Object.keys(K.kolom).forEach(function (k) { c[k] = teks_(u[k] === undefined && lama ? lama[k] : u[k]); });
      periksaKontak_(K, c, d.channel, lama);
      if (!lama) tambah.push(no);
      peta[no] = c; kena[no] = 1; akhir = Math.max(akhir, no); ringkas.push((lama ? 'Ubah ' : 'Tambah ') + c.kode + ' ' + c.nama);
    });
    var ada = {};
    Object.keys(peta).forEach(function (no) { var n = peta[no].nama.toLowerCase().replace(/\s+/g, ''); if (ada[n] && (kena[no] || kena[ada[n]])) throw new Error('Nama ' + peta[no].nama + ' sudah dipakai ' + peta[ada[n]].kode + '.'); ada[n] = no; });
    var no = Object.keys(kena).map(Number); if (!no.length) return kirimKontak_(jenis, d);
    var n = Math.max.apply(null, no), baris = [], tulis = [];
    for (var i = 1; i <= n; i++) {
      var c = peta[i], r = []; for (var b = 0; b < K.lebar; b++) r.push(''); baris.push(r);
      if (!kena[i]) continue;
      if (c) Object.keys(K.kolom).forEach(function (k) { r[K.kolom[k] - 1] = k === 'tanggal' && c[k] ? Utilities.parseDate(c[k], tz, 'yyyy-MM-dd') : c[k]; });
      tulis.push(r);
    }
    tulisBlok_(sh, baris, tulis, Infinity, K.blok, 1, [K.kolom.nama]);
    if (tambah.length) { // rumus kode sudah ada di sheet; dilengkapi hanya kalau barisnya belum punya
      var a = Math.min.apply(null, tambah), f = sh.getRange(AWAL + a - 1, K.kode, Math.max.apply(null, tambah) - a + 1, 1).getFormulas();
      tambah.forEach(function (x) { if (!f[x - a][0]) sh.getRange(AWAL + x - 1, K.kode).setFormula('=IF(A' + (AWAL + x - 1) + '="";"";"' + jenis.toUpperCase() + '"&TEXT(ROW(A' + x + ');"0000000"))'); });
    }
    catat_(K.sheet, ringkas);
    SpreadsheetApp.flush();
    d.daftar = Object.keys(peta).map(Number).sort(function (a, b) { return a - b; }).map(function (x) { return peta[x]; });
    return kirimKontak_(jenis, d);
  });
}
function periksaKontak_(K, c, channel, lama) {
  var s = K.nama + ' ' + (c.nama || c.kode) + ': ';
  if (!c.nama || c.nama.length > 150) throw new Error(s + 'nama kosong atau terlalu panjang.');
  if (c.channel && channel.indexOf(c.channel) < 0 && !(lama && lama.channel === c.channel)) throw new Error(s + 'channel "' + c.channel + '" tidak ada di daftar pilihan sheet.');
  if (c.tanggal && !/^\d{4}-\d{2}-\d{2}$/.test(c.tanggal)) throw new Error(s + 'tanggal belum benar.');
  if (c.pos && !/^\d{5}$/.test(c.pos)) throw new Error(s + 'kode pos harus 5 angka.');
  if (c.kota.length > 80 || c.prov.length > 80 || (c.telp || '').length > 40 || c.alamat.length > 500 || (c.produk || '').length > 1000) throw new Error(s + 'telepon, alamat, atau wilayah terlalu panjang.');
}

// ========== Database Material ==========
// A nama, B warna, C merk, D nama lengkap (rumus), E satuan, F kategori, G kode, H akun masuk, I akun keluar terjual, J akun keluar produksi, K satuan terkecil, L isi satuan terkecil per satuan. Kode ditulis tetap supaya tidak bergeser saat ada baris yang dihapus.
// Baris berkategori Barang Jadi adalah salinan otomatis dari Database Produk; hanya merk dan satuannya yang milik sheet ini.
var MATERIAL = 'Database Material', KATEGORI = { 'Bahan Kain': 'BK', 'Bahan Penolong': 'BP', 'Aksesoris': 'AK' }, BARANG = 'Barang Jadi', LEBAR_MAT = 13;
// satuan terkecil untuk stok; sama dengan KONV di web (src/js/material.js)
var KONV = { meter: ['cm', 100], yard: ['cm', 91.44], cm: ['cm', 1], kg: ['gram', 1000], gram: ['gram', 1], liter: ['ml', 1000], lusin: ['Pcs', 12], gross: ['Pcs', 144], kodi: ['Pcs', 20], pcs: ['Pcs', 1] };
function rapat_(s) { return teks_(s).toLowerCase().replace(/\s+/g, ''); }
function konv_(s) { var k = KONV[rapat_(s)]; return k ? { uk: k[0], kv: k[1] } : { uk: teks_(s), kv: 1 }; }
function periksaKonv_(x, s) {
  var k = konv_(x.satuan); x.uk = teks_(x.uk) || k.uk; x.kv = x.kv || k.kv;
  if (typeof x.kv !== 'number' || !isFinite(x.kv) || x.kv <= 0 || x.kv > 1e6 || x.uk.length > 20 || (rapat_(x.uk) === rapat_(x.satuan) && x.kv !== 1)) throw new Error(s + 'UM Conversion belum benar.');
}
function sheetMaterial_() {
  var sh = induk_().getSheetByName(MATERIAL);
  if (!sh) throw new Error('Sheet Database Material tidak ditemukan.');
  var j = sh.getRange(3, 1, 1, LEBAR_MAT).getValues()[0];
  ['Nama Material', 'Warna', 'Merk', 'Nama Material Fix', 'Satuan', 'Kategori', 'Kode Material', 'Akun Masuk', 'Akun Keluar Terjual', 'Akun Keluar Produksi', 'UM Kecil', 'UM Conversion', 'Jenis'].forEach(function (x, i) { if (teks_(j[i]) !== x) throw new Error('Judul kolom sheet Database Material berubah. ' + x + ' harus di ' + sh.getRange(3, i + 1).getA1Notation() + '.'); });
  return sh;
}
function bacaMaterial_(sh) { // semua baris, termasuk yang kosong, supaya nomornya sama dengan baris di sheet
  var n = akhirKolom_(sh, 1) - AWAL + 1;
  return n < 1 ? [] : sh.getRange(AWAL, 1, n, LEBAR_MAT).getValues().map(function (r, i) { return { no: i + 1, nama: teks_(r[0]), warna: teks_(r[1]), merk: teks_(r[2]), satuan: teks_(r[4]), kategori: teks_(r[5]), kode: teks_(r[6]), am: teks_(r[7]), ak: teks_(r[8]), akp: teks_(r[9]), uk: teks_(r[10]), kv: Number(r[11]) || 0, jenis: teks_(r[12]) }; });
}
function kirimMaterial_(l) {
  var ada = l.filter(function (x) { return x.nama; });
  return JSON.stringify({ akhir: l.length, material: ada.filter(function (x) { return x.kategori !== BARANG; }), barang: ada.filter(function (x) { return x.kategori === BARANG; }).map(function (x) { return { kode: x.kode, satuan: x.satuan, merk: x.merk, akp: x.akp, uk: x.uk, kv: x.kv }; }) });
}
function muatMaterial() { jaga_();
  var sh = sheetMaterial_(), l = bacaMaterial_(sh), d = semuaProduk_();
  if (!samakanBarang_(l, d).length) return kirimMaterial_(l);
  try { return terkunci_(function () { var x = samakanMaterial_(sh, semuaProduk_()); SpreadsheetApp.flush(); return kirimMaterial_(x); }); }
  catch (e) { return kirimMaterial_(l); } // misalnya hanya punya akses melihat
}
/** Menyamakan baris Barang Jadi di sheet dengan isi Database Produk. d = hasil bacaProduk_. */
function samakanMaterial_(sh, d) { var l = bacaMaterial_(sh); tulisMaterial_(sh, l, samakanBarang_(l, d)); return l; }
function samakanBarang_(l, d, perlu) { // mengubah l, mengembalikan nomor baris yang berubah. Kalau produknya puluhan ribu, yang ditulis hanya barang yang satuan atau merknya diatur (perlu); sisanya dianggap Pcs
  var w = d.mentah.js.filter(function (x) { return /warna/i.test(x); })[0], id = w ? idKolom_(w) : '', peta = {}, kena = {}, kosong = 0, produk = {};
  d.produk.forEach(function (p) { produk[kunciProduk_(p.kode)] = 1; });
  l.forEach(function (x) {
    if (!x.nama || x.kategori !== BARANG) return;
    var k = kunciProduk_(x.kode);
    if (!produk[k] || peta[k]) { x.nama = x.warna = x.merk = x.satuan = x.kategori = x.kode = x.am = x.ak = x.akp = x.uk = x.kv = x.jenis = ''; kena[x.no] = 1; } else peta[k] = x;
  });
  d.produk.forEach(function (p) {
    var x = peta[kunciProduk_(p.kode)], nama = teks_(p.nama), warna = teks_(id && p.sub ? p.sub[id] : '');
    if (!x) {
      if (d.besar && !(perlu && perlu[kunciProduk_(p.kode)])) return;
      while (kosong < l.length && l[kosong].nama) kosong++;
      if (kosong === l.length) l.push({ no: l.length + 1 });
      x = l[kosong]; x.merk = x.jenis = ''; x.satuan = 'Pcs'; x.kategori = BARANG; x.kode = teks_(p.kode); x.nama = x.akp = x.uk = ''; x.kv = 0;
    }
    if (x.nama !== nama || x.warna !== warna || !x.satuan || (x.am || '') !== (p.am || '') || (x.ak || '') !== (p.ak || '') || !x.akp || !x.uk || !x.kv) { x.nama = nama; x.warna = warna; x.am = p.am || ''; x.ak = p.ak || ''; x.satuan = x.satuan || 'Pcs'; x.akp = x.akp || akunPt_('wip'); if (!x.uk || !x.kv) { var k = konv_(x.satuan); x.uk = k.uk; x.kv = k.kv; } kena[x.no] = 1; }
  });
  return Object.keys(kena).map(Number);
}
function tulisMaterial_(sh, l, no) {
  if (!no.length) return;
  no.sort(function (a, b) { return a - b; }); siapkan_(sh, no[no.length - 1]); var cb = {}; no.forEach(function (n) { cb[n] = l[n - 1].nama ? l[n - 1].kode : ''; }); capBaris_(sh, LEBAR_MAT, [7], cb);
  for (var a = 0; a < no.length;) {
    var b = a; while (b + 1 < no.length && no[b + 1] === no[b] + 1) b++;
    sh.getRange(AWAL + no[a] - 1, 1, b - a + 1, LEBAR_MAT).setValues(no.slice(a, b + 1).map(function (n) {
      var x = l[n - 1], r = AWAL + n - 1; if (!x.nama) return ['', '', '', '', '', '', '', '', '', '', '', '', ''];
      var nama = x.kategori === BARANG ? 'A' + r : 'TRIM(A' + r + '&" "&B' + r + ')';
      return [aman_(x.nama), aman_(x.warna), aman_(x.merk), '=' + nama + '&IF(C' + r + '="";"";" ("&C' + r + '&")")', aman_(x.satuan), aman_(x.kategori), aman_(x.kode), aman_(x.am), aman_(x.ak), aman_(x.akp), aman_(x.uk), x.kv || '', aman_(x.jenis || '')];
    }));
    a = b + 1;
  }
}
function fixMaterial_(x) { return (x.nama + x.warna + (x.merk ? '(' + x.merk + ')' : '')).toLowerCase().replace(/\s+/g, ''); }
function simpanMaterial(isi) { jaga_();
  return terkunci_(function () {
    var ubah = JSON.parse(isi), sh = sheetMaterial_(), l = bacaMaterial_(sh), kena = {}, ringkas = [], kode = {}, akhir = {};
    var perlu = {}; Object.keys(ubah.barang || {}).forEach(function (k) { perlu[kunciProduk_(ubah.barang[k].kode)] = 1; });
    samakanBarang_(l, semuaProduk_(), perlu).forEach(function (n) { kena[n] = 1; });
    l.forEach(function (x) { if (x.nama) catatKode(x.kode); });
    var berstok = null; function kunciUk(x, uk) { // satuan terkecil tidak boleh berganti setelah ada stok
      if (!x.uk || rapat_(x.uk) === rapat_(uk)) return;
      if (!berstok) { berstok = {}; bacaMasuk_(fileLuar_('Warehouse')).l.forEach(function (m) { if (m.status === 'Diterima') m.barang.forEach(function (b) { berstok[b.kode] = 1; }); }); }
      if (berstok[x.kode]) throw new Error(x.nama + ' sudah punya stok dalam ' + x.uk + ', jadi satuan terkecilnya tidak bisa diganti.');
    }
    function catatKode(k) { kode[k] = 1; var m = /^(BK|BP|AK)(\d{10})$/.exec(k); if (m) akhir[m[1]] = Math.max(akhir[m[1]] || 0, Number(m[2])); }
    var U = ubah.material || {}, diubah = {};
    Object.keys(U).map(function (k) { return U[k]; }).sort(function (a, b) { return a.no - b.no; }).forEach(function (u) {
      var no = Math.floor(Number(u.no)), lama = l[no - 1]; if (lama && !lama.nama) lama = null;
      if (!(no >= 1)) throw new Error('Nomor material belum benar.');
      if (!u.buat && lama && lama.kategori === BARANG) throw new Error('Data material baru saja berubah. Muat ulang halaman, lalu coba lagi.');
      if (u.cek && (!lama || lama.nama !== u.cek)) throw new Error('Data material baru saja diubah orang lain. Muat ulang halaman, lalu coba lagi.');
      if (u.hapus) { if (lama) { ringkas.push('Hapus ' + lama.kode + ' ' + lama.nama); l[no - 1] = { no: no, nama: '' }; kena[no] = 1; } return; }
      if (!u.buat && !lama) throw new Error('Material ini sudah dihapus orang lain. Muat ulang halaman.');
      if (u.buat && (lama || no > l.length)) { no = l.length + 1; lama = null; }
      var x = { no: no }; ['nama', 'warna', 'merk', 'satuan', 'kategori', 'jenis', 'am', 'ak', 'akp', 'uk'].forEach(function (k) { x[k] = teks_(u[k] === undefined && lama ? lama[k] : u[k]); });
      var s = 'Material ' + x.nama + ': ', aw = KATEGORI[x.kategori];
      if (!x.nama || x.nama.length > 150 || x.warna.length > 60 || x.merk.length > 60 || x.jenis.length > 60 || x.satuan.length > 20) throw new Error(s + 'nama kosong atau isian terlalu panjang.');
      akun_(x.am, s); akun_(x.ak, s); akun_(x.akp, s); x.kv = u.kv === undefined && lama ? lama.kv : u.kv; periksaKonv_(x, s); if (lama) kunciUk(lama, x.uk);
      if (!aw) throw new Error(s + 'kategori harus ' + Object.keys(KATEGORI).join(', ') + '.');
      if (lama && lama.kategori === x.kategori && lama.kode) x.kode = lama.kode;
      else { x.kode = teks_(u.kode); if (!/^(BK|BP|AK)\d{10}$/.test(x.kode) || x.kode.slice(0, 2) !== aw || kode[x.kode]) x.kode = aw + ('0000000000' + ((akhir[aw] || 0) + 1)).slice(-10); }
      catatKode(x.kode); l[no - 1] = x; kena[no] = diubah[no] = 1; ringkas.push((lama ? 'Ubah ' : 'Tambah ') + x.kode + ' ' + x.nama + (x.warna ? ' ' + x.warna : ''));
    });
    var ada = {};
    l.forEach(function (x) { if (!x.nama || x.kategori === BARANG) return; var k = fixMaterial_(x), y = ada[k]; if (y && (diubah[x.no] || diubah[y.no])) throw new Error(x.nama + ' ' + x.warna + ' sudah ada dengan kode ' + (diubah[x.no] ? y : x).kode + '.'); ada[k] = x; });
    var B = ubah.barang || {}, peta = {}; l.forEach(function (x) { if (x.nama && x.kategori === BARANG) peta[kunciProduk_(x.kode)] = x; });
    Object.keys(B).forEach(function (k) {
      var u = B[k], x = peta[kunciProduk_(u.kode)]; if (!x) throw new Error('Barang ' + u.kode + ' sudah tidak ada di Database Produk.');
      x.satuan = teks_(u.satuan); x.merk = teks_(u.merk); if (!x.satuan || x.satuan.length > 20 || x.merk.length > 60) throw new Error('Satuan kosong atau isian terlalu panjang.');
      if (u.uk !== undefined) { kunciUk(x, teks_(u.uk)); x.uk = u.uk; x.kv = u.kv; } periksaKonv_(x, x.nama + ': ');
      kena[x.no] = 1; ringkas.push('Ubah satuan atau merk ' + x.kode + ' ' + x.nama);
    });
    tulisMaterial_(sh, l, Object.keys(kena).map(Number));
    catat_('Database Material', ringkas);
    SpreadsheetApp.flush();
    return kirimMaterial_(l);
  });
}

// ========== Pembelian: Purchase Requisition ==========
// Disimpan di file 05. Purchase Order, sheet PR. Alamat filenya dibaca dari sheet Link Data, baris "Purchase Order".
// Satu baris = satu barang; kolom nomor sampai keperluan dan status diulang di setiap baris PR yang sama.
var STATUS_PR = ['Menunggu', 'Disetujui', 'Ditolak'], LEBAR_PR = 11;
/** peta: {nomor baris data: [isi kolom] atau null untuk mengosongkan}. Baris yang berurutan ditulis sekaligus. */
function tulisPeta_(sh, peta, lebar) {
  var no = Object.keys(peta).map(Number).sort(function (a, b) { return a - b; }), kosong = []; for (var i = 0; i < lebar; i++) kosong.push('');
  if (no.length) { siapkan_(sh, no[no.length - 1]); delete NILAI_[sh.getName()]; capPeta_(sh, peta, lebar); }
  for (var a = 0; a < no.length;) {
    var b = a; while (b + 1 < no.length && no[b + 1] === no[b] + 1) b++;
    sh.getRange(AWAL + no[a] - 1, 1, b - a + 1, lebar).setValues(no.slice(a, b + 1).map(function (n) { return peta[n] || kosong; }));
    a = b + 1;
  }
}
// Isi sheet yang sudah dibaca di pemanggilan ini. Satu penjualan POS memeriksa sheet yang sama beberapa kali; membacanya cukup sekali.
// Dikosongkan saat mulai mengunci, dan per sheet setiap kali sheet itu ditulis.
var NILAI_ = {};
function nilai_(sh, nama, n, lebar) { return n ? NILAI_[nama] || (NILAI_[nama] = sh.getRange(AWAL, 1, n, lebar).getValues()) : []; }
var FILE_ = {}; // file yang sudah dibuka di pemanggilan ini
function fileLuar_(nama) { return FILE_[nama] || (FILE_[nama] = bukaFile_(nama)); }
function alamatFile_(nama) {
  var sh = induk_().getSheetByName('Link Data'); if (!sh) throw new Error('Sheet Link Data tidak ditemukan.');
  var r = sh.getRange(1, 1, 300, 2).getValues().filter(function (r) { return teks_(r[0]).toLowerCase() === nama.toLowerCase(); })[0]; return r && /[-\w]{25,}/.exec(teks_(r[1]));
}
function bukaFile_(nama) {
  var m = alamatFile_(nama);
  if (!m) throw new Error('Alamat file ' + nama + ' belum diisi di sheet Link Data.');
  try { return SpreadsheetApp.openById(m[0]); } catch (e) { throw new Error('File ' + nama + ' tidak bisa dibuka. Pastikan akun ini punya akses Editor ke file itu.'); }
}
function sheetPr_(ss) {
  var sh = (ss || fileLuar_('Purchase Order')).getSheetByName('PR'); if (!sh) throw new Error('Sheet PR tidak ditemukan di file Purchase Order.');
  var j = sh.getRange(3, 1, 1, LEBAR_PR).getValues()[0];
  ['Nomor PR', 'Tanggal', 'Diminta Oleh', 'Dibutuhkan Tanggal', 'Keperluan', 'Kode Material', 'Nama Material', 'Qty', 'Satuan', 'Keterangan', 'Status'].forEach(function (x, i) { if (teks_(j[i]) !== x) throw new Error('Judul kolom sheet PR berubah. ' + x + ' harus di ' + sh.getRange(3, i + 1).getA1Notation() + '.'); });
  return sh;
}
function bacaPr_(sh) {
  var tz = sh.getParent().getSpreadsheetTimeZone(), n = akhirKolom_(sh, 1) - AWAL + 1, peta = {}, l = [];
  (n < 1 ? [] : sh.getRange(AWAL, 1, n, LEBAR_PR).getValues()).forEach(function (r, i) {
    var no = teks_(r[0]); if (!no) return;
    if (!peta[no]) { peta[no] = { nomor: no, tanggal: tanggal_(r[1], tz), oleh: teks_(r[2]), butuh: tanggal_(r[3], tz), perlu: teks_(r[4]), status: STATUS_PR.indexOf(teks_(r[10])) >= 0 ? teks_(r[10]) : 'Menunggu', barang: [], baris: [] }; l.push(peta[no]); }
    peta[no].barang.push({ kode: teks_(r[5]), nama: teks_(r[6]), qty: Number(r[7]) || 0, satuan: teks_(r[8]), ket: teks_(r[9]) }); peta[no].baris.push(i + 1);
  });
  return { l: l, akhir: Math.max(0, n), tz: tz };
}
function kirimPr_(l) { var S = petaSetuju_('pr', fileLuar_('Purchase Order')); return JSON.stringify({ pr: l.map(function (x) { return { nomor: x.nomor, tanggal: x.tanggal, oleh: x.oleh, butuh: x.butuh, perlu: x.perlu, status: x.status, setuju: S(x, 0), barang: x.barang }; }) }); }
function muatPr() { jaga_(); return kirimPr_(bacaPr_(sheetPr_()).l); }
function simpanPr(isi) { jaga_();
  return terkunci_(function () {
    var ubah = JSON.parse(isi).pr || {}, sh = sheetPr_(), d = bacaPr_(sh), l = d.l, ringkas = [], tulis = {}, catatan = [];
    var cari = function (n) { return l.filter(function (x) { return x.nomor === n; })[0]; };
    Object.keys(ubah).forEach(function (k) {
      var u = ubah[k], x = cari(teks_(u.nomor));
      if (!u.buat && !x) throw new Error('Permintaan ' + u.nomor + ' sudah dihapus orang lain. Muat ulang halaman.');
      if (!u.buat && u.cek && x.status !== u.cek) throw new Error('Status ' + u.nomor + ' baru saja diubah orang lain menjadi ' + x.status + '. Muat ulang halaman.');
      if (u.hapus) {
        if (x.status === 'Disetujui') throw new Error(x.nomor + ' sudah disetujui, jadi tidak bisa dihapus.');
        x.baris.forEach(function (b) { tulis[b] = null; }); l.splice(l.indexOf(x), 1); ringkas.push('Hapus ' + x.nomor); return;
      }
      if (!u.barang) { // hanya mengganti status
        if (STATUS_PR.indexOf(u.status) < 0) throw new Error('Status belum benar.');
        if (x.status === 'Disetujui' && u.status !== 'Disetujui') { var po = bacaPo_(sh.getParent()).l.filter(function (p) { return (p.status === 'Menunggu' || p.status === 'Disetujui') && p.barang.some(function (b) { return b.pr === x.nomor; }); })[0]; if (po) throw new Error(x.nomor + ' sudah dibuatkan ' + po.nomor + ', jadi persetujuannya tidak bisa dibatalkan.'); }
        x.status = putuskan_('pr', x, u, 0, catatan); ringkas.push(x.nomor + ' ' + teksPutusan_(u, x));
      } else {
        if (x && !u.buat && x.status === 'Disetujui') throw new Error(x.nomor + ' sudah disetujui, jadi tidak bisa diubah. Batalkan persetujuannya dulu.');
        var c = { nomor: teks_(u.nomor), tanggal: teks_(u.tanggal), oleh: teks_(u.oleh), butuh: teks_(u.butuh), perlu: teks_(u.perlu), status: u.status === 'Ditolak' ? 'Ditolak' : 'Menunggu', baris: x && !u.buat ? x.baris : [],
          barang: u.barang.map(function (b) { return { kode: teks_(b.kode), nama: teks_(b.nama), qty: b.qty, satuan: teks_(b.satuan), ket: teks_(b.ket) }; }) };
        periksaPr_(c);
        if (u.buat) {
          var awalan = 'PR' + c.tanggal.replace(/-/g, '');
          if (!/^PR\d{16}$/.test(c.nomor) || c.nomor.indexOf(awalan) !== 0 || x) { var akhir = 0; l.forEach(function (y) { if (y.nomor.indexOf(awalan) === 0) akhir = Math.max(akhir, Number(y.nomor.slice(10)) || 0); }); c.nomor = awalan + ('0000000' + (akhir + 1)).slice(-8); }
          l.push(c);
        } else l[l.indexOf(x)] = c;
        while (c.baris.length > c.barang.length) tulis[c.baris.pop()] = null;
        while (c.baris.length < c.barang.length) c.baris.push(++d.akhir);
        x = c; catatan.push([c.nomor, u.buat ? 'Diajukan' : 'Diubah', '']); ringkas.push((u.buat ? 'Tambah ' : 'Ubah ') + c.nomor + ' (' + c.oleh + ', ' + c.barang.length + ' barang)');
      }
      var hari = function (t) { return t ? Utilities.parseDate(t, d.tz, 'yyyy-MM-dd') : ''; };
      x.barang.forEach(function (b, i) { tulis[x.baris[i]] = [aman_(x.nomor), hari(x.tanggal), aman_(x.oleh), hari(x.butuh), aman_(x.perlu), aman_(b.kode), aman_(b.nama), b.qty, aman_(b.satuan), aman_(b.ket), x.status]; });
    });
    tulisPeta_(sh, tulis, LEBAR_PR); tulisSetuju_(sh.getParent(), catatan); kabari_('pr', sh.getParent(), catatan, l, { nama: 'Permintaan pembelian', buka: 'pr', info: function (x) { return [['Diminta oleh', x.oleh], ['Keperluan', x.perlu || '-'], ['Jumlah barang', String(x.barang.length)]]; } });
    catat_('Purchase Requisition', ringkas);
    SpreadsheetApp.flush();
    return kirimPr_(l);
  });
}
function periksaPr_(c) {
  var t = /^\d{4}-\d{2}-\d{2}$/;
  if (!t.test(c.tanggal) || (c.butuh && !t.test(c.butuh))) throw new Error('Tanggal permintaan belum benar.');
  if (!c.oleh || c.oleh.length > 80 || c.perlu.length > 200) throw new Error('Nama peminta kosong atau isian terlalu panjang.');
  if (!c.barang.length || c.barang.length > 200) throw new Error('Permintaan harus berisi 1 sampai 200 barang.');
  c.barang.forEach(function (b) { if (!b.kode || !b.nama || b.ket.length > 200) throw new Error('Barang ' + (b.nama || b.kode) + ' belum lengkap.'); if (typeof b.qty !== 'number' || !isFinite(b.qty) || b.qty <= 0) throw new Error('Qty ' + b.nama + ' harus lebih dari 0.'); });
}

// ========== Persetujuan berjenjang ==========
// Tingkatnya diatur Superadmin (Pengaturan > Persetujuan & Cetakan). Setiap keputusan dicatat di sheet Persetujuan, file 05.
// Pengajuan, perubahan isi, dan pembukaan kembali memulai persetujuan dari tingkat pertama lagi.
var JUDUL_SETUJU = ['Nomor', 'Waktu', 'Tingkat', 'Jabatan', 'Username', 'Nama', 'Keputusan', 'Catatan'], MULAI_SETUJU = ['Diajukan', 'Diubah', 'Diajukan lagi', 'Dibuka lagi'];
function aturSetuju_() { var x = JSON.parse(props_().getProperty('SETUJU') || '{}'); return { pr: x.pr || [], po: x.po || [], cair: x.cair || [] }; }
function sheetSetuju_(ss) { return sheetBerjudul_(ss, 'Persetujuan', JUDUL_SETUJU); }
function bacaSetuju_(ss) { var sh = sheetSetuju_(ss), n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1), m = {}; (n ? sh.getRange(AWAL, 1, n, 8).getValues() : []).forEach(function (r) { var no = teks_(r[0]), k = teks_(r[6]); if (!no) return; if (!m[no] || MULAI_SETUJU.indexOf(k) >= 0) m[no] = { kini: [], semua: m[no] ? m[no].semua : [] }; var e = { waktu: teks_(r[1]), tingkat: Number(r[2]) || 0, jabatan: teks_(r[3]), u: teks_(r[4]), nama: teks_(r[5]), hasil: k, catatan: teks_(r[7]) }; m[no].kini.push(e); m[no].semua.push(e); }); return m; }
function tahapUntuk_(atur, jenis, total) { return atur[jenis].filter(function (t) { return !t.min || total >= t.min; }); }
function sudahSetuju_(kini, t) { return kini.filter(function (e) { return e.hasil === 'Disetujui' && e.jabatan === t.nama; })[0]; }
/** Untuk setiap dokumen: riwayat, tingkat yang berlaku, dan siapa yang berikutnya. */
function petaSetuju_(jenis, ss) {
  var atur = aturSetuju_(), log = bacaSetuju_(ss), nama = {}; atur[jenis].forEach(function (t) { t.orang.forEach(function (u) { var a = nama[u] ? null : ambilAkun_(u); if (a) nama[u] = a.nama; }); });
  return function (x, total) {
    var L = log[x.nomor] || { kini: [], semua: [] }, T = tahapUntuk_(atur, jenis, total), selesai = L.kini.filter(function (e) { return e.hasil === 'Disetujui'; });
    var tahap = x.status === 'Disetujui' ? selesai.map(function (e) { return { nama: e.jabatan, orang: [], oleh: e.nama, waktu: e.waktu }; }) : T.map(function (t) { var e = sudahSetuju_(L.kini, t); return { nama: t.nama, orang: t.orang.map(function (u) { return nama[u] || u; }), u: t.orang, oleh: e ? e.nama : '', waktu: e ? e.waktu : '' }; });
    var b = x.status === 'Menunggu' ? tahap.filter(function (t) { return !t.oleh; })[0] : null, aju = L.semua.filter(function (e) { return e.hasil === 'Diajukan'; })[0];
    return { tahap: tahap, berikut: b ? b.nama : '', saya: !!SESI_ && (x.status === 'Menunggu' && (!T.length || !!b && (SESI_.semua || b.u.indexOf(SESI_.u) >= 0))), buka: bolehBuka_(jenis, atur), oleh: aju ? aju.nama : '', waktu: aju ? aju.waktu : '', riwayat: L.semua };
  };
}
function bolehBuka_(jenis, atur) { return !!SESI_ && (SESI_.semua || !atur[jenis].length || atur[jenis].some(function (t) { return t.orang.indexOf(SESI_.u) >= 0; })); }
/** Menentukan status berikutnya, dan menolak kalau bukan giliran orang itu. */
function putuskan_(jenis, x, u, total, catatan) {
  var atur = aturSetuju_(), T = tahapUntuk_(atur, jenis, total), alasan = teks_(u.alasan).slice(0, 200);
  if (u.status === 'Disetujui' || u.status === 'Ditolak') {
    if (x.status !== 'Menunggu') throw new Error(x.nomor + ' tidak sedang menunggu persetujuan. Muat ulang halaman.');
    var kini = (bacaSetuju_(fileLuar_('Purchase Order'))[x.nomor] || { kini: [] }).kini, sisa = T.filter(function (t) { return !sudahSetuju_(kini, t); }), t = sisa[0] || { nama: '', orang: [], bebas: true };
    if (teks_(u.tahap) !== t.nama) throw new Error('Persetujuan ' + x.nomor + ' baru saja berubah. Muat ulang halaman.');
    if (!t.bebas && !SESI_.semua && t.orang.indexOf(SESI_.u) < 0) throw new Error('Sekarang giliran ' + t.nama + ' yang menyetujui ' + x.nomor + '.');
    if (u.status === 'Ditolak' && T.length && !alasan) throw new Error('Isi alasan penolakannya.');
    catatan.push([x.nomor, u.status, alasan, t.bebas ? 1 : T.indexOf(t) + 1, t.bebas ? 'Disetujui oleh' : t.nama, !t.bebas && t.orang.indexOf(SESI_.u) < 0]);
    return u.status === 'Ditolak' ? 'Ditolak' : sisa.length > 1 ? 'Menunggu' : 'Disetujui';
  }
  if (x.status === 'Disetujui' && !bolehBuka_(jenis, atur)) throw new Error('Hanya pemberi persetujuan yang bisa membuka atau membatalkan ' + x.nomor + '.');
  catatan.push([x.nomor, u.status === 'Batal' ? 'Dibatalkan' : x.status === 'Disetujui' ? 'Dibuka lagi' : 'Diajukan lagi', alasan]); return u.status;
}
function teksPutusan_(u, x) { return u.status === 'Disetujui' ? (teks_(u.tahap) ? 'disetujui ' + teks_(u.tahap) + (x.status === 'Menunggu' ? ', menunggu tingkat berikutnya' : ', selesai') : 'menjadi Disetujui') : 'menjadi ' + u.status; }
function tulisSetuju_(ss, l) {
  if (!l.length) return; var sh = sheetSetuju_(ss), n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1), p = {}, w = Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'dd/MM/yyyy HH:mm'), a = ambilAkun_(SESI_.u);
  l.forEach(function (c, i) { p[n + i + 1] = [aman_(c[0]), "'" + w, c[3] || '', aman_(c[4] || ''), aman_(SESI_.u), aman_((a ? a.nama : SESI_.u) + (c[5] ? ' (mewakili)' : '')), c[1], aman_(c[2])]; }); tulisPeta_(sh, p, 8);
}
/** Identitas perusahaan di cetakan. Logo disimpan terpotong karena batas panjang satu isian. */
function muatKop() { jaga_(); var p = props_().getProperties(), x = JSON.parse(p.KOP || '{}'), g = ''; for (var i = 0; p['LOGO_' + i]; i++) g += p['LOGO_' + i]; bawaan_(x, g); var P = JSON.parse(p.POS || '{}'); x.pos = { toko: P.toko || '', alamat: P.alamat || '', kaki: P.kaki === undefined ? 'Terima kasih' : P.kaki, kertas: P.kertas || 58 }; return JSON.stringify(x); }
/** Nama dan logo perusahaan untuk halaman masuk. Hanya ini yang boleh dilihat sebelum login. */
function merek() { var p = props_().getProperties(), x = JSON.parse(p.KOP || '{}'), g = ''; for (var i = 0; p['LOGO_' + i]; i++) g += p['LOGO_' + i]; bawaan_(x, g); return JSON.stringify({ bahasa: umum_().bahasa || '', nama: x.nama || '', logo: x.logo, lw: x.lw || 0, lh: x.lh || 0 }); }
function bawaan_(x, g) { var l = g ? null : /^(\d+)x(\d+)\|(.+)$/.exec(LOGO_PT); x.logo = g || (l ? l[3] : ''); if (l) { x.lw = Number(l[1]); x.lh = Number(l[2]); } x.nama = x.nama || NAMA_PT; }
/** Pengaturan Umum: aturan perusahaan. Boleh dibaca semua akun, hanya Superadmin yang mengubah. */
var ATUR_UMUM = { siap: { mp: [0, 1, 1], so: [0, 1, 1] }, ppn: [0, 100], tempo: [1, 365, 1], tipis: [1, 365, 1], lama: [7, 1000, 1], pasar: { Shopee: [0, 120, 1], 'TikTok Shop': [0, 120, 1], Tokopedia: [0, 120, 1], Lazada: [0, 120, 1], Website: [0, 120, 1], Lainnya: [0, 120, 1] }, patok: { bersih: [0, 100], kotor: [0, 100], lancar: [0, 20], hutang: [0, 20], siklus: [1, 1000, 1] } };
function umum_() { var o = JSON.parse(props_().getProperty('UMUM') || '{}'); if (o.ppn === undefined || !o.v && PPN_PT === 0) o.ppn = PPN_PT; return o; } // v: disimpan setelah PPN menjadi aturan untuk semua penjualan
/** PPN di dalam harga marketplace dan kasir. 0: perusahaan belum PKP, jadi penjualan dicatat penuh dan PPN dari vendor masuk ke harga perolehan. */
var PPNP_ = null; function persenPpn_() { if (PPNP_ === null) PPNP_ = umum_().ppn; return PPNP_; }
function modePos_(P) { return persenPpn_() ? P.ppn || 'termasuk' : 'tanpa'; }
/** Pesanan jenis ini (mp atau so) lewat Penyiapan Pesanan dan Packing. Bawaannya ya; diatur di Aturan Perusahaan. */
function lewatSiap_(j) { var s = umum_().siap; return !s || s[j] !== 0; }
function simpanUmum_(isi) {
  return terkunci_(function () {
    var u = JSON.parse(isi); if (!u.siap) u.siap = umum_().siap || { mp: 1, so: 1 };
    var saring = function (A, x) { var o = {}; Object.keys(A).forEach(function (k) { var a = A[k], v = x && x[k]; if (!Array.isArray(a)) { o[k] = saring(a, v); return; } if (typeof v !== 'number' || !(v >= a[0] && v <= a[1]) || a[2] && v % 1) throw new Error('Angka di Aturan Perusahaan belum benar.'); o[k] = v; }); return o; };
    var o = saring(ATUR_UMUM, u); o.bahasa = u.bahasa === 'en' ? 'en' : 'id'; o.v = 2; PPNP_ = null; props_().setProperty('UMUM', JSON.stringify(o)); catat_('Aturan Perusahaan', [JSON.stringify(o)]); return JSON.stringify(o);
  });
}
function muatDokumen_() { return JSON.stringify({ atur: aturSetuju_(), kop: JSON.parse(muatKop()), pengguna: JSON.parse(muatPengguna_()).pengguna }); }
function simpanDokumen_(isi) {
  return terkunci_(function () {
    var u = JSON.parse(isi), atur = {}, k = u.kop || {}, K = {}, p = props_(), g = String(k.logo || '');
    ['pr', 'po', 'cair'].forEach(function (j) {
      var ada = {}; atur[j] = [].concat(u.atur && u.atur[j] || []).map(function (t) {
        var n = teks_(t.nama).slice(0, 40), o = [].concat(t.orang || []).map(teks_), min = j !== 'pr' ? Number(t.min) || 0 : 0; if (!n) throw new Error('Isi nama jabatan di setiap tingkat.'); if (ada[n]) throw new Error('Jabatan ' + n + ' ditulis dua kali.'); ada[n] = 1;
        if (!o.length) throw new Error('Pilih minimal satu akun untuk ' + n + '.'); if (min < 0 || min > 1e15) throw new Error('Batas nilai ' + n + ' belum benar.');
        o.forEach(function (x) { var a = ambilAkun_(x); if (!a || !a.aktif || x !== SUPER && a.menu.indexOf(j) < 0) throw new Error('Akun ' + x + ' tidak aktif atau belum diberi menu ' + { pr: 'Permintaan Pembelian', po: 'Pesanan Pembelian', cair: 'Pengajuan Pencairan' }[j] + '.'); }); return { nama: n, orang: o, min: min };
      }); if (atur[j].length > 5) throw new Error('Maksimal 5 tingkat persetujuan.');
    });
    [['nama', 80], ['alamat', 200], ['telp', 60], ['email', 80], ['npwp', 40], ['kota', 40], ['catpo', 300], ['catsj', 300]].forEach(function (x) { K[x[0]] = teks_(k[x[0]]).slice(0, x[1]); });
    if (g && (!/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(g) || g.length > 80000)) throw new Error('Logo belum benar atau terlalu besar.'); K.lw = Number(k.lw) || 0; K.lh = Number(k.lh) || 0;
    var lama = p.getProperties(); Object.keys(lama).forEach(function (n) { if (n.indexOf('LOGO_') === 0) p.deleteProperty(n); }); for (var i = 0; i * 8000 < g.length; i++) p.setProperty('LOGO_' + i, g.slice(i * 8000, (i + 1) * 8000));
    p.setProperty('SETUJU', JSON.stringify(atur)); p.setProperty('KOP', JSON.stringify(K));
    catat_('Persetujuan & Cetakan', ['Permintaan: ' + (atur.pr.map(function (t) { return t.nama + ' (' + t.orang.join(', ') + ')'; }).join(' > ') || 'satu tingkat') + '; Pesanan: ' + (atur.po.map(function (t) { return t.nama + ' (' + t.orang.join(', ') + ')'; }).join(' > ') || 'satu tingkat') + '; Pencairan: ' + (atur.cair.map(function (t) { return t.nama + ' (' + t.orang.join(', ') + ')'; }).join(' > ') || 'satu tingkat')]);
    return muatDokumen_();
  });
}

// ========== Pembelian: Purchase Order ==========
// File 05. Purchase Order. Sheet PO: satu baris satu barang. Sheet Jurnal_PO: satu baris satu nomor PO, berisi jumlah diskon, PPN, ongkos kirim, dan total. PPN dan ongkos kirim diisi per barang; diskon per PO, dibagi ke setiap barang menurut nilainya.
var LEBAR_PO = 17, LEBAR_JPO = 15, STATUS_PO = ['Menunggu', 'Disetujui', 'Ditolak', 'Batal'];
var JUDUL_PO = ['Nomor PO', 'Tanggal', 'Kode Vendor', 'Nama Vendor', 'Nomor PR', 'Kode Material', 'Nama Material', 'Qty', 'Satuan', 'Harga / Unit', 'Total Pembelian', 'Diskon', 'PPN %', 'PPN', 'Ongkos Kirim', 'Total', 'Status'];
var JUDUL_JPO = ['Nomor PO', 'Tanggal', 'Kode Vendor', 'Nama Vendor', 'Subtotal', 'Diskon %', 'Diskon', 'PPN', 'Ongkos Kirim', 'Total', 'Jatuh Tempo (Hari)', 'Catatan', 'Status', 'Akun Debit', 'Akun Kredit'];
function sheetBerjudul_(ss, nama, judul, file) {
  var sh = ss.getSheetByName(nama); if (!sh) throw new Error('Sheet ' + nama + ' tidak ditemukan di file ' + (file || 'Purchase Order') + '.');
  var j = sh.getRange(3, 1, 1, judul.length).getValues()[0];
  judul.forEach(function (x, i) { if (teks_(j[i]) !== x) throw new Error('Judul kolom sheet ' + nama + ' berubah. ' + x + ' harus di ' + sh.getRange(3, i + 1).getA1Notation() + '.'); });
  return sh;
}
function bacaPo_(ss) {
  var sh = sheetBerjudul_(ss, 'PO', JUDUL_PO), sj = sheetBerjudul_(ss, 'Jurnal_PO', JUDUL_JPO), tz = ss.getSpreadsheetTimeZone(), peta = {}, l = [];
  var n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1), m = Math.max(0, akhirKolom_(sj, 1) - AWAL + 1);
  (m ? sj.getRange(AWAL, 1, m, LEBAR_JPO).getValues() : []).forEach(function (r, i) {
    var no = teks_(r[0]); if (!no || peta[no]) return;
    peta[no] = { nomor: no, tanggal: tanggal_(r[1], tz), vk: teks_(r[2]), vendor: teks_(r[3]), dpct: Number(r[5]) || 0, diskon: Number(r[5]) ? 0 : Number(r[6]) || 0, hari: teks_(r[10]) === '' || isNaN(r[10]) || r[10] instanceof Date ? null : Number(r[10]), catatan: teks_(r[11]), status: STATUS_PO.indexOf(teks_(r[12])) >= 0 ? teks_(r[12]) : 'Menunggu', barang: [], baris: [], bj: i + 1 };
    l.push(peta[no]);
  });
  (n ? sh.getRange(AWAL, 1, n, LEBAR_PO).getValues() : []).forEach(function (r, i) {
    var x = peta[teks_(r[0])]; if (!x) return;
    x.barang.push({ pr: teks_(r[4]), kode: teks_(r[5]), nama: teks_(r[6]), qty: Number(r[7]) || 0, satuan: teks_(r[8]), harga: Number(r[9]) || 0, ppnp: Number(r[12]) || 0, ongkir: Number(r[14]) || 0 }); x.baris.push(i + 1);
  });
  return { l: l, sh: sh, sj: sj, akhir: n, akhirJ: m, tz: tz };
}
function kirimPo_(l) { var S = petaSetuju_('po', fileLuar_('Purchase Order')); return JSON.stringify({ po: l.map(function (x) { return { nomor: x.nomor, tanggal: x.tanggal, vk: x.vk, vendor: x.vendor, dpct: x.dpct, diskon: x.diskon, hari: x.hari, catatan: x.catatan, status: x.status, setuju: S(x, hitungPo_(x).total), barang: x.barang }; }) }); }
function muatPo() { jaga_(); return kirimPo_(bacaPo_(fileLuar_('Purchase Order')).l); }
function hitungPo_(x) { // sama dengan perhitungan di web (src/js/po.js)
  var jml = x.barang.map(function (b) { return Math.round(b.qty * b.harga); }), sub = jml.reduce(function (a, n) { return a + n; }, 0), dis = x.dpct ? Math.round(sub * x.dpct / 100) : Math.round(x.diskon), bagi = 0, ppn = 0, ong = 0;
  var br = x.barang.map(function (b, i) { var d = i === jml.length - 1 ? dis - bagi : sub ? Math.round(dis * jml[i] / sub) : 0, p = Math.round((jml[i] - d) * b.ppnp / 100), o = Math.round(b.ongkir); bagi += d; ppn += p; ong += o; return { jml: jml[i], dis: d, ppn: p, ong: o, total: jml[i] - d + p + o }; });
  return { sub: sub, dis: dis, ppn: ppn, ong: ong, total: sub - dis + ppn + ong, br: br };
}
function simpanPo(isi) { jaga_();
  return terkunci_(function () {
    var ubah = JSON.parse(isi).po || {}, ss = fileLuar_('Purchase Order'), d = bacaPo_(ss), l = d.l, ringkas = [], tulis = {}, jurnal = {}, setuju = null, catatan = [];
    var cari = function (n) { return l.filter(function (x) { return x.nomor === n; })[0]; }, hari = function (t) { return t ? Utilities.parseDate(t, d.tz, 'yyyy-MM-dd') : ''; };
    Object.keys(ubah).forEach(function (k) {
      var u = ubah[k], x = cari(teks_(u.nomor));
      if (!u.buat && !x) throw new Error(u.nomor + ' sudah dihapus orang lain. Muat ulang halaman.');
      if (!u.buat && u.cek && x.status !== u.cek) throw new Error('Status ' + u.nomor + ' baru saja diubah orang lain menjadi ' + x.status + '. Muat ulang halaman.');
      if (u.hapus) { if (x.status === 'Disetujui') throw new Error(x.nomor + ' sudah disetujui, jadi tidak bisa dihapus.'); x.baris.forEach(function (b) { tulis[b] = null; }); jurnal[x.bj] = null; l.splice(l.indexOf(x), 1); ringkas.push('Hapus ' + x.nomor); return; }
      if (!u.barang) {
        if (STATUS_PO.indexOf(u.status) < 0) throw new Error('Status belum benar.');
        if (x.status === 'Disetujui' && u.status !== 'Disetujui') { var bm = bacaMasuk_(fileLuar_('Warehouse')).l.filter(function (m) { return m.po === x.nomor && m.status === 'Diterima'; })[0]; if (bm) throw new Error('Barang ' + x.nomor + ' sudah diterima di ' + bm.nomor + '. Batalkan penerimaannya dulu.'); }
        x.status = putuskan_('po', x, u, hitungPo_(x).total, catatan); ringkas.push(x.nomor + ' ' + teksPutusan_(u, x));
      } else {
        if (x && !u.buat && (x.status === 'Batal' || x.status === 'Disetujui')) throw new Error(x.nomor + (x.status === 'Batal' ? ' sudah dibatalkan, jadi tidak bisa diubah.' : ' sudah disetujui, jadi tidak bisa diubah. Batalkan persetujuannya dulu.'));
        var c = { nomor: teks_(u.nomor), tanggal: teks_(u.tanggal), vk: teks_(u.vk), vendor: teks_(u.vendor), hari: u.hari, catatan: teks_(u.catatan), dpct: u.dpct || 0, diskon: u.dpct ? 0 : u.diskon || 0, status: u.status === 'Ditolak' ? 'Ditolak' : 'Menunggu', baris: x && !u.buat ? x.baris : [], bj: x && !u.buat ? x.bj : 0,
          barang: u.barang.map(function (b) { return { pr: teks_(b.pr), kode: teks_(b.kode), nama: teks_(b.nama), qty: b.qty, satuan: teks_(b.satuan), harga: b.harga, ppnp: b.ppnp || 0, ongkir: b.ongkir || 0 }; }) };
        periksaPo_(c);
        if (!setuju) { setuju = {}; bacaPr_(sheetPr_(ss)).l.forEach(function (p) { if (p.status === 'Disetujui') p.barang.forEach(function (b) { setuju[p.nomor + '|' + b.kode] = 1; }); }); }
        c.barang.forEach(function (b) { if (!setuju[b.pr + '|' + b.kode]) throw new Error(b.nama + ' tidak ada di ' + b.pr + ' yang disetujui. Muat ulang halaman.'); });
        if (u.buat) {
          var awalan = 'PO' + c.tanggal.replace(/-/g, '');
          if (!/^PO\d{16}$/.test(c.nomor) || c.nomor.indexOf(awalan) !== 0 || x) { var akhir = 0; l.forEach(function (y) { if (y.nomor.indexOf(awalan) === 0) akhir = Math.max(akhir, Number(y.nomor.slice(10)) || 0); }); c.nomor = awalan + ('0000000' + (akhir + 1)).slice(-8); }
          c.bj = ++d.akhirJ; l.push(c);
        } else l[l.indexOf(x)] = c;
        while (c.baris.length > c.barang.length) tulis[c.baris.pop()] = null;
        while (c.baris.length < c.barang.length) c.baris.push(++d.akhir);
        x = c; catatan.push([c.nomor, u.buat ? 'Diajukan' : 'Diubah', '']); ringkas.push((u.buat ? 'Tambah ' : 'Ubah ') + c.nomor + ' (' + c.vendor + ', ' + c.barang.length + ' barang, total ' + hitungPo_(c).total + ')');
      }
      var h = hitungPo_(x); // PO belum menjadi jurnal, jadi kolom akun dikosongkan; Hutang Dagang dicatat saat barang diterima (sheet IN)
      x.barang.forEach(function (b, i) { tulis[x.baris[i]] = [aman_(x.nomor), hari(x.tanggal), aman_(x.vk), aman_(x.vendor), aman_(b.pr), aman_(b.kode), aman_(b.nama), b.qty, aman_(b.satuan), b.harga, h.br[i].jml, h.br[i].dis || '', b.ppnp || '', h.br[i].ppn || '', h.br[i].ong || '', h.br[i].total, x.status]; });
      jurnal[x.bj] = [aman_(x.nomor), hari(x.tanggal), aman_(x.vk), aman_(x.vendor), h.sub, x.dpct || '', h.dis || '', h.ppn || '', h.ong || '', h.total, x.hari === null ? '' : x.hari, aman_(x.catatan), x.status, '', ''];
    });
    tulisPeta_(d.sh, tulis, LEBAR_PO); tulisPeta_(d.sj, jurnal, LEBAR_JPO); tulisSetuju_(ss, catatan); kabari_('po', ss, catatan, l, { nama: 'Pesanan pembelian', buka: 'po', total: function (x) { return hitungPo_(x).total; }, info: function (x) { return [['Vendor', x.vendor], ['Total', rpTeks_(hitungPo_(x).total)]]; } });
    catat_('Purchase Order', ringkas);
    SpreadsheetApp.flush();
    return kirimPo_(l);
  });
}
function periksaPo_(c) {
  var t = /^\d{4}-\d{2}-\d{2}$/, ok = function (x, max) { return typeof x === 'number' && isFinite(x) && x >= 0 && x <= max; };
  if (!t.test(c.tanggal)) throw new Error('Tanggal PO belum benar.');
  if (typeof c.hari !== 'number' || c.hari % 1 || c.hari < 0 || c.hari > 365) throw new Error('Jatuh tempo harus 0 sampai 365 hari. Muat ulang halaman kalau pilihannya belum muncul.');
  if (!c.vendor || c.catatan.length > 500) throw new Error('Vendor kosong atau catatan terlalu panjang.');
  if (!c.barang.length || c.barang.length > 300) throw new Error('PO harus berisi 1 sampai 300 barang.');
  c.barang.forEach(function (b) { if (!b.pr || !b.kode || !b.nama) throw new Error('Barang ' + (b.nama || b.kode) + ' belum lengkap.'); if (!ok(b.qty, 1e9) || !b.qty || !ok(b.harga, 1e12) || !b.harga) throw new Error('Qty dan harga ' + b.nama + ' harus lebih dari 0.'); if (!ok(b.ppnp, 100) || !ok(b.ongkir, 1e13)) throw new Error('PPN atau ongkos kirim ' + b.nama + ' belum benar.'); });
  if (!ok(c.dpct, 100) || !ok(c.diskon, 1e13)) throw new Error('Diskon belum benar.');
  var h = hitungPo_(c); if (h.dis > h.sub) throw new Error('Diskon lebih besar dari subtotal.');
}

// ========== Beberapa gudang ==========
// Daftar gudang disimpan di Script Properties (GUDANG). Yang pertama, GD01, adalah gudang utama. Selama gudangnya hanya satu, tidak ada yang berubah di sheet.
// Setelah gudang kedua dibuat, sheet IN, OUT, dan RETUR mendapat kolom Gudang di paling kanan; yang kosong berarti gudang utama. Pindah barang antar gudang ada di sheet Pindah Gudang.
// Pindah gudang bukan penjualan: nilai persediaan tidak berubah, jadi tidak ada jurnal.
var UTAMA = 'GD01', PINDAH = 'Pindah Gudang', JUDUL_PG = ['Nomor Pindah', 'Tanggal Kirim', 'Dari Gudang', 'Ke Gudang', 'Kode Material', 'Nama Material', 'Nomor PO Receipt', 'Qty Kirim', 'Satuan', 'Total Nilai', 'Qty Terima', 'Tanggal Terima', 'Penerima', 'Catatan', 'Status', 'Dibuat Oleh'], GD_ = null;
function daftarGd_() { if (!GD_) { GD_ = JSON.parse(props_().getProperty('GUDANG') || '[]'); if (!GD_.length) GD_ = [{ k: UTAMA, nama: 'Gudang Utama', alamat: '', pj: '', aktif: true }]; } return GD_; }
function banyakGd_() { return daftarGd_().length > 1; }
function kodeGd_(x) { var k = teks_(x).split('|')[0].trim(); return k || UTAMA; }
function satuGd_(k) { return daftarGd_().filter(function (g) { return g.k === kodeGd_(k); })[0]; }
function namaGd_(k) { var g = satuGd_(k); return g ? g.nama : kodeGd_(k); }
function bacaGd_(x) { var k = kodeGd_(x); return k === UTAMA ? undefined : k; } // gudang utama tidak dikirim, supaya datanya tetap ringkas
function tulisGd_(k) { return aman_(kodeGd_(k) + ' | ' + namaGd_(k)); }
function judulGd_(ss, nama, judul) { if (!banyakGd_()) return judul; var j = judul.concat(['Gudang']); kolomBaru_(ss, nama, j); return j; }
function barisGd_(r, x) { return banyakGd_() ? r.concat([tulisGd_(x.gd)]) : r; }
function izinGd_(k) { if (SESI_.gd && SESI_.gd.length && SESI_.gd.indexOf(kodeGd_(k)) < 0) throw new Error('Akun ini tidak boleh mencatat di ' + namaGd_(k) + '.'); }
function pakaiGd_(k) { // gudang untuk transaksi baru. Kosong berarti gudang akun itu, atau gudang utama
  if (!banyakGd_()) return undefined; if (!teks_(k)) k = SESI_.gd && SESI_.gd[0] || UTAMA;
  var g = satuGd_(k); if (!g) throw new Error('Gudang tidak ditemukan. Muat ulang halaman.'); if (!g.aktif) throw new Error(g.nama + ' sudah nonaktif.'); izinGd_(k); return bacaGd_(k);
}
/** Sisa setiap lot di satu gudang. Sama dengan sisaGd di web (src/js/gudang.js). K: {masuk: [], keluar: {l}, retur: {l}, pindah: []} */
function sisaGd_(K, gd) {
  var m = {}, g = kodeGd_(gd), t = function (di, b, q) { if (kodeGd_(di) === g && q) { var k = b.por + '|' + b.kode; m[k] = tiga_((m[k] || 0) + q); } };
  K.masuk.forEach(function (x) { if (x.status === 'Diterima') x.barang.forEach(function (b) { t(x.gd, { por: x.nomor, kode: b.kode }, b.qs); }); });
  K.keluar.l.forEach(function (x) { if (x.status === 'Keluar') x.barang.forEach(function (b) { t(x.gd, b, -b.qty); }); });
  K.retur.l.forEach(function (x) { if (x.status === 'Selesai') x.barang.forEach(function (b) { t(x.gd, b, x.jenis === 'Barang Masuk' ? -b.qty : b.qty); }); });
  K.pindah.forEach(function (x) { if (x.status !== 'Batal') x.barang.forEach(function (b) { t(x.dari, b, -b.qty); t(x.ke, b, b.terima); }); });
  gerakOp_().forEach(function (o) { t(o.gd, o, o.q); });
  return m;
}
/** Semua lot, dengan sg = yang bisa diambil di gudang gd. Harga perolehan tetap dihitung dari sisa seluruh gudang. */
function lotGd_(K, gd) { var L = lot_(K.masuk, K.keluar.l, K.retur.l), m = banyakGd_() ? sisaGd_(K, gd) : null; Object.keys(L).forEach(function (k) { L[k].sg = m ? m[k] || 0 : L[k].sisa; }); return L; }
function diGd_(k) { return banyakGd_() ? ' di ' + namaGd_(k) : ''; }
function sheetPg_(ss, buat) {
  var sh = ss.getSheetByName(PINDAH); if (sh) return sheetBerjudul_(ss, PINDAH, JUDUL_PG, 'Gudang'); if (!buat) return null;
  sh = ss.insertSheet(PINDAH); sh.getRange(1, 1).setValue('Pindah Gudang'); sh.getRange(2, 1).setValue('Diisi dari ERP. Barang yang sudah dikirim tetapi belum diterima dihitung dalam perjalanan.');
  sh.getRange(3, 1, 1, JUDUL_PG.length).setValues([JUDUL_PG]); sh.setFrozenRows(3); return sh;
}
function bacaPindah_(ss, buat) {
  if (!sheetPg_(ss, buat)) return { l: [], sh: null, akhir: 0, tz: ss.getSpreadsheetTimeZone() };
  return bacaBaris_(ss, PINDAH, JUDUL_PG, function (r, tz) { return {
    x: { tanggal: tanggal_(r[1], tz), dari: kodeGd_(r[2]), ke: kodeGd_(r[3]), terima: tanggal_(r[11], tz), penerima: teks_(r[12]), catatan: teks_(r[13]), status: teks_(r[14]) || 'Dikirim', oleh: teks_(r[15]) },
    b: { kode: teks_(r[4]), nama: teks_(r[5]), por: teks_(r[6]), qty: Number(r[7]) || 0, satuan: teks_(r[8]), nilai: Number(r[9]) || 0, terima: Number(r[10]) || 0 } }; });
}
function kirimPindah_(l) { return JSON.stringify({ pindah: polos_(l, ['nomor', 'tanggal', 'dari', 'ke', 'terima', 'penerima', 'catatan', 'status', 'oleh', 'barang']) }); }
function muatPindah() { jaga_(); return kirimPindah_(bacaPindah_(fileLuar_('Warehouse')).l); }
function semuaGd_(ss, buat) { return { masuk: bacaMasuk_(ss).l, keluar: bacaKeluar_(ss), retur: bacaRetur_(ss), pg: buat = bacaPindah_(ss, buat), pindah: buat.l }; }
/** isi: {pindah: {k: {...}}}. buat: {tanggal, dari, ke, catatan, barang: [{kode, por, qty}]}; diterima: {tanggal, penerima, barang: [jumlah]}; sisa: 'terima' atau 'balik'; status: 'Batal'. */
function simpanPindah(isi) { jaga_();
  return terkunci_(function () {
    var ubah = JSON.parse(isi).pindah || {}, K = semuaGd_(fileLuar_('Warehouse'), 1), d = K.pg, l = d.l, tulis = {}, ringkas = [], hari = function (t) { return t ? Utilities.parseDate(t, d.tz, 'yyyy-MM-dd') : ''; };
    var tglOk = function (t, apa) { t = teks_(t); if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) throw new Error('Tanggal ' + apa + ' belum benar.'); cekHari_(t, d.tz, apa); return t; };
    Object.keys(ubah).forEach(function (k) {
      var u = ubah[k], x = l.filter(function (x) { return x.nomor === teks_(u.nomor); })[0], L;
      if (u.buat) {
        if (!banyakGd_()) throw new Error('Buat gudang kedua dulu di Master Data, Gudang.');
        x = { tanggal: tglOk(u.tanggal, 'kirim'), dari: kodeGd_(pakaiGd_(u.dari)), ke: kodeGd_(u.ke), terima: '', penerima: '', catatan: teks_(u.catatan), status: 'Dikirim', oleh: SESI_.nama || SESI_.u, baris: [], barang: barangLot_(u.barang) };
        var g = satuGd_(x.ke); if (!teks_(u.ke) || !g || !g.aktif) throw new Error('Pilih gudang tujuan.'); if (x.dari === x.ke) throw new Error('Gudang asal dan tujuan tidak boleh sama.'); if (x.catatan.length > 500) throw new Error('Catatan terlalu panjang.');
        L = lotGd_(K, x.dari);
        x.barang.forEach(function (b) { var o = L[b.por + '|' + b.kode]; if (!o) throw new Error(b.kode + ' tidak ada di ' + b.por + '. Muat ulang halaman.');
          if (o.tanggal > x.tanggal) throw new Error(o.nama + ' di ' + b.por + ' baru masuk ' + balikTgl_(o.tanggal) + '.'); if (b.qty > o.sg) throw new Error('Stok ' + o.nama + ' dari ' + b.por + diGd_(x.dari) + ' hanya ' + o.sg + ' ' + o.satuan + '. Muat ulang halaman.');
          b.nama = o.nama; b.satuan = o.satuan; b.nilai = ambilNilai_(o.nilai, o.sisa, b.qty); b.terima = 0; });
        x.nomor = nomorUrut_('PG', x.tanggal, teks_(u.nomor), l); while (x.baris.length < x.barang.length) x.baris.push(++d.akhir); l.push(x);
        ringkas.push('Kirim ' + x.nomor + ' dari ' + namaGd_(x.dari) + ' ke ' + namaGd_(x.ke) + ' (' + x.barang.length + ' baris)');
      } else {
        if (!x) throw new Error(u.nomor + ' tidak ditemukan. Muat ulang halaman.');
        if (u.cek && x.status !== u.cek) throw new Error('Status ' + x.nomor + ' baru saja diubah orang lain menjadi ' + x.status + '. Muat ulang halaman.');
        if (u.diterima) {
          if (x.status !== 'Dikirim') throw new Error(x.nomor + ' tidak sedang dikirim.'); izinGd_(x.ke);
          var q = u.diterima.barang || []; x.terima = tglOk(u.diterima.tanggal, 'terima'); if (x.terima < x.tanggal) throw new Error('Tanggal terima tidak boleh sebelum tanggal kirim.');
          x.penerima = teks_(u.diterima.penerima); if (!x.penerima || x.penerima.length > 80) throw new Error('Isi nama penerima.');
          x.barang.forEach(function (b, i) { var n = q[i]; if (typeof n !== 'number' || !isFinite(n) || n < 0 || tiga_(n) > b.qty) throw new Error('Jumlah ' + b.nama + ' yang diterima belum benar.'); b.terima = tiga_(n); });
          x.status = x.barang.some(function (b) { return b.terima < b.qty; }) ? 'Selisih' : 'Diterima'; ringkas.push(x.nomor + ' diterima di ' + namaGd_(x.ke) + (x.status === 'Selisih' ? ', ada selisih' : ''));
        } else if (u.sisa) {
          if (x.status !== 'Selisih') throw new Error(x.nomor + ' tidak punya selisih.'); var ket = [];
          x.barang.forEach(function (b) { var s = tiga_(b.qty - b.terima); if (!s) return; ket.push(b.nama + ' ' + s + ' ' + b.satuan); if (u.sisa === 'balik') { b.nilai = Math.round(b.nilai * b.terima / b.qty); b.qty = b.terima; } else b.terima = b.qty; });
          izinGd_(u.sisa === 'balik' ? x.dari : x.ke); x.status = 'Diterima'; ket = ket.join(', ') + (u.sisa === 'balik' ? ' kembali ke ' + namaGd_(x.dari) : ' menyusul diterima'); x.catatan = ((x.catatan ? x.catatan + '. ' : '') + ket).slice(0, 500); ringkas.push(x.nomor + ': ' + ket);
        } else if (u.status === 'Batal') {
          if (x.status === 'Batal') return; kunciP_(x.tanggal, x.nomor); if (SESI_.gd && SESI_.gd.length && SESI_.gd.indexOf(x.dari) < 0) izinGd_(x.ke);
          L = lotGd_(K, x.ke); x.barang.forEach(function (b) { var o = L[b.por + '|' + b.kode]; if (b.terima && (!o || o.sg < b.terima)) throw new Error(b.nama + ' sudah keluar dari ' + namaGd_(x.ke) + ', jadi ' + x.nomor + ' tidak bisa dibatalkan.'); });
          x.status = 'Batal'; ringkas.push(x.nomor + ' dibatalkan');
        } else throw new Error('Perintah tidak lengkap. Muat ulang halaman.');
      }
      x.barang.forEach(function (b, i) { tulis[x.baris[i]] = [aman_(x.nomor), hari(x.tanggal), tulisGd_(x.dari), tulisGd_(x.ke), aman_(b.kode), aman_(b.nama), aman_(b.por), b.qty, aman_(b.satuan), b.nilai, x.terima ? b.terima : '', hari(x.terima), aman_(x.penerima), aman_(x.catatan), x.status, aman_(x.oleh)]; });
    });
    tulisPeta_(d.sh, tulis, JUDUL_PG.length); catat_('Pindah Gudang', ringkas); SpreadsheetApp.flush(); return kirimPindah_(l);
  });
}
// ========== Stock Opname ==========
// Sheet Stock Opname di file 07. Gudang, dibuat sendiri saat pertama dipakai. Satu baris satu barang yang dihitung; barang yang tidak dihitung tidak dicatat dan stoknya tidak berubah.
// Selama Dihitung, stok belum berubah. Saat Selesai: yang kurang mengurangi lot terlama di gudang itu, yang lebih menjadi lot baru bernomor sama dengan nomor opname. Rinciannya di kolom Rincian Lot: [[kode barang masuk, qty, nilai, akun persediaan]].
// Selisih = hasil hitung dikurangi stok sistem saat barang itu dihitung, jadi barang yang keluar masuk setelahnya tetap benar.
// Beberapa PIC boleh menghitung di satu nomor. Hitungan setiap PIC disimpan sendiri di Rincian PIC: [[nama, qty, stok sistem saat dihitung, keterangan]], dan Hasil Hitung adalah jumlahnya, jadi barang yang ada di dua rak boleh dihitung dua orang.
// Status PIC: [[nama, 1 kalau bagiannya sudah selesai, username]], sama di setiap baris nomor itu. Satu nomor adalah satu grup: anggotanya dipilih dari akun ERP, dan setiap anggota menghitung dari akunnya sendiri.
// Jurnal (disusun di web): kurang = debit Kerugian/Keuntungan Persediaan, kredit persediaan; lebih = kebalikannya. Lot "Tanpa jurnal" tetap tanpa jurnal.
var OPNAME = 'Stock Opname', JUDUL_OP = ['Nomor Opname', 'Tanggal', 'Gudang', 'Kode Material', 'Nama Material', 'Satuan', 'Stok Sistem', 'Hasil Hitung', 'Selisih', 'Nilai Selisih', 'Keterangan', 'Petugas', 'Catatan', 'Status', 'Akun Selisih', 'Dibuat Oleh', 'Diselesaikan Oleh', 'Rincian Lot', 'Harga Pokok', 'Rincian PIC', 'Status PIC', 'Nama Grup'], STATUS_OP = ['Dihitung', 'Selesai', 'Batal'];
function sheetOp_(ss, buat) {
  var sh = ss.getSheetByName(OPNAME); if (sh) { if (!teks_(sh.getRange(3, JUDUL_OP.length).getValue())) for (var i = 20; i <= JUDUL_OP.length; i++) kolomBaru_(ss, OPNAME, JUDUL_OP.slice(0, i)); return sheetBerjudul_(ss, OPNAME, JUDUL_OP, 'Gudang'); } if (!buat) return null;
  sh = ss.insertSheet(OPNAME); sh.getRange(1, 1).setValue('Stock Opname'); sh.getRange(2, 1).setValue('Diisi dari ERP. Stok berubah setelah statusnya Selesai. Jangan mengubah kolom Rincian Lot.');
  sh.getRange(3, 1, 1, JUDUL_OP.length).setValues([JUDUL_OP]); sh.setFrozenRows(3); return sh;
}
function bacaOpname_(ss, buat) {
  if (!sheetOp_(ss, buat)) return { l: [], sh: null, akhir: 0, tz: ss.getSpreadsheetTimeZone() };
  var d = bacaBaris_(ss, OPNAME, JUDUL_OP, function (r, tz) { var urai = function (i) { if (!teks_(r[i])) return []; try { return JSON.parse(r[i]); } catch (e) { throw new Error('Kolom ' + JUDUL_OP[i] + ' di sheet Stock Opname rusak, di nomor ' + teks_(r[0]) + '.'); } }, lot = urai(17), pic = urai(19), tim = urai(20); if (!pic.length) pic = [[teks_(r[11]), Number(r[7]) || 0, Number(r[6]) || 0, teks_(r[10])]]; if (!tim.length) tim = [[teks_(r[11]), 0]]; return {
    x: { tanggal: tanggal_(r[1], tz), gd: bacaGd_(r[2]), petugas: teks_(r[11]), catatan: teks_(r[12]), status: STATUS_OP.indexOf(teks_(r[13])) < 0 ? 'Dihitung' : teks_(r[13]), akun: teks_(r[14]), oleh: teks_(r[15]), oleh2: teks_(r[16]), tim: tim, nama: teks_(r[21]) },
    b: { kode: teks_(r[3]), nama: teks_(r[4]), satuan: teks_(r[5]), sis: Number(r[6]) || 0, hit: Number(r[7]) || 0, nilai: Number(r[9]) || 0, ket: teks_(r[10]), lot: lot, hpp: Number(r[18]) || 0, pic: pic } }; });
  d.l.forEach(function (x) { x.barang = x.barang.filter(function (b) { return b.kode; }); }); return d; // opname yang baru dimulai belum punya barang, isinya satu baris tanpa kode
}
function kirimOpname_(l) { return JSON.stringify({ opname: polos_(l, ['nomor', 'tanggal', 'gd', 'petugas', 'catatan', 'status', 'akun', 'oleh', 'oleh2', 'tim', 'nama', 'barang']) }); }
function muatOpname() { jaga_(); return kirimOpname_(bacaOpname_(fileLuar_('Warehouse')).l); }
/** Akun yang bisa dipilih menjadi anggota grup. ok: 0 kalau akun itu belum punya menu Stock Opname. */
function akunOpname_() {
  var p = props_().getProperties(); return Object.keys(p).filter(function (k) { return k.indexOf('AKUN_') === 0; }).map(function (k) { return JSON.parse(p[k]); }).filter(function (a) { return a.aktif; }).map(function (a) { return { u: a.u, nama: a.nama || a.u, ok: a.u === SUPER || (a.menu || []).indexOf('opname') >= 0 ? 1 : 0, gd: a.u === SUPER ? [] : a.gd || [] }; }).sort(function (a, b) { return a.nama.toLowerCase() < b.nama.toLowerCase() ? -1 : 1; });
}
function muatAkunOpname() { jaga_(); return JSON.stringify({ akun: akunOpname_() }); }
/** Perubahan stok dari opname yang sudah selesai, satu isi per lot. q dan n negatif untuk yang kurang. */
function gerakOp_() {
  var m = []; bacaOpname_(fileLuar_('Warehouse')).l.forEach(function (x) { if (x.status === 'Selesai') x.barang.forEach(function (b) { b.lot.forEach(function (o) { m.push({ nomor: x.nomor, tanggal: x.tanggal, gd: x.gd, kode: b.kode, nama: b.nama, satuan: b.satuan, por: o[0], q: o[1], n: o[2], akun: o[3] }); }); }); }); return m;
}
/**
 * isi: {opname: {k: {...}}}. Grup: {buat atau grup: true dengan cek, nama, tanggal, gd, catatan, anggota: [username]}. Menghitung: {cek: 'Dihitung', siap, auto: true kalau disimpan otomatis, baris}. Menyelesaikan: {cek, selesai: true, hpp: {kode: harga}, lihat: [jumlah barang, jumlah hitungan, jumlah stok sistem]}. Membatalkan: {status: 'Batal'}.
 * baris hanya yang diubah anggota itu: [[kode, stok sistem saat dihitung, hasil hitung atau null kalau dihapus, keterangan]], jadi hitungan anggota lain tidak tertimpa.
 */
function simpanOpname(isi) { jaga_();
  return terkunci_(function () {
    var ubah = JSON.parse(isi).opname || {}, ss = fileLuar_('Warehouse'), d = bacaOpname_(ss, 1), l = d.l, tulis = {}, ringkas = [], K = null, mat = null, W = JUDUL_OP.length;
    var stok = function (gd) { if (!K) K = semuaGd_(ss); return lotGd_(K, gd); }, jumlah = function (n, apa) { if (typeof n !== 'number' || !isFinite(n) || n < 0 || n > 1e12) throw new Error('Jumlah ' + apa + ' belum benar.'); return tiga_(n); };
    Object.keys(ubah).forEach(function (k) {
      var hanya = null, u = ubah[k], x = u.nomor && l.filter(function (x) { return x.nomor === teks_(u.nomor); })[0];
      if (u.buat) { x = { status: 'Dihitung', gd: pakaiGd_(u.gd), barang: [], baris: [], oleh: SESI_.nama || SESI_.u, oleh2: '', akun: '', tim: [], nama: '' }; }
      else { if (!x) throw new Error(u.nomor + ' tidak ditemukan. Muat ulang halaman.'); izinGd_(x.gd); if (u.cek && x.status !== u.cek) throw new Error('Status ' + x.nomor + ' baru saja diubah orang lain menjadi ' + x.status + '. Muat ulang halaman.'); }
      if (u.status === 'Batal') {
        if (x.status === 'Batal') return; if (x.status === 'Selesai') kunciP_(x.tanggal, x.nomor);
        if (x.status === 'Selesai') {
          var pk = pemakai_(ss, x.nomor); if (pk) throw new Error('Barang yang ditambahkan ' + x.nomor + ' sudah dipakai di ' + pk + '. Batalkan ' + pk + ' dulu.');
        }
        x.status = 'Batal'; ringkas.push(x.nomor + ' dibatalkan');
      } else {
        if (x.status !== 'Dihitung') throw new Error(x.nomor + ' sudah ' + x.status.toLowerCase() + ', jadi tidak bisa diubah.');
        var aku = SESI_.nama || SESI_.u, nihil = function (n) { return !x.barang.some(function (b) { return b.pic.some(function (o) { return rapat_(o[0]) === rapat_(n); }); }); };
        // satu akun satu anggota. Nama yang kembar diberi username supaya hitungannya tidak tercampur
        var masukkan = function (u, nama) { var o = x.tim.filter(function (o) { return o[2] === u; })[0] || x.tim.filter(function (o) { return !o[2] && rapat_(o[0]) === rapat_(nama); })[0]; if (!o) { nama = nama.replace(/,/g, ' ').slice(0, 60); if (x.tim.some(function (o) { return rapat_(o[0]) === rapat_(nama); })) nama += ' (' + u + ')'; x.tim.push(o = [nama, 0, u]); } o[2] = u; return o; };
        if (u.buat || u.grup) {
          if (!u.buat && !SESI_.semua && x.oleh !== aku) throw new Error('Grup ini hanya bisa diubah oleh ' + x.oleh + ' atau Superadmin.');
          x.tanggal = teks_(u.tanggal); if (!/^\d{4}-\d{2}-\d{2}$/.test(x.tanggal)) throw new Error('Tanggal opname belum benar.'); cekHari_(x.tanggal, d.tz, 'opname');
          x.nama = teks_(u.nama); x.catatan = teks_(u.catatan); if (!x.nama || x.nama.length > 80 || x.catatan.length > 300) throw new Error('Isi nama grup, paling panjang 80 huruf.');
          var mau = {}, ang = u.anggota || [], semuaA = {}; akunOpname_().forEach(function (a) { semuaA[a.u] = a; }); if (!ang.length) throw new Error('Pilih minimal satu anggota.'); if (ang.length > 40) throw new Error('Satu grup paling banyak 40 anggota.');
          ang.forEach(function (k) { k = teks_(k); var a = semuaA[k]; if (!a) throw new Error('Akun ' + k + ' tidak ada atau nonaktif. Buka ulang isiannya.'); if (!a.ok) throw new Error(a.nama + ' belum punya menu Stock Opname. Tambahkan dulu di Pengguna & Akses.'); if (banyakGd_() && a.gd.length && a.gd.indexOf(kodeGd_(x.gd)) < 0) throw new Error(a.nama + ' tidak punya akses ke ' + namaGd_(x.gd) + '.'); mau[k] = 1; masukkan(k, a.nama); });
          x.tim = x.tim.filter(function (o) { if (mau[o[2]]) return true; if (nihil(o[0])) return false; if (!o[2]) return true; throw new Error(o[0] + ' sudah mengisi hitungan, jadi tidak bisa dikeluarkan dari grup.'); });
        } else if (!u.selesai) {
          var saya = x.tim.filter(function (o) { return o[2] === SESI_.u || !o[2] && rapat_(o[0]) === rapat_(aku); })[0]; if (!saya && !SESI_.semua) throw new Error('Akun ini belum menjadi anggota grup ini. Minta ' + x.oleh + ' menambahkannya.');
          var dulu = x.barang.slice(), timL = JSON.stringify(x.tim), sentuh = {}; saya = masukkan(SESI_.u, aku); saya[1] = u.siap ? 1 : 0; var ada = {}, isi1 = u.baris || []; x.barang.forEach(function (b) { ada[b.kode] = b; });
          isi1.forEach(function (r) {
            var kode = teks_(r[0]), b = ada[kode], hapus = r[2] === null; sentuh[kode] = 1; if (!b) { if (hapus) return; if (!mat) mat = petaMaterial_(); var m = mat[kode]; if (!m) throw new Error(kode + ' tidak ada di Database Produk atau Database Material.'); b = ada[kode] = { kode: kode, nama: teks_(m.nama + ' ' + (m.warna || '')), satuan: m.uk || konv_(m.satuan).uk, hpp: 0, pic: [] }; }
            b.pic = b.pic.filter(function (o) { return rapat_(o[0]) !== rapat_(saya[0]); }); if (!hapus) b.pic.push([saya[0], jumlah(r[2], b.nama), jumlah(r[1], b.nama), teks_(r[3]).slice(0, 200)]); if (!b.pic.length) { delete ada[kode]; return; }
            b.hit = tiga_(b.pic.reduce(function (a, o) { return a + o[1]; }, 0)); b.sis = b.pic[b.pic.length - 1][2]; b.ket = b.pic.map(function (o) { return o[3]; }).filter(Boolean).join('; ').slice(0, 500); b.nilai = 0; b.lot = [];
          });
          x.barang = Object.keys(ada).map(function (k) { return ada[k]; }); if (x.barang.length > 20000) throw new Error('Satu opname paling banyak 20.000 barang. Bagi per jenis barang.');
          // disimpan otomatis setiap beberapa detik, jadi yang ditulis hanya baris yang berubah, asal urutan baris lamanya tetap
          if (JSON.stringify(x.tim) === timL && dulu.length && dulu.every(function (b, i) { return x.barang[i] === b; })) hanya = function (b, i) { return i >= dulu.length || sentuh[b.kode]; };
        }
        if (u.selesai) kunciP_(x.tanggal, x.nomor || 'Opname'); if (u.selesai && !x.barang.length) throw new Error('Belum ada barang yang dihitung.'); x.petugas = x.tim.map(function (o) { return o[0]; }).join(', ');
        if (u.buat) { x.nomor = nomorUrut_('OP', x.tanggal, teks_(u.nomor), l); l.push(x); }
        if (u.selesai) {
          x.akun = akunPt_('selisih');
          // yang menyelesaikan harus sudah melihat hitungan terakhir semua PIC
          var T = [0, 0, 0]; x.barang.forEach(function (b) { T[0]++; T[1] = tiga_(T[1] + b.hit); T[2] = tiga_(T[2] + b.sis); if (u.hpp && Number(u.hpp[b.kode]) > 0) b.hpp = Number(u.hpp[b.kode]); }); if (!u.lihat || T.some(function (n, i) { return Math.abs(n - u.lihat[i]) > 0.0005; })) throw new Error('Ada hitungan baru dari anggota lain. Tutup, lalu periksa lagi sebelum diselesaikan.');
          var L = stok(x.gd), per = {}; Object.keys(L).forEach(function (i) { var o = L[i]; (per[o.kode] = per[o.kode] || []).push(o); });
          x.barang.forEach(function (b) {
            var s = tiga_(b.hit - b.sis), S = (per[b.kode] || []).sort(function (a, c) { return a.tanggal < c.tanggal ? -1 : a.tanggal > c.tanggal ? 1 : a.por < c.por ? -1 : a.por > c.por ? 1 : 0; }); b.lot = []; b.nilai = 0; if (!s) return;
            if (s < 0) { var q = -s; S.forEach(function (o) { if (q > 0 && o.sg > 0 && o.tanggal <= x.tanggal) { var n = Math.min(q, o.sg), v = ambilNilai_(o.nilai, o.sisa, n); b.lot.push([o.por, -n, -v, o.akun]); b.nilai -= v; q = tiga_(q - n); } });
              if (q > 0) throw new Error('Stok ' + b.nama + diGd_(x.gd) + ' tinggal ' + tiga_(-s - q) + ' ' + b.satuan + ', jadi tidak bisa dikurangi ' + -s + '. Hitung ulang barang itu.');
            } else { var sq = 0, sn = 0, z = S[S.length - 1]; S.forEach(function (o) { if (o.sisa > 0) { sq += o.sisa; sn += o.nilai; } }); var h = sq ? sn / sq : z ? z.harga : b.hpp, a = z && z.akun; if (!a) { if (!mat) mat = petaMaterial_(); a = mat[b.kode] && mat[b.kode].am; } if (!a) throw new Error('Akun masuk ' + b.nama + ' belum dipilih. Isi dulu di Database Produk atau Database Material.');
              b.nilai = Math.max(0, Math.round(h * s)); b.lot.push([x.nomor, s, b.nilai, a]); }
          });
          x.status = 'Selesai'; x.oleh2 = SESI_.nama || SESI_.u;
        }
        if (!u.auto) ringkas.push((u.buat ? 'Tambah ' : u.selesai ? 'Selesai ' : 'Ubah ') + x.nomor + ' (' + x.barang.length + ' barang' + (u.selesai ? ', selisih ' + x.barang.filter(function (b) { return b.lot.length; }).length + ' barang' : '') + ')');
      }
      var B = x.barang.length ? x.barang : [{ kode: '', nama: '', satuan: '', sis: 0, hit: 0, ket: '', lot: [], pic: [] }];
      B.forEach(function (b, i) { if (x.baris.length <= i) x.baris.push(++d.akhir); if (hanya && !hanya(b, i)) return; var r = b.lot.length ? JSON.stringify(b.lot) : ''; if (r.length > 49000) throw new Error('Selisih ' + b.nama + ' diambil dari terlalu banyak kode barang masuk. Bagi menjadi dua opname.');
        tulis[x.baris[i]] = [aman_(x.nomor), Utilities.parseDate(x.tanggal, d.tz, 'yyyy-MM-dd'), tulisGd_(x.gd), aman_(b.kode), aman_(b.nama), aman_(b.satuan), b.sis, b.hit, tiga_(b.hit - b.sis), b.nilai || '', aman_(b.ket), aman_(x.petugas), aman_(x.catatan), x.status, aman_(x.akun), aman_(x.oleh), aman_(x.oleh2), r, b.hpp || '', JSON.stringify(b.pic), JSON.stringify(x.tim), aman_(x.nama)]; });
      x.baris.splice(B.length).forEach(function (n) { tulis[n] = null; });
    });
    tulisPeta_(d.sh, tulis, W); catat_('Stock Opname', ringkas); SpreadsheetApp.flush(); return kirimOpname_(l);
  });
}
function muatGudang() { jaga_(); return JSON.stringify({ gudang: daftarGd_() }); }
/** isi: {gudang: {kode: {buat, nama, alamat, pj, aktif, hapus}}} */
function simpanGudang(isi) { jaga_();
  return terkunci_(function () {
    var ubah = JSON.parse(isi).gudang || {}, l = JSON.parse(JSON.stringify(daftarGd_())), ringkas = [], K = null;
    var isiGd = function (k) { if (!K) K = semuaGd_(fileLuar_('Warehouse')); return K; };
    Object.keys(ubah).forEach(function (k) {
      var u = ubah[k], g = l.filter(function (g) { return g.k === k; })[0], n = teks_(u.nama);
      if (!u.buat && !g) throw new Error('Gudang tidak ditemukan. Muat ulang halaman.');
      if (u.hapus) {
        if (k === UTAMA) throw new Error('Gudang utama tidak bisa dihapus.'); var A = isiGd(k), ada = function (x) { return kodeGd_(x.gd) === k; };
        if (A.masuk.some(ada) || A.keluar.l.some(ada) || A.retur.l.some(ada) || A.pindah.some(function (x) { return x.dari === k || x.ke === k; }) || bacaOpname_(fileLuar_('Warehouse')).l.some(function (x) { return x.gd === k; })) throw new Error(g.nama + ' sudah punya transaksi, jadi tidak bisa dihapus. Nonaktifkan saja.');
        l.splice(l.indexOf(g), 1); ringkas.push('Hapus ' + k + ' ' + g.nama); return;
      }
      if (!n || n.length > 60 || n.indexOf('|') >= 0 || teks_(u.alamat).length > 250 || teks_(u.pj).length > 80) throw new Error('Isi nama gudang, paling panjang 60 huruf.');
      if (l.some(function (x) { return x !== g && x.nama.toLowerCase() === n.toLowerCase(); })) throw new Error('Nama gudang ' + n + ' sudah ada.');
      if (u.buat) { if (l.length >= 50) throw new Error('Gudang paling banyak 50.'); var no = 1; l.forEach(function (x) { no = Math.max(no, Number(x.k.slice(2)) || 0); }); g = { k: 'GD' + ('0' + (no + 1)).slice(-2) }; l.push(g); }
      if (!u.buat && g.aktif && !u.aktif) {
        if (k === UTAMA) throw new Error('Gudang utama tidak bisa dinonaktifkan.'); var m = sisaGd_(isiGd(k), k); if (Object.keys(m).some(function (x) { return m[x]; }) || K.pindah.some(function (x) { return x.ke === k && (x.status === 'Dikirim' || x.status === 'Selisih'); })) throw new Error('Masih ada stok atau kiriman di ' + g.nama + '. Pindahkan dulu ke gudang lain.');
      }
      g.nama = n; g.alamat = teks_(u.alamat); g.pj = teks_(u.pj); g.aktif = u.aktif !== false; ringkas.push((u.buat ? 'Tambah ' : 'Ubah ') + g.k + ' ' + n + (g.aktif ? '' : ', nonaktif'));
    });
    GD_ = l; props_().setProperty('GUDANG', JSON.stringify(l));
    if (banyakGd_()) { var ss = fileLuar_('Warehouse'); judulGd_(ss, 'IN', JUDUL_IN); judulGd_(ss, 'OUT', JUDUL_OUT); judulGd_(ss, 'RETUR', JUDUL_RET); }
    catat_('Gudang', ringkas); return JSON.stringify({ gudang: l });
  });
}

// ========== Gudang: Barang Masuk ==========
// File 07. Gudang (Link Data baris "Warehouse"), sheet IN. Satu baris satu barang. Akun debit = akun masuk barang di Database Material dan PPN Masukan, akun kredit = Hutang Dagang.
// Nilai = harga setelah diskon ditambah ongkos kirim, tanpa PPN; nilai dan PPN dibagi menurut qty yang diterima; penerimaan terakhir menghabiskan sisanya. Yang salah dibatalkan, tidak dihapus.
var LEBAR_IN = 23, STATUS_IN = ['Diterima', 'Batal'];
var JUDUL_IN = ['Nomor PO Receipt', 'Tanggal', 'Nomor PO', 'Kode Vendor', 'Nama Vendor', 'Surat Jalan', 'Penerima', 'Kode Material', 'Nama Material', 'Qty', 'Satuan', 'Harga Pokok / Unit', 'Total Nilai', 'PPN', 'Total', 'Jatuh Tempo', 'Catatan', 'Status', 'Akun Debit', 'Akun PPN', 'Akun Kredit', 'Qty Stok', 'Satuan Stok'];
// ak: masuknya tanpa jurnal (nilainya sudah dicatat lewat jurnal lain, misalnya nota vendor), tetapi keluarnya mengurangi akun persediaan yang tertulis di Akun Kredit
function bacaMasuk_(ss) {
  var J = judulGd_(ss, 'IN', JUDUL_IN), sh = sheetBerjudul_(ss, 'IN', J, 'Gudang'), tz = ss.getSpreadsheetTimeZone(), n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1), peta = {}, l = [];
  nilai_(sh, 'IN', n, J.length).forEach(function (r, i) {
    var no = teks_(r[0]); if (!no) return;
    if (!peta[no]) { peta[no] = { nomor: no, tanggal: tanggal_(r[1], tz), po: teks_(r[2]), vk: teks_(r[3]), vendor: teks_(r[4]), sj: teks_(r[5]), penerima: teks_(r[6]), tempo: tanggal_(r[15], tz), catatan: teks_(r[16]), status: teks_(r[17]) === 'Batal' ? 'Batal' : 'Diterima', gd: bacaGd_(r[LEBAR_IN]), barang: [], baris: [] }; l.push(peta[no]); }
    peta[no].barang.push({ kode: teks_(r[7]), nama: teks_(r[8]), qty: Number(r[9]) || 0, satuan: teks_(r[10]), nilai: Number(r[12]) || 0, ppn: Number(r[13]) || 0, akun: teks_(r[18]), qs: Number(r[21]) || Number(r[9]) || 0, us: teks_(r[22]) || teks_(r[10]) }); if (teks_(r[18]) === 'Tanpa jurnal' && /^1\.1-4/.test(teks_(r[20]))) peta[no].barang[peta[no].barang.length - 1].ak = teks_(r[20]); peta[no].baris.push(i + 1);
  });
  return { l: l, sh: sh, akhir: n, tz: tz };
}
function kirimMasuk_(l) { return JSON.stringify({ masuk: l.map(function (x) { return { nomor: x.nomor, tanggal: x.tanggal, po: x.po, vk: x.vk, vendor: x.vendor, sj: x.sj, penerima: x.penerima, tempo: x.tempo, catatan: x.catatan, status: x.status, gd: x.gd, barang: x.barang }; }) }); }
function muatMasuk() { jaga_(); return kirimMasuk_(bacaMasuk_(fileLuar_('Warehouse')).l); }
function tiga_(x) { return Math.round(x * 1000) / 1000; }
function nilaiTerima_(o, q, total, sudah) { return Math.max(0, Math.round(total * Math.min(1, (o.sudah + q) / o.qty)) - sudah); } // sama dengan nilaiTerima di web (src/js/gudang.js)
function sisaPo_(po, l, retur) { // barang di satu PO digabung per kode, dengan jumlah dan nilai yang sudah diterima dikurangi retur ke vendor
  var g = {}, h = hitungPo_(po);
  po.barang.forEach(function (b, i) { var o = g[b.kode] || (g[b.kode] = { nama: b.nama, satuan: b.satuan, qty: 0, total: 0, tppn: 0, sudah: 0, nilai: 0, ppn: 0 }); o.qty = tiga_(o.qty + b.qty); o.total += h.br[i].total - h.br[i].ppn; o.tppn += h.br[i].ppn; });
  l.forEach(function (x) { if (x.po === po.nomor && x.status === 'Diterima') x.barang.forEach(function (b) { var o = g[b.kode]; if (o) { o.sudah = tiga_(o.sudah + b.qty); o.nilai += b.nilai; o.ppn += b.ppn; } }); });
  retur.forEach(function (x) {
    if (x.jenis === 'Barang Masuk' && x.status === 'Selesai') x.barang.forEach(function (b) {
      var m = l.filter(function (y) { return y.nomor === b.por; })[0], y = m && m.po === po.nomor && m.barang.filter(function (y) { return y.kode === b.kode; })[0], o = g[b.kode];
      if (y && o) { o.sudah = tiga_(o.sudah - tiga_(b.qty * y.qty / y.qs)); o.nilai -= b.nilai; o.ppn -= b.ppn; }
    });
  });
  return g;
}
function simpanMasuk(isi) { jaga_();
  return terkunci_(function () {
    var ubah = JSON.parse(isi).masuk || {}, ss = fileLuar_('Warehouse'), d = bacaMasuk_(ss), l = d.l, ringkas = [], tulis = {}, lpo = null, mat = null, retur = null, hari = function (t) { return Utilities.parseDate(t, d.tz, 'yyyy-MM-dd'); };
    var cari = function (n) { return l.filter(function (x) { return x.nomor === n; })[0]; };
    var isiPo = function (n) { if (!lpo) lpo = bacaPo_(fileLuar_('Purchase Order')).l; var p = lpo.filter(function (p) { return p.nomor === n; })[0]; if (!p || p.status !== 'Disetujui') throw new Error('PO ' + n + ' tidak ada atau belum disetujui. Muat ulang halaman.'); return p; };
    var material = function (b) { if (!mat) mat = petaMaterial_(); var m = mat[b.kode]; if (!m || !m.am) throw new Error('Akun masuk ' + b.nama + ' belum dipilih. Isi dulu di Database Produk atau Database Material.'); return m; };
    var keStok = function (b, m) { // satuan pembelian menjadi satuan terkecil
      var k = rapat_(b.satuan) === rapat_(m.satuan) ? { uk: m.uk || konv_(m.satuan).uk, kv: m.kv || konv_(m.satuan).kv } : konv_(b.satuan);
      if (rapat_(k.uk) !== rapat_(m.uk || konv_(m.satuan).uk)) throw new Error('Satuan PO ' + b.nama + ', ' + b.satuan + ', tidak cocok dengan UM Conversion di Database Material.');
      b.qs = tiga_(b.qty * k.kv); b.us = k.uk;
    };
    // kiriman dari produksi (nomor FG): nilainya bahan yang diambil ditambah upah, lawannya WIP. Tidak ada vendor, PPN, dan jatuh tempo
    var lfg = null, produksi = function (x) { if (!lfg) lfg = bacaKirim_(ss).l; var p = lfg.filter(function (p) { return p.nomor === x.po; })[0]; if (!p || p.status === 'Batal') throw new Error('Kiriman ' + x.po + ' tidak ada atau sudah dibatalkan. Muat ulang halaman.');
      var B = biayaProduksi_(ss, p.order, l, lfg);
      x.barang.forEach(function (b) { var o = p.barang.filter(function (y) { return y.kode === b.kode; })[0], sudah = 0; if (!o) throw new Error(b.kode + ' tidak ada di ' + x.po + '.'); l.forEach(function (y) { if (y.po === x.po && y.status === 'Diterima' && y !== x) y.barang.forEach(function (z) { if (z.kode === b.kode) sudah = tiga_(sudah + z.qty); }); });
        if (tiga_(sudah + b.qty) > o.qty) throw new Error(o.nama + ' melebihi yang dikirim, sisa ' + tiga_(o.qty - sudah) + ' ' + o.satuan + '. Muat ulang halaman.'); b.nama = o.nama; b.satuan = o.satuan; b.nilai = B(b.kode, b.qty); b.ppn = 0; var m = material(b); b.akun = akun_(m.am, b.nama + ': '); b.qs = b.qty; b.us = o.satuan; });
      x.vk = ''; x.vendor = PRODUKSI_; x.tempo = ''; };
    var terima = function (x) { if (dariProduksi_(x)) return produksi(x); if (!retur) retur = bacaRetur_(ss).l; var p = isiPo(x.po), g = sisaPo_(p, l, retur);
      x.barang.forEach(function (b) { var o = g[b.kode]; if (!o) throw new Error(b.kode + ' tidak ada di ' + x.po + '.'); if (tiga_(o.sudah + b.qty) > o.qty) throw new Error(o.nama + ' melebihi sisa PO, ' + tiga_(o.qty - o.sudah) + ' ' + o.satuan + '. Muat ulang halaman.'); b.nama = o.nama; b.satuan = o.satuan; b.nilai = nilaiTerima_(o, b.qty, o.total, o.nilai); b.ppn = nilaiTerima_(o, b.qty, o.tppn, o.ppn); if (!persenPpn_()) { b.nilai = nilaiTerima_(o, b.qty, o.total + o.tppn, o.nilai + o.ppn); b.ppn = 0; } var m = material(b); b.akun = akun_(m.am, b.nama + ': '); keStok(b, m); });
      x.vk = p.vk; x.vendor = p.vendor; x.tempo = p.hari === null ? '' : Utilities.formatDate(new Date(hari(x.tanggal).getTime() + p.hari * 864e5), d.tz, 'yyyy-MM-dd'); }; // jatuh tempo dihitung sejak barang diterima
    Object.keys(ubah).forEach(function (k) {
      var u = ubah[k], x = cari(teks_(u.nomor));
      if (!u.buat) {
        if (!x) throw new Error(u.nomor + ' tidak ditemukan. Muat ulang halaman.');
        if (STATUS_IN.indexOf(u.status) < 0) throw new Error('Status belum benar.'); izinGd_(x.gd); if (u.status !== x.status) kunciP_(x.tanggal, x.nomor);
        if (u.cek && x.status !== u.cek) throw new Error('Status ' + u.nomor + ' baru saja diubah orang lain menjadi ' + x.status + '. Muat ulang halaman.');
        if (u.status === 'Batal' && x.status === 'Diterima') { var pk = pemakai_(ss, x.nomor); if (pk) throw new Error('Barang dari ' + x.nomor + ' sudah dipakai di ' + pk + '. Batalkan ' + pk + ' dulu.'); }
        if (u.status === 'Diterima' && x.status !== 'Diterima') terima(x);
        x.status = u.status; ringkas.push(x.nomor + ' menjadi ' + u.status);
      } else {
        var c = { nomor: teks_(u.nomor), tanggal: teks_(u.tanggal), po: teks_(u.po), sj: teks_(u.sj), penerima: teks_(u.penerima), catatan: teks_(u.catatan), status: 'Diterima', gd: pakaiGd_(u.gd), baris: [], barang: (u.barang || []).map(function (b) { return { kode: teks_(b.kode), qty: b.qty }; }) }, ada = {};
        if (!/^\d{4}-\d{2}-\d{2}$/.test(c.tanggal)) throw new Error('Tanggal diterima belum benar.'); cekHari_(c.tanggal, d.tz, 'diterima');
        if (!c.sj) throw new Error('Nomor surat jalan harus diisi.');
        if (!c.penerima || c.penerima.length > 80 || c.sj.length > 80 || c.catatan.length > 500) throw new Error('Nama penerima kosong atau isian terlalu panjang.');
        if (!c.barang.length || c.barang.length > 300) throw new Error('Isi jumlah barang yang diterima.');
        c.barang.forEach(function (b) { if (typeof b.qty !== 'number' || !isFinite(b.qty) || b.qty <= 0 || ada[b.kode]) throw new Error('Jumlah ' + b.kode + ' belum benar.'); ada[b.kode] = 1; b.qty = tiga_(b.qty); });
        terima(c);
        var awalan = 'POR' + c.tanggal.replace(/-/g, '');
        if (!/^POR\d{16}$/.test(c.nomor) || c.nomor.indexOf(awalan) !== 0 || x) { var akhir = 0; l.forEach(function (y) { if (y.nomor.indexOf(awalan) === 0) akhir = Math.max(akhir, Number(y.nomor.slice(11)) || 0); }); c.nomor = awalan + ('0000000' + (akhir + 1)).slice(-8); }
        while (c.baris.length < c.barang.length) c.baris.push(++d.akhir);
        l.push(c); x = c; ringkas.push('Tambah ' + c.nomor + ' (' + c.po + ', ' + c.vendor + ', ' + c.barang.length + ' barang)');
      }
      var jalan = x.status === 'Diterima';
      x.barang.forEach(function (b, i) { tulis[x.baris[i]] = barisGd_([aman_(x.nomor), hari(x.tanggal), aman_(x.po), aman_(x.vk), aman_(x.vendor), aman_(x.sj), aman_(x.penerima), aman_(b.kode), aman_(b.nama), b.qty, aman_(b.satuan), Math.round(b.nilai / b.qty * 100) / 100, b.nilai, b.ppn || '', b.nilai + b.ppn, x.tempo ? hari(x.tempo) : '', aman_(x.catatan), x.status, jalan ? aman_(b.akun) : '', jalan && b.ppn ? aman_(akunPt_('ppnm')) : '', jalan ? aman_(b.ak || akunPt_(dariProduksi_(x) ? 'wip' : 'hutang')) : '', b.qs, aman_(b.us)], x); if (!jalan) b.akun = ''; });
    });
    tulisPeta_(d.sh, tulis, LEBAR_IN + (banyakGd_() ? 1 : 0));
    catat_('Barang Masuk', ringkas);
    SpreadsheetApp.flush();
    return kirimMasuk_(l);
  });
}

// ========== Gudang: Barang Keluar dan Retur ==========
// File 07. Gudang, sheet OUT dan RETUR. Satu baris = satu barang dari satu kode barang masuk (lot), supaya harga perolehannya jelas. Qty dalam satuan terkecil.
// Keluar terjual: debit Akun Keluar Terjual. Keluar produksi: debit Akun Keluar Produksi. Kreditnya akun persediaan lot itu. Retur membalik jurnal asalnya.
var JUDUL_OUT = ['Nomor Keluar', 'Tanggal', 'Jenis', 'Kode Order', 'Customer / Proses', 'Kode Material', 'Nama Material', 'Nomor PO Receipt', 'Qty', 'Satuan', 'Harga Pokok / Unit', 'Total Nilai', 'Catatan', 'Status', 'Akun Debit', 'Akun Kredit', 'Penjualan Bruto', 'Diskon Penjualan', 'PPN Keluaran', 'Piutang', 'Akun Piutang', 'Akun Penjualan', 'Akun Diskon', 'Akun PPN Keluaran'];
/** Akun yang dipakai jurnal otomatis. PT yang COA-nya berbeda menuliskan akunnya di pt.json (AKUN_BEDA di Mode.gs). Daftarnya sama dengan AKUN di src/js/inti.js. */
var AKUN_PT = { piutang: '1.1-3-1 | Piutang Dagang', jual: '4.1-1-7 | Penjualan barang dagang', diskon: '4.1-2-2 | diskon penjualan', retur: '4.1-2-1 | retur penjualan', ppnk: '2.1-1-11 | PPN Keluaran', ppnm: '1.1-6-7 | PPN Masukan', hutang: '2.1-1-1 | Hutang Dagang', wip: '1.1-4-12 | Work in Proccess (WIP)', umj: '2.1-1-6 | Pendapatan Diterima Dimuka', umb: '1.1-6-5 | Pembayaran Uang Muka', selisih: '5.5-1-7 | Kerugian/Keuntungan Persediaan' };
function akunPt_(k, tujuan) { var c = AKUN_BEDA[k + 'Ch']; return c && c[tujuan] || AKUN_BEDA[k] || AKUN_PT[k]; }
var PASAR = 'Marketplace '; // barang keluar marketplace: satu nomor untuk banyak pesanan, kode ordernya "Marketplace Shopee"
var JUDUL_RET = ['Nomor Retur', 'Tanggal', 'Jenis Retur', 'Nomor Asal', 'Kode Order', 'Vendor / Tujuan', 'Kode Material', 'Nama Material', 'Nomor PO Receipt', 'Qty', 'Satuan', 'Harga Pokok / Unit', 'Total Nilai', 'PPN', 'Total', 'Alasan', 'Status', 'Akun Debit', 'Akun Kredit', 'Akun PPN', 'Retur Penjualan', 'PPN Keluaran', 'Piutang', 'Akun Retur Penjualan', 'Akun PPN Keluaran', 'Akun Piutang'];
function petaMaterial_() { var p = {}; bacaMaterial_(sheetMaterial_()).forEach(function (m) { if (m.nama && m.kode) p[m.kode] = m; });
  if (besar_(sheetProduk_())) semuaProduk_().produk.forEach(function (x) { if (!p[x.kode]) p[x.kode] = { nama: x.nama, warna: '', merk: '', satuan: 'Pcs', kategori: BARANG, kode: x.kode, am: x.am, ak: x.ak, akp: akunPt_('wip'), uk: 'Pcs', kv: 1, jenis: '' }; });
  return p; }
function bacaBaris_(ss, nama, judul, jadi, file) { // baris bernomor sama digabung menjadi satu transaksi
  var sh = sheetBerjudul_(ss, nama, judul, file || 'Gudang'), tz = ss.getSpreadsheetTimeZone(), n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1), peta = {}, l = [];
  nilai_(sh, nama, n, judul.length).forEach(function (r, i) {
    var no = teks_(r[0]); if (!no) return; var h = jadi(r, tz);
    if (!peta[no]) { peta[no] = h.x; h.x.nomor = no; h.x.barang = []; h.x.baris = []; l.push(h.x); }
    peta[no].barang.push(h.b); peta[no].baris.push(i + 1);
  });
  return { l: l, sh: sh, akhir: n, tz: tz };
}
function bacaKeluar_(ss) {
  return bacaBaris_(ss, 'OUT', judulGd_(ss, 'OUT', JUDUL_OUT), function (r, tz) { return {
    x: { tanggal: tanggal_(r[1], tz), jenis: teks_(r[2]) === 'Produksi' ? 'Produksi' : 'Terjual', order: teks_(r[3]), tujuan: teks_(r[4]), catatan: teks_(r[12]), status: teks_(r[13]) === 'Batal' ? 'Batal' : 'Keluar', gd: bacaGd_(r[JUDUL_OUT.length]) },
    b: { kode: teks_(r[5]), nama: teks_(r[6]), por: teks_(r[7]), qty: Number(r[8]) || 0, satuan: teks_(r[9]), nilai: Number(r[11]) || 0, debit: teks_(r[14]), kredit: teks_(r[15]), jb: Number(r[16]) || 0, jd: Number(r[17]) || 0, jp: Number(r[18]) || 0 } }; });
}
// Retur pesanan marketplace yang batal: penjualannya dikoreksi sejak tanggal batalnya, barangnya menyusul. Statusnya Belum Kembali (sudah dijurnal, stok belum bertambah),
// Selesai (barangnya sudah masuk gudang, tanggalnya di akhir Alasan: "kembali dd/mm/yyyy"), atau Hilang (penjualan tetap dikoreksi, harga pokoknya tetap menjadi biaya).
var STATUS_RET = ['Batal', 'Belum Kembali', 'Hilang'], KEMBALI = /, kembali (\d{2})\/(\d{2})\/(\d{4})/;
function bacaRetur_(ss) {
  return bacaBaris_(ss, 'RETUR', judulGd_(ss, 'RETUR', JUDUL_RET), function (r, tz) { return {
    x: { tanggal: tanggal_(r[1], tz), jenis: teks_(r[2]), asal: teks_(r[3]), order: teks_(r[4]), pihak: teks_(r[5]), alasan: teks_(r[15]), status: STATUS_RET.indexOf(teks_(r[16])) < 0 ? 'Selesai' : teks_(r[16]), tk: tglKembali_(teks_(r[15])), gd: bacaGd_(r[JUDUL_RET.length]) },
    b: { kode: teks_(r[6]), nama: teks_(r[7]), por: teks_(r[8]), qty: Number(r[9]) || 0, satuan: teks_(r[10]), nilai: Number(r[12]) || 0, ppn: Number(r[13]) || 0, debit: teks_(r[17]), kredit: teks_(r[18]), rj: Number(r[20]) || 0, rp: Number(r[21]) || 0 } }; });
}
function polos_(l, kolom) { return l.map(function (x) { var o = {}; kolom.forEach(function (k) { o[k] = x[k]; }); return o; }); }
function kirimKeluar_(l) { return JSON.stringify({ keluar: polos_(l, ['nomor', 'tanggal', 'jenis', 'order', 'tujuan', 'catatan', 'status', 'gd', 'barang']) }); }
function tglKembali_(alasan) { var m = KEMBALI.exec(alasan); return m ? m[3] + '-' + m[2] + '-' + m[1] : undefined; }
function kirimRetur_(l) { return JSON.stringify({ retur: polos_(l, ['nomor', 'tanggal', 'jenis', 'asal', 'order', 'pihak', 'alasan', 'status', 'tk', 'gd', 'barang']) }); }
function muatKeluar() { jaga_(); return kirimKeluar_(bacaKeluar_(fileLuar_('Warehouse')).l); }
function muatRetur() { jaga_(); return kirimRetur_(bacaRetur_(fileLuar_('Warehouse')).l); }
function pemakai_(ss, por) { // nomor transaksi aktif yang memakai barang dari satu penerimaan
  var ada = function (aktif) { return function (x) { return x.status === aktif && x.barang.some(function (b) { return b.por === por; }); }; };
  var x = bacaKeluar_(ss).l.filter(ada('Keluar'))[0] || bacaRetur_(ss).l.filter(ada('Selesai'))[0] || bacaPindah_(ss).l.filter(function (x) { return x.status !== 'Batal' && x.barang.some(function (b) { return b.por === por; }); })[0] || gerakOp_().filter(function (o) { return o.por === por && o.nomor !== por; })[0]; return x ? x.nomor : '';
}
/** Sisa dan nilai setiap lot. Sama dengan lot di web (src/js/gudang.js). */
function lot_(masuk, keluar, retur) {
  var m = {};
  masuk.forEach(function (x) { if (x.status === 'Diterima') x.barang.forEach(function (b) { m[x.nomor + '|' + b.kode] = { por: x.nomor, kode: b.kode, tanggal: x.tanggal, nama: b.nama, satuan: b.us, akun: b.ak || b.akun, qty: b.qs, ppn: b.ppn, sisa: b.qs, nilai: b.nilai, harga: b.qs ? b.nilai / b.qs : 0, rq: 0, rppn: 0 }; }); });
  gerakOp_().forEach(function (o) { if (o.por === o.nomor) m[o.por + '|' + o.kode] = { por: o.por, kode: o.kode, tanggal: o.tanggal, nama: o.nama, satuan: o.satuan, akun: o.akun, qty: o.q, ppn: 0, sisa: o.q, nilai: o.n, harga: o.n / o.q, rq: 0, rppn: 0 }; else { var y = m[o.por + '|' + o.kode]; if (y) { y.sisa = tiga_(y.sisa + o.q); y.nilai += o.n; } } });
  keluar.forEach(function (x) { if (x.status === 'Keluar') x.barang.forEach(function (b) { var o = m[b.por + '|' + b.kode]; if (o) { o.sisa = tiga_(o.sisa - b.qty); o.nilai -= b.nilai; } }); });
  retur.forEach(function (x) { if (x.status === 'Selesai') x.barang.forEach(function (b) { var o = m[b.por + '|' + b.kode], s = x.jenis === 'Barang Masuk' ? -1 : 1; if (o) { o.sisa = tiga_(o.sisa + s * b.qty); o.nilai += s * b.nilai; if (s < 0) { o.rq = tiga_(o.rq + b.qty); o.rppn += b.ppn; } } }); });
  return m;
}
function ambilNilai_(nilai, sisa, q) { return q >= sisa ? nilai : Math.round(nilai * q / sisa); }
function nomorUrut_(awal, tanggal, nomor, l) {
  var p = awal + tanggal.replace(/-/g, ''), ada = l.some(function (y) { return y.nomor === nomor; });
  if (nomor.indexOf(p) === 0 && /^\d{8}$/.test(nomor.slice(p.length)) && !ada) return nomor;
  var akhir = 0; l.forEach(function (y) { if (y.nomor.indexOf(p) === 0) akhir = Math.max(akhir, Number(y.nomor.slice(p.length)) || 0); }); return p + ('0000000' + (akhir + 1)).slice(-8);
}
function barangLot_(l) { // periksa jumlah dan pastikan satu lot hanya disebut sekali
  var ada = {}; if (!l || !l.length || l.length > 2000) throw new Error('Isi jumlah barangnya.');
  return l.map(function (b) { var o = { kode: teks_(b.kode), por: teks_(b.por), qty: b.qty }, k = o.por + '|' + o.kode; if (typeof o.qty !== 'number' || !isFinite(o.qty) || o.qty <= 0 || ada[k]) throw new Error('Jumlah ' + o.kode + ' belum benar.'); ada[k] = 1; o.qty = tiga_(o.qty); return o; });
}
/** Kerangka simpan untuk OUT dan RETUR. A: {grup, menu, awal, aktif, judul, baca, kirim, baru(u), terap(x), batal(x), baris(x, b, hari)} */
function simpanGudang_(isi, A) { jaga_();
  return terkunci_(function () {
    var ubah = JSON.parse(isi)[A.grup] || {}, ss = fileLuar_('Warehouse'), K = { masuk: bacaMasuk_(ss).l, keluar: bacaKeluar_(ss), retur: bacaRetur_(ss), pindah: banyakGd_() ? bacaPindah_(ss).l : [] }, d = K[A.grup], l = d.l, ringkas = [], tulis = {}, hari = function (t) { return Utilities.parseDate(t, d.tz, 'yyyy-MM-dd'); };
    K.lot = function (gd) { return lotGd_(K, gd); };
    var simpanDus = function (x) { while (x.baris.length < x.barang.length) x.baris.push(++d.akhir); x.barang.forEach(function (b, i) { tulis[x.baris[i]] = barisGd_(A.baris(x, b, hari), x); }); ringkas.push((x.status === 'Batal' ? 'Batal ' : 'Dus ') + x.nomor + ' (' + x.alasan + ')'); };
    Object.keys(ubah).forEach(function (k) {
      var u = ubah[k], x = l.filter(function (y) { return y.nomor === teks_(u.nomor); })[0];
      if (!u.buat) {
        if (!x) throw new Error(u.nomor + ' tidak ditemukan. Muat ulang halaman.');
        if (u.status !== A.aktif && u.status !== 'Batal') throw new Error('Status belum benar.'); izinGd_(x.gd);
        if (u.cek && x.status !== u.cek) throw new Error('Status ' + u.nomor + ' baru saja diubah orang lain menjadi ' + x.status + '. Muat ulang halaman.');
        if (u.status !== x.status) kunciP_(x.tanggal, x.nomor); if (A.dus && u.status !== x.status) A.dus(x, u, K, simpanDus, ss);
        if (u.status === 'Batal' && x.status !== 'Batal') A.batal(x, K); else if (u.status === A.aktif && x.status !== A.aktif) A.terap(x, K);
        x.status = u.status; ringkas.push(x.nomor + ' menjadi ' + u.status);
      } else {
        u.gd = pakaiGd_(u.gd); var c = A.baru(u, K); c.gd = u.gd; c.tanggal = teks_(u.tanggal); c.status = A.aktif; c.baris = []; c.barang = barangLot_(c.barang || u.barang);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(c.tanggal)) throw new Error('Tanggal belum benar.'); cekHari_(c.tanggal, d.tz, A.grup);
        A.terap(c, K); c.nomor = nomorUrut_(A.awal, c.tanggal, teks_(u.nomor), l);
        while (c.baris.length < c.barang.length) c.baris.push(++d.akhir);
        BARU_[A.grup] = c.nomor; l.push(c); x = c; if (A.dus && u.dus) A.dus(x, u, K, simpanDus, ss); ringkas.push('Tambah ' + c.nomor + ' (' + A.sebut(c) + ', ' + c.barang.length + ' baris)');
      }
      if (A.grup === 'keluar') izinKeluar_(x);
      if (x.status === 'Batal') x.barang.forEach(function (b) { b.debit = b.kredit = ''; });
      x.barang.forEach(function (b, i) { tulis[x.baris[i]] = barisGd_(A.baris(x, b, hari), x); });
    });
    if (A.grup === 'keluar') samakanKemas_(K, tulis, hari, ringkas);
    tulisPeta_(d.sh, tulis, A.judul.length + (banyakGd_() ? 1 : 0));
    if (A.selesai) A.selesai();
    catat_(A.menu, ringkas);
    SpreadsheetApp.flush();
    return A.kirim(l);
  });
}
function unit_(b) { return Math.round(b.nilai / b.qty * 10000) / 10000; }
/** Isi satu pesanan per barang dalam satuan terkecil, dengan yang sudah keluar. Sama dengan isi di web (src/js/so.js). */
function isiSo_(so, keluar, mat) {
  var g = {}; if (so.sumber === 'Produksi Stok') throw new Error(so.nomor + ' dibuat untuk stok, jadi tidak bisa dijual atas nomor itu. Pakai nomor pesanan customernya.');
  so.barang.forEach(function (b) {
    var m = mat[b.kode], h = hitungSo_(b), k; if (!m) throw new Error(b.nama + ' tidak ada di Database Produk atau Database Material.');
    k = rapat_(b.satuan) === rapat_(m.satuan) ? { uk: m.uk || konv_(m.satuan).uk, kv: m.kv || konv_(m.satuan).kv } : konv_(b.satuan);
    var o = g[b.kode] = g[b.kode] || { nama: b.nama, us: k.uk, qs: 0, jb: 0, jd: 0, jp: 0, sudah: 0, sb: 0, sd: 0, sp: 0 };
    o.qs = tiga_(o.qs + b.qty * k.kv); o.jb += h.bruto; o.jd += h.diskon; o.jp += h.ppn;
  });
  keluar.forEach(function (x) { if (x.status === 'Keluar' && x.jenis === 'Terjual' && x.order === so.nomor) x.barang.forEach(function (b) { var o = g[b.kode]; if (o) { o.sudah = tiga_(o.sudah + b.qty); o.sb += b.jb; o.sd += b.jd; o.sp += b.jp; } }); });
  return g;
}
function bagiJual_(o, b) { // bagian penjualan untuk jumlah yang keluar sekarang; o maju supaya baris berikutnya melanjutkan
  var f = Math.min(1, (o.sudah + b.qty) / o.qs), p = function (t, s) { return Math.max(0, Math.round(t * f) - s); };
  b.jb = p(o.jb, o.sb); b.jd = p(o.jd, o.sd); b.jp = p(o.jp, o.sp); o.sudah = tiga_(o.sudah + b.qty); o.sb += b.jb; o.sd += b.jd; o.sp += b.jp;
}
/** Pesanan marketplace yang dicatat keluar bersama: digabung per barang. Harganya sudah termasuk PPN, jadi PPN dikeluarkan dari netto, kecuali perusahaan belum PKP. */
function ambilPasar_(channel, daftar, mat, sebagian, scan, ingat) { // sebagian: satu pesanan dari form Barang Keluar, boleh keluar bertahap dan boleh yang masih Perlu Dikirim
  var sh = sheetMp_(fileLuar_('Sales Order')), n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1), mau = {}, a = 0, g = {}, no = [];
  if (!daftar.length || daftar.length > 20000) throw new Error('Tidak ada pesanan yang dipilih.');
  daftar.forEach(function (x) { mau[teks_(x)] = 1; }); if (scan || sebagian) cekAlur_(fileLuar_('Sales Order'), daftar);
  var baca = function () { var A = 0, Z = 0; (n ? sh.getRange(AWAL, 1, n, 1).getValues() : []).forEach(function (r, i) { if (ingat ? ingat.mau[teks_(r[0])] : mau[teks_(r[0])]) { A = A || i + 1; Z = i + 1; } }); return { a: A, v: A ? sh.getRange(AWAL + A - 1, 1, Z - A + 1, JUDUL_MP.length).getValues() : [] }; };
  var B = ingat ? ingat.isi = ingat.isi || baca() : baca(); a = B.a; // ingat: beberapa nomor keluar disimpan sekaligus
  B.v.forEach(function (r, i) {
    var k = teks_(r[0]), kode = teks_(r[7]), m = mat[kode]; if (!mau[k]) return; mau[k] = 2;
    if (teks_(r[20]) && !(sebagian && sebagian(k))) throw new Error('Pesanan ' + k + ' sudah dicatat di ' + teks_(r[20]) + '. Muat ulang halaman.');
    if (teks_(r[2]) !== channel || (sebagian || scan ? TUNGGU_MP : KIRIM_MP).indexOf(teks_(r[3])) < 0) throw new Error('Status pesanan ' + k + ' sudah berubah. Muat ulang halaman.');
    if (!m) throw new Error('SKU di pesanan ' + k + ' belum cocok dengan Database Produk.');
    var o = g[kode] = g[kode] || { nama: m.nama, qs: 0, t: 0, d: 0, sudah: 0, sb: 0, sd: 0, sp: 0 };
    o.qs = tiga_(o.qs + (Number(r[9]) || 0) * (m.kv || 1)); o.t += (Number(r[12]) || 0) - (Number(r[13]) || 0); o.d += Number(r[13]) || 0; no.push(a + i);
  });
  Object.keys(mau).forEach(function (k) { if (mau[k] !== 2) throw new Error('Pesanan ' + k + ' tidak ditemukan. Muat ulang halaman.'); });
  Object.keys(g).forEach(function (k) { var o = g[k]; var R = 100 + persenPpn_(); o.jp = o.t - Math.round(o.t * 100 / R); o.jd = Math.round(o.d * 100 / R); o.jb = o.t - o.jp + o.jd; });
  return { g: g, sh: sh, no: no, daftar: daftar };
}
function tandaiPasar_(sh, ubah) { // ubah(nilai lama, nomor baris) untuk kolom Nomor Keluar, ditulis satu blok
  var K = JUDUL_MP.length, n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1); if (!n) return; var r = sh.getRange(AWAL, K, n, 1);
  r.setValues(r.getValues().map(function (x, i) { return [aman_(ubah(teks_(x[0]), i + 1))]; })); versiMp_(1);
}
// Kemasan pesanan online (KEMASAN di Mode.gs): satu catatan per hari, jumlahnya selalu sama dengan pcs barang keluar marketplace hari itu. Yang stoknya belum cukup diambil di hari berikutnya yang stoknya ada.
var KEMAS = 'Kemasan pesanan online';
function kemasHari_(x) { return x.jenis === 'Produksi' && x.order === KEMAS && x.status === 'Keluar'; }
function samakanKemas_(K, tulis, hari, ringkas) {
  if (!KEMASAN) return; var butuh = {}, ada = {}, R = {}, mat = petaMaterial_(), d = K.keluar, L = K.lot(), kurang = {};
  d.l.forEach(function (x) { if (x.tanggal < KEMASAN.mulai || x.status !== 'Keluar') return; if (kemasHari_(x)) ada[x.tanggal] = ada[x.tanggal] || x; else if (onlineKemas_(x)) x.barang.forEach(function (b) { butuh[x.tanggal] = tiga_((butuh[x.tanggal] || 0) + b.qty); }); });
  K.retur.l.forEach(function (r) { if (r.status !== 'Batal' && r.order === KEMAS) r.barang.forEach(function (b) { var k = r.asal + '|' + b.por + '|' + b.kode; R[k] = tiga_((R[k] || 0) + b.qty); }); });
  var semua = Object.keys(L).map(function (k) { return L[k]; }).sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : a.por < b.por ? -1 : 1; }), T = {}; Object.keys(butuh).concat(Object.keys(ada)).forEach(function (t) { T[t] = 1; });
  Object.keys(T).sort().forEach(function (t) { if (terkunciP_(t)) return;
    var x = ada[t], baru = !x, ubah = false, ket = '', lama; if (!x) x = { tanggal: t, jenis: 'Produksi', order: KEMAS, tujuan: 'Packing', catatan: '', status: 'Keluar', gd: undefined, barang: [], baris: [] }; lama = JSON.parse(JSON.stringify(x.barang));
    KEMASAN.kode.forEach(function (k) {
      var mau = tiga_((butuh[t] || 0) + (kurang[k] || 0)), punya = x.barang.reduce(function (a, b) { return b.kode === k ? tiga_(a + b.qty) : a; }, 0), s = tiga_(mau - punya), m = mat[k];
      if (s > 0) semua.forEach(function (o) {
        if (!(s > 0) || o.kode !== k || o.tanggal > t || !(Math.min(o.sg, o.sisa) > 0)) return; var q = Math.min(s, o.sg, o.sisa), n = ambilNilai_(o.nilai, o.sisa, q), b = x.barang.filter(function (b) { return b.kode === k && b.por === o.por; })[0];
        if (!b) x.barang.push(b = { kode: k, nama: o.nama, por: o.por, qty: 0, satuan: o.satuan, nilai: 0, debit: akun_(m && m.ak || '', o.nama + ': '), kredit: o.akun, jb: 0, jd: 0, jp: 0 });
        b.qty = tiga_(b.qty + q); b.nilai += n; o.sisa = tiga_(o.sisa - q); o.sg = tiga_(o.sg - q); o.nilai -= n; s = tiga_(s - q); ubah = true;
      });
      for (var i = x.barang.length - 1; s < 0 && i >= 0; i--) { // barang keluarnya dibatalkan: kembalikan dari yang terakhir diambil, kecuali yang sudah diretur
        var b = x.barang[i]; if (b.kode !== k) continue; var q = Math.min(-s, tiga_(b.qty - (R[x.nomor + '|' + b.por + '|' + k] || 0))); if (!(q > 0)) continue; var n = ambilNilai_(b.nilai, b.qty, q), o = L[b.por + '|' + k];
        b.qty = tiga_(b.qty - q); b.nilai -= n; if (o) { o.sisa = tiga_(o.sisa + q); o.sg = tiga_(o.sg + q); o.nilai += n; } s = tiga_(s + q); ubah = true; if (!b.qty) x.barang.splice(i, 1);
      }
      kurang[k] = Math.max(0, s); if (s > 0) ket += '. Stok ' + (m ? m.nama : k) + ' kurang ' + s;
    });
    ket = 'Dus untuk ' + (butuh[t] || 0) + ' pcs barang keluar pesanan online' + ket; if (!ubah && (baru || x.catatan === ket)) return; x.catatan = ket;
    if (baru) { if (!x.barang.length) return; x.nomor = nomorUrut_('SP', t, '', d.l); d.l.push(x); }
    if (!x.barang.length) { x.status = 'Batal'; x.barang = lama; lama.forEach(function (b) { b.debit = b.kredit = ''; }); }
    while (x.baris.length < x.barang.length) x.baris.push(++d.akhir);
    while (x.baris.length > x.barang.length) tulis[x.baris.pop()] = null;
    x.barang.forEach(function (b, i) { tulis[x.baris[i]] = barisGd_(barisOut_(x, b, hari), x); }); if (ubah) ringkas.push((baru ? 'Tambah ' : 'Ubah ') + x.nomor + ' (' + KEMAS + ', ' + (butuh[t] || 0) + ' pcs)');
  });
}
function simpanKeluar(isi) { jaga_();
  var mat = null, so = null, tanda = [], alurSo = [], semuaP = JSON.parse(isi).keluar || {}, ingat = { mau: {} }, banyak = Object.keys(semuaP).filter(function (k) { return semuaP[k].pasar; }); if (banyak.length > 1) banyak.forEach(function (k) { semuaP[k].pasar.forEach(function (n) { ingat.mau[teks_(n)] = 1; }); }); else ingat = null;
  return simpanGudang_(isi, { grup: 'keluar', menu: 'Barang Keluar', awal: 'SP', aktif: 'Keluar', judul: JUDUL_OUT, kirim: kirimKeluar_,
    sebut: function (c) { return c.jenis + ', order ' + c.order; },
    baru: function (u, K) {
      var c = { jenis: teks_(u.jenis), order: teks_(u.order), tujuan: teks_(u.tujuan), catatan: teks_(u.catatan) };
      if (c.jenis !== 'Terjual' && c.jenis !== 'Produksi') throw new Error('Jenis barang keluar belum benar.');
      if (!c.order || c.order.length > 80 || c.tujuan.length > 150 || c.catatan.length > 500) throw new Error('Kode order kosong atau isian terlalu panjang.');
      if (u.satu || u.pasar) cekRekap_(c.tujuan, teks_(u.tanggal));
      if (u.satu) { // satu pesanan marketplace, barang dan kode barang masuknya dipilih di form
        if (c.jenis !== 'Terjual' || !pasar_(c.order) || c.order.indexOf(PASAR) === 0) throw new Error('Kode order belum benar.');
        if (!mat) mat = petaMaterial_(); var L1 = K.keluar.l.filter(function (y) { return y.status === 'Keluar' && y.jenis === 'Terjual' && y.order === c.order; });
        c.pasar = ambilPasar_(c.tujuan, [c.order], mat, function () { return L1.length; });
        L1.forEach(function (y) { y.barang.forEach(function (b) { var o = c.pasar.g[b.kode]; if (o) { o.sudah = tiga_(o.sudah + b.qty); o.sb += b.jb; o.sd += b.jd; o.sp += b.jp; } }); });
      } else if (u.pasar) { // barangnya diambil dari pesanan, dari kode barang masuk yang terlama
        if (!mat) mat = petaMaterial_(); c.pasar = ambilPasar_(c.tujuan, u.pasar, mat, null, u.scan, ingat); if (c.order !== PASAR + c.tujuan) throw new Error('Channel belum benar.'); c.barang = [];
        var L = K.lot(u.gd), semua = Object.keys(L).map(function (k) { return L[k]; }).filter(function (o) { return o.sg > 0 && o.tanggal <= teks_(u.tanggal); }).sort(function (x, y) { return x.tanggal < y.tanggal ? -1 : x.tanggal > y.tanggal ? 1 : x.por < y.por ? -1 : 1; });
        Object.keys(c.pasar.g).forEach(function (k) {
          var q = c.pasar.g[k].qs; semua.forEach(function (o) { if (o.kode === k && q > 0) { var n = Math.min(q, o.sg); c.barang.push({ kode: k, por: o.por, qty: n }); q = tiga_(q - n); } });
          if (q > 0) throw new Error('Stok ' + c.pasar.g[k].nama + diGd_(u.gd) + ' kurang ' + q + '. Muat ulang halaman.');
        });
      }
      return c;
    },
    terap: function (x, K) {
      var L = K.lot(x.gd), g = null; if (!mat) mat = petaMaterial_();
      if (x.jenis === 'Terjual') {
        if (x.pasar) { g = x.pasar.g; tanda.push(x); }
        else if (x.baris.length && pasar_(x.order)) throw new Error(x.nomor + ' tidak bisa diaktifkan lagi. Catat ulang barang keluarnya.');
        else {
          if (!so) so = bacaSo_(fileLuar_('Sales Order')).l;
          var s = so.filter(function (y) { return y.nomor === x.order; })[0]; if (!s) throw new Error('Pesanan ' + x.order + ' tidak ada di Pesanan Non Marketplace.');
          if (s.status === 'Batal') throw new Error('Pesanan ' + x.order + ' sudah dibatalkan.');
          if (!POS_) { cekAlur_(fileLuar_('Sales Order'), [x.order]); alurSo.push(x); }
          x.tujuan = s.customer || 'Umum'; g = isiSo_(s, K.keluar.l, mat);
        }
      }
      x.barang.forEach(function (b) {
        var o = L[b.por + '|' + b.kode], m = mat[b.kode], a = m && (x.jenis === 'Produksi' ? m.akp || akunPt_('wip') : m.ak);
        if (!o) throw new Error(b.kode + ' tidak ada di ' + b.por + '. Muat ulang halaman.');
        if (o.tanggal > x.tanggal) throw new Error(o.nama + ' di ' + b.por + ' baru masuk ' + balikTgl_(o.tanggal) + ', jadi tidak bisa keluar tanggal ' + balikTgl_(x.tanggal) + '.');
        if (b.qty > o.sg) throw new Error('Sisa ' + o.nama + ' dari ' + b.por + diGd_(x.gd) + ' hanya ' + o.sg + ' ' + o.satuan + '. Muat ulang halaman.');
        if (!a) throw new Error('Akun keluar ' + o.nama + ' belum dipilih. Isi dulu di Database Produk atau Database Material.');
        b.nama = o.nama; b.satuan = o.satuan; b.nilai = ambilNilai_(o.nilai, o.sisa, b.qty); b.debit = akun_(a, o.nama + ': '); b.kredit = o.akun; b.jb = b.jd = b.jp = 0;
        if (g) { var p = g[b.kode]; if (!p) throw new Error(o.nama + ' tidak ada di pesanan ' + x.order + '.'); if (tiga_(p.sudah + b.qty) > p.qs) throw new Error(o.nama + ' di pesanan ' + x.order + ' tinggal ' + tiga_(p.qs - p.sudah) + ' ' + o.satuan + '. Muat ulang halaman.'); bagiJual_(p, b); }
      });
    },
    batal: function (x, K) { if (KEMASAN && kemasHari_(x) && x.tanggal >= KEMASAN.mulai) throw new Error(x.nomor + ' mengikuti barang keluar pesanan online, jadi berubah sendiri kalau barang keluarnya dibatalkan.');
      var r = K.retur.l.filter(function (r) { return r.status !== 'Batal' && r.asal === x.nomor; })[0]; if (r) throw new Error(x.nomor + ' sudah punya retur ' + r.nomor + '. Batalkan returnya dulu.');
      if (x.jenis === 'Terjual' && pasar_(x.order)) { // kalau pesanan itu keluar bertahap, tandanya pindah ke nomor yang masih aktif
        var lain = x.order.indexOf(PASAR) === 0 ? null : K.keluar.l.filter(function (y) { return y !== x && y.status === 'Keluar' && y.order === x.order; })[0];
        tandaiPasar_(sheetMp_(fileLuar_('Sales Order')), function (v) { return v === x.nomor ? lain ? lain.nomor : '' : v; }); lepasArsip_(x.nomor, x.tanggal, lain && lain.nomor); if (!lain) alurLepas_(fileLuar_('Sales Order'), x.nomor);
      } else if (x.jenis === 'Terjual' && !POS_ && !K.keluar.l.some(function (y) { return y !== x && y.status === 'Keluar' && y.order === x.order; })) alurLepas_(fileLuar_('Sales Order'), x.order, true); }, // pesanannya bisa dicatat ulang
    selesai: function () { if (tanda.length) { var m = {}, p = {}; tanda.forEach(function (x) { x.pasar.no.forEach(function (n) { if (m[n]) throw new Error('Satu pesanan tertulis di dua nomor keluar. Muat ulang halaman.'); m[n] = x.nomor; }); x.pasar.daftar.forEach(function (n) { p['k' + teks_(n)] = x.nomor; }); }); tandaiPasar_(tanda[0].pasar.sh, function (v, n) { return m[n] || v; }); alurKeluar_(fileLuar_('Sales Order'), p); } alurSo.forEach(function (x) { var o = {}; o['k' + x.order] = x.nomor; alurKeluar_(fileLuar_('Sales Order'), o); }); },
    baris: barisOut_ });
}
function barisOut_(x, b, hari) { return [aman_(x.nomor), hari(x.tanggal), x.jenis, aman_(x.order), aman_(x.tujuan), aman_(b.kode), aman_(b.nama), aman_(b.por), b.qty, aman_(b.satuan), unit_(b), b.nilai, aman_(x.catatan), x.status, aman_(b.debit), aman_(b.kredit)].concat(jualOut_(x, b)); }
function jualOut_(x, b) { // penjualan diakui saat barang keluar
  var p = b.jb - b.jd + b.jp, y = x.status !== 'Batal'; if (x.jenis !== 'Terjual') return ['', '', '', '', '', '', '', ''];
  return [b.jb, b.jd || '', b.jp || '', p, y ? aman_(akunPt_('piutang')) : '', y ? aman_(akunPt_('jual', x.tujuan)) : '', y && b.jd ? aman_(akunPt_('diskon')) : '', y && b.jp ? aman_(akunPt_('ppnk')) : ''];
}
function barisRet_(x, b, hari) { return [aman_(x.nomor), hari(x.tanggal), x.jenis, aman_(x.asal), aman_(x.order), aman_(x.pihak), aman_(b.kode), aman_(b.nama), aman_(b.por), b.qty, aman_(b.satuan), unit_(b), b.nilai, b.ppn || '', b.nilai + b.ppn, aman_(x.alasan), x.status, aman_(b.debit), aman_(b.kredit), x.status !== 'Batal' && b.ppn ? aman_(akunPt_('ppnm')) : ''].concat(x.jenis !== 'Penjualan' ? ['', '', '', '', '', ''] : [b.rj, b.rp || '', b.rj + b.rp].concat(x.status === 'Batal' ? ['', '', ''] : [aman_(akunPt_('retur', x.pihak)), b.rp ? aman_(akunPt_('ppnk')) : '', aman_(akunPt_('piutang'))])); }
function simpanRetur(isi) { jaga_();
  return simpanGudang_(isi, { grup: 'retur', menu: 'Retur Barang', awal: 'RT', aktif: 'Selesai', judul: JUDUL_RET, kirim: kirimRetur_,
    sebut: function (c) { return c.jenis + ', dari ' + c.asal; },
    dus: function (x, u, K, simpan, ss) { // dus pesanan online ikut kembali bersama barangnya
      if (!KEMASAN || x.jenis !== 'Penjualan') return;
      if (u.buat) { if (K.keluar.l.some(function (y) { return y.nomor === x.asal && onlineKemas_(y); })) returKemas_(ss, K.retur, x, x.tanggal, rusakKemas_(u.dus), simpan); }
      else if (u.status === 'Batal') batalDus_(K.retur, x, K.lot(), simpan); else aktifDus_(K.retur, x, K.keluar.l, simpan);
    },
    baru: function (u) {
      var c = { jenis: teks_(u.jenis), asal: teks_(u.asal), alasan: teks_(u.alasan) };
      if (['Barang Masuk', 'Penjualan', 'Produksi'].indexOf(c.jenis) < 0) throw new Error('Jenis retur belum benar.');
      if (c.alasan.length > 500) throw new Error('Alasan terlalu panjang.');
      return c;
    },
    terap: function (x, K) {
      var L = K.lot(x.gd), asal, salah = new Error(x.asal + ' tidak ditemukan atau sudah dibatalkan. Muat ulang halaman.');
      if (x.jenis === 'Barang Masuk') {
        var M = {}; K.masuk.forEach(function (m) { if (m.po === x.asal && m.status === 'Diterima') { M[m.nomor] = 1; asal = m; } }); if (!asal) throw salah; if (dariProduksi_(asal)) throw new Error(asal.nomor + ' berasal dari produksi, bukan vendor. Batalkan penerimaannya kalau salah.');
        x.order = ''; x.pihak = asal.vendor;
        x.barang.forEach(function (b) {
          var o = L[b.por + '|' + b.kode]; if (!M[b.por] || !o) throw new Error(b.kode + ' tidak ada di ' + x.asal + '.');
          if (b.qty > o.sg) throw new Error(o.nama + ' yang bisa diretur' + diGd_(x.gd) + ' hanya ' + o.sg + ' ' + o.satuan + '. Muat ulang halaman.');
          b.nama = o.nama; b.satuan = o.satuan; b.nilai = ambilNilai_(o.nilai, o.sisa, b.qty); b.ppn = Math.max(0, Math.round(o.ppn * (o.rq + b.qty) / o.qty) - o.rppn); b.debit = akunPt_('hutang'); b.kredit = o.akun; b.rj = b.rp = 0;
        });
        return;
      }
      asal = K.keluar.l.filter(function (m) { return m.nomor === x.asal && m.status === 'Keluar' && (m.jenis === 'Terjual') === (x.jenis === 'Penjualan'); })[0]; if (!asal) throw salah;
      x.order = asal.order; x.pihak = asal.tujuan;
      x.barang.forEach(function (b) {
        var o = asal.barang.filter(function (y) { return y.kode === b.kode && y.por === b.por; })[0], q, n; if (!o) throw new Error(b.kode + ' tidak ada di ' + x.asal + '.');
        q = o.qty; n = o.nilai; var rj = o.jb - o.jd, rp = o.jp; K.retur.l.forEach(function (r) { if (r !== x && r.status !== 'Batal' && r.asal === x.asal) r.barang.forEach(function (y) { if (y.kode === b.kode && y.por === b.por) { q = tiga_(q - y.qty); n -= y.nilai; rj -= y.rj; rp -= y.rp; } }); });
        if (b.qty > q) throw new Error(o.nama + ' yang bisa diretur hanya ' + q + ' ' + o.satuan + '. Muat ulang halaman.');
        b.nama = o.nama; b.satuan = o.satuan; b.nilai = ambilNilai_(n, q, b.qty); b.ppn = 0; b.rj = Math.max(0, ambilNilai_(rj, q, b.qty)); b.rp = Math.max(0, ambilNilai_(rp, q, b.qty)); b.debit = o.kredit; b.kredit = o.debit;
      });
    },
    batal: function (x, K) {
      if (x.status !== 'Selesai' || x.tk) throw new Error(x.nomor + ' mengikuti pesanan yang batal. Ubah dari menu Batal Belum Retur.');
      if (x.jenis === 'Barang Masuk') { // kalau penggantinya sudah datang, PO akan kelebihan terima
        var po = bacaPo_(fileLuar_('Purchase Order')).l.filter(function (p) { return p.nomor === x.asal; })[0]; if (!po) return;
        var g = sisaPo_(po, K.masuk, K.retur.l.filter(function (r) { return r !== x; }));
        Object.keys(g).forEach(function (k) { if (g[k].sudah > g[k].qty) throw new Error(g[k].nama + ' pengganti sudah diterima di ' + x.asal + ', jadi ' + x.nomor + ' tidak bisa dibatalkan.'); });
        return;
      }
      var L = K.lot(x.gd); x.barang.forEach(function (b) { var o = L[b.por + '|' + b.kode]; if (!o || o.sg < b.qty) throw new Error(b.nama + ' dari retur ini sudah keluar lagi, jadi ' + x.nomor + ' tidak bisa dibatalkan.'); }); },
    baris: barisRet_ });
}

// ========== Penjualan: Non Marketplace ==========
// File 06. Penjualan (Link Data baris "Sales Order"), sheet SO Non Marketplace. Satu baris satu barang. Kolom Sumber: Manual, POS, Produksi (harus dibuat dulu, menu Pesanan Produksi), atau Produksi Stok (dibuat untuk stok sendiri, tanpa customer).
// Pesanan belum menjadi jurnal. Penjualan, piutang, dan PPN Keluaran diakui saat barangnya keluar (sheet OUT di file 07).
var JUDUL_SO = ['Nomor SO', 'Tanggal', 'Channel Penjualan', 'Kode Customer', 'Nama Customer', 'Kode Produk', 'Nama Barang', 'Qty', 'Satuan', 'Harga / Unit', 'Diskon / Unit', 'Total Bruto', 'Total Diskon', 'Total Netto', 'PPN %', 'PPN', 'Total', 'Metode Pembayaran', 'Catatan', 'Sumber', 'Status', 'Tempo (Hari)'];
var BAYAR_SO = ['Cash', 'QRIS', 'Transfer', 'Debit', 'Tempo'];
// kolom yang ditambahkan belakangan: judulnya dibuat sendiri kalau kolom itu masih kosong
function kolomBaru_(ss, nama, judul) {
  var sh = ss.getSheetByName(nama), n = judul.length; if (!sh) return;
  if (sh.getMaxColumns && sh.getMaxColumns() < n) sh.insertColumnsAfter(sh.getMaxColumns(), n - sh.getMaxColumns());
  var c = sh.getRange(3, n); if (teks_(c.getValue()) || teks_(sh.getRange(3, n - 1).getValue()) !== judul[n - 2]) return;
  try { sh.getRange(3, n - 1).copyTo(c, { formatOnly: true }); var isi = sh.getRange(AWAL, n, sh.getMaxRows() - AWAL + 1, 1); isi.clearDataValidations(); isi.setNumberFormat('0'); } catch (e) {} c.setValue(judul[n - 1]);
}
function bacaSo_(ss) {
  kolomBaru_(ss, 'SO Non Marketplace', JUDUL_SO);
  return bacaBaris_(ss, 'SO Non Marketplace', JUDUL_SO, function (r, tz) { return {
    x: { tanggal: tanggal_(r[1], tz), channel: teks_(r[2]), ck: teks_(r[3]), customer: teks_(r[4]), bayar: teks_(r[17]), catatan: teks_(r[18]), sumber: teks_(r[19]) || 'Manual', status: ['Batal', 'Selesai'].indexOf(teks_(r[20])) < 0 ? 'Baru' : teks_(r[20]), hari: teks_(r[17]) === 'Tempo' && teks_(r[21]) !== '' ? Number(r[21]) || 0 : null },
    b: { kode: teks_(r[5]), nama: teks_(r[6]), qty: Number(r[7]) || 0, satuan: teks_(r[8]), harga: Number(r[9]) || 0, diskon: Number(r[10]) || 0, ppnp: Number(r[14]) || 0, ppn: teks_(r[19]) === 'POS' ? Number(r[15]) || 0 : undefined } }; }); // harga POS bisa sudah termasuk PPN, jadi PPN-nya dibaca, tidak dihitung ulang
}
var SUMBER_PR = ['Produksi', 'Produksi Stok']; function diproduksi_(x) { return SUMBER_PR.indexOf(x.sumber) >= 0; }
function hitungSo_(b) { var br = Math.round(b.qty * b.harga), ds = Math.round(b.qty * b.diskon); return { bruto: br, diskon: ds, netto: br - ds, ppn: b.ppn === undefined ? Math.round((br - ds) * b.ppnp / 100) : b.ppn }; } // sama dengan hitung di web (src/js/so.js)
function kirimSo_(l) { return JSON.stringify({ so: polos_(l, ['nomor', 'tanggal', 'channel', 'ck', 'customer', 'bayar', 'catatan', 'sumber', 'status', 'hari', 'barang']) }); }
function muatSo() { jaga_(); return kirimSo_(bacaSo_(fileLuar_('Sales Order')).l); }
function simpanSo(isi) { jaga_();
  return terkunci_(function () {
    var ubah = JSON.parse(isi).so || {}, d = bacaSo_(fileLuar_('Sales Order')), l = d.l, ringkas = [], tulis = {}, putus = [];
    Object.keys(ubah).forEach(function (k) {
      var u = ubah[k], x = l.filter(function (y) { return y.nomor === teks_(u.nomor); })[0];
      if (!u.buat && !x) throw new Error(u.nomor + ' tidak ditemukan. Muat ulang halaman.');
      if (!u.buat && u.cek && x.status !== u.cek) throw new Error('Status ' + u.nomor + ' baru saja diubah orang lain menjadi ' + x.status + '. Muat ulang halaman.');
      if (!u.buat && u.barang && !POS_) { var ka = kodeAlur_(fileLuar_('Sales Order'), x.nomor); if (ka && !lewatSiap_('so')) { alurBatal_(fileLuar_('Sales Order'), [x.nomor]); ka = ''; } if (ka) throw new Error(x.nomor + ' sudah masuk kode penyiapan ' + ka + '. Batalkan kodenya dulu, lalu ubah pesanannya.'); }
      if (!u.buat && u.status === 'Batal' && !u.barang && !POS_) putus.push(x.nomor);
      if (!u.buat && (u.barang || u.status === 'Batal')) { var sp = bacaKeluar_(fileLuar_('Warehouse')).l.filter(function (y) { return y.status === 'Keluar' && y.order === x.nomor && !(y.jenis === 'Produksi' && u.barang); })[0]; if (sp) throw new Error((sp.jenis === 'Produksi' ? 'Bahan untuk ' : 'Barang ') + x.nomor + ' sudah keluar di ' + sp.nomor + '. Batalkan ' + sp.nomor + ' dulu.'); }
      if (!u.barang && u.tempo) { // hanya mengubah jatuh tempo, boleh walaupun barangnya sudah keluar
        if (x.bayar !== 'Tempo') throw new Error(x.nomor + ' tidak memakai pembayaran tempo.');
        periksaHari_(u.hari); x.hari = u.hari; ringkas.push('Jatuh tempo ' + x.nomor + ' menjadi ' + u.hari + ' hari');
      } else if (!u.barang && u.sumber) { // pindah antara Non Marketplace dan Pesanan Produksi, selama barangnya belum keluar
        var ke = teks_(u.sumber); if (['Manual', 'Produksi'].indexOf(ke) < 0 || ['Manual', 'Produksi'].indexOf(x.sumber) < 0 || x.status !== 'Baru') throw new Error(x.nomor + ' tidak bisa dipindahkan.');
        if (ke === 'Manual') dipakaiProduksi_(x.nomor, 'dipindahkan'); var ks = kodeAlur_(fileLuar_('Sales Order'), x.nomor); if (ks && !lewatSiap_('so')) { alurBatal_(fileLuar_('Sales Order'), [x.nomor]); ks = ''; } var kl = bacaKeluar_(fileLuar_('Warehouse')).l.filter(function (y) { return y.status === 'Keluar' && y.jenis === 'Terjual' && y.order === x.nomor; })[0];
        if (ks || kl) throw new Error(x.nomor + ' sudah diproses di ' + (ks || kl.nomor) + ', jadi tidak bisa dipindahkan.'); x.sumber = ke; ringkas.push(x.nomor + (ke === 'Produksi' ? ' menjadi pesanan produksi' : ' menjadi pesanan barang jadi'));
      } else if (!u.barang) {
        if (u.status === 'Batal' && diproduksi_(x)) dipakaiProduksi_(x.nomor, 'dibatalkan');
        if (['Baru', 'Batal', 'Selesai'].indexOf(u.status) < 0 || u.status === 'Selesai' && (x.status === 'Batal' || !diproduksi_(x))) throw new Error('Status belum benar.'); // Selesai: pesanan produksi yang sudah beres di luar catatan ERP, jadi tidak ditunggu lagi
        x.status = u.status; if (POS_ && u.catat) x.catatan = teks_(u.catat); ringkas.push(x.nomor + ' menjadi ' + u.status);
      } else {
        if (!u.buat && x.status !== 'Baru') throw new Error(x.nomor + (x.status === 'Batal' ? ' sudah dibatalkan' : ' sudah ditandai selesai') + ', jadi tidak bisa diubah.');
        var c = { nomor: teks_(u.nomor), tanggal: teks_(u.tanggal), channel: teks_(u.channel), ck: teks_(u.ck), customer: teks_(u.customer), bayar: teks_(u.bayar), hari: teks_(u.bayar) === 'Tempo' ? (u.hari === undefined ? 30 : u.hari) : null, catatan: teks_(u.catatan), sumber: POS_ && u.buat ? 'POS' : (u.buat || diproduksi_(x)) && SUMBER_PR.indexOf(u.sumber) >= 0 ? u.sumber : u.buat ? 'Manual' : x.sumber, status: 'Baru', baris: u.buat ? [] : x.baris,
          barang: u.barang.map(function (b) { return { kode: teks_(b.kode), nama: teks_(b.nama), qty: b.qty, satuan: teks_(b.satuan), harga: b.harga, diskon: b.diskon || 0, ppnp: b.ppnp || 0, ppn: POS_ ? b.ppn : undefined }; }) };
        if (c.sumber === 'Produksi Stok') { c.channel = 'Stok'; c.ck = c.customer = ''; c.bayar = 'Cash'; c.hari = null; c.barang.forEach(function (b) { b.harga = b.diskon = b.ppnp = 0; }); }
        periksaSo_(c); if (!u.buat && diproduksi_(x)) dipakaiProduksi_(x.nomor, 'diubah', c.barang);
        if (u.buat) { c.nomor = BARU_.so = nomorUrut_('SO', c.tanggal, c.nomor, l); l.push(c); } else l[l.indexOf(x)] = c;
        while (c.baris.length > c.barang.length) tulis[c.baris.pop()] = null;
        while (c.baris.length < c.barang.length) c.baris.push(++d.akhir);
        x = c; ringkas.push((u.buat ? 'Tambah ' : 'Ubah ') + c.nomor + ' (' + (c.customer || 'Umum') + ', ' + c.barang.length + ' barang)');
      }
      x.barang.forEach(function (b, i) { var h = hitungSo_(b); tulis[x.baris[i]] = [aman_(x.nomor), Utilities.parseDate(x.tanggal, d.tz, 'yyyy-MM-dd'), aman_(x.channel), aman_(x.ck), aman_(x.customer), aman_(b.kode), aman_(b.nama), b.qty, aman_(b.satuan), b.harga, b.diskon || '', h.bruto, h.diskon || '', h.netto, b.ppnp || '', h.ppn || '', h.netto + h.ppn, aman_(x.bayar), aman_(x.catatan), aman_(x.sumber), x.status, x.bayar === 'Tempo' && x.hari !== null ? x.hari : '']; });
    });
    tulisPeta_(d.sh, tulis, JUDUL_SO.length);
    if (putus.length) alurBatal_(fileLuar_('Sales Order'), putus);
    catat_('Pesanan Non Marketplace', ringkas);
    SpreadsheetApp.flush();
    return kirimSo_(l);
  });
}
function periksaHari_(n) { if (typeof n !== 'number' || n % 1 || n < 1 || n > 365) throw new Error('Jatuh tempo harus 1 sampai 365 hari.'); }
function periksaSo_(c) {
  if (c.bayar === 'Tempo') periksaHari_(c.hari);
  var ok = function (x, max) { return typeof x === 'number' && isFinite(x) && x >= 0 && x <= max; };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(c.tanggal)) throw new Error('Tanggal belum benar.');
  if (!c.channel || c.channel.length > 80 || c.customer.length > 150 || c.catatan.length > 500) throw new Error('Channel kosong atau isian terlalu panjang.');
  if (BAYAR_SO.indexOf(c.bayar) < 0) throw new Error('Metode pembayaran belum benar.');
  if (c.bayar === 'Tempo' && !c.ck) throw new Error('Pembayaran tempo harus memilih customer dari Database Customer.');
  if (!c.barang.length || c.barang.length > 300) throw new Error('Pesanan harus berisi 1 sampai 300 barang.');
  c.barang.forEach(function (b) { if (!b.kode || !b.nama || !ok(b.qty, 1e9) || !b.qty || !ok(b.harga, 1e12) || !b.harga && c.sumber !== 'Produksi Stok' || !ok(b.diskon, b.harga) || !ok(b.ppnp, 100)) throw new Error('Qty, harga, diskon, atau PPN ' + (b.nama || b.kode) + ' belum benar.'); });
}

// ========== Penjualan: Marketplace ==========
// Sheet SO Marketplace, satu baris satu barang, diisi dari import. Sheet Peta SKU mengingat SKU marketplace yang sudah dicocokkan dengan Database Produk.
// Barisnya bisa puluhan ribu, jadi halaman hanya mengambil satu bulan dan tidak membaca seluruh sheet.
var JUDUL_MP = ['Nomor Pesanan', 'Tanggal', 'Channel', 'Status', 'SKU Marketplace', 'Variasi', 'Nama di Marketplace', 'Kode Produk', 'Nama Barang', 'Qty', 'Qty Retur', 'Harga / Unit', 'Total Bruto', 'Diskon Penjual', 'Total Netto', 'Username Pembeli', 'Kota/Kabupaten', 'Provinsi', 'Metode Bayar', 'No Resi', 'Nomor Keluar'];
var JUDUL_PSKU = ['SKU Marketplace', 'Variasi', 'Nama di Marketplace', 'Kode Produk', 'Nama Barang'];
var URUT_MP = ['Belum Bayar', 'Perlu Dikirim', 'Dikirim', 'Diterima', 'Selesai', 'Batal'], ANGKA_MP = [9, 10, 11, 12, 13, 14], KIRIM_MP = ['Dikirim', 'Diterima', 'Selesai'], TUNGGU_MP = ['Perlu Dikirim'].concat(KIRIM_MP);
function pasar_(order) { return !/^SO\d{16}$/.test(order); } // barang keluar terjual selalu memakai nomor SO atau pesanan marketplace
// Kolom sesudah Nomor Keluar: tanggal barang dikirim menurut file marketplace. Dipakai sebagai tanggal barang keluar. Tidak ikut JUDUL_MP supaya sheet lama dan arsip tetap terbaca.
var KOL_KIRIM = JUDUL_MP.length + 1;
function adaKirim_(sh) { return sh.getLastColumn() >= KOL_KIRIM && teks_(sh.getRange(3, KOL_KIRIM).getValue()) === 'Tanggal Kirim'; }
/** kirim: {nomor pesanan: 'yyyy-mm-dd'}. Yang tidak ada tanggalnya di file tidak menghapus tanggal yang sudah ada. */
function tulisKirim_(ss, sh, kirim, tz) {
  var n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1), a = 0, z = 0, v, no, T = {}; if (!n || !Object.keys(kirim).length) return;
  if (!adaKirim_(sh)) { kolomBaru_(ss, 'SO Marketplace', JUDUL_MP.concat(['Tanggal Kirim'])); try { sh.getRange(AWAL, KOL_KIRIM, sh.getMaxRows() - AWAL + 1, 1).setNumberFormat('dd/MM/yyyy'); } catch (e) {} if (!adaKirim_(sh)) return; }
  no = sh.getRange(AWAL, 1, n, 1).getValues(); no.forEach(function (r, i) { if (kirim[teks_(r[0])]) { a = a || i + 1; z = i + 1; } }); if (!a) return;
  v = sh.getRange(AWAL + a - 1, KOL_KIRIM, z - a + 1, 1).getValues(); var ubah = false;
  v.forEach(function (r, i) { var t = kirim[teks_(no[a - 1 + i][0])]; if (t && tanggal_(r[0], tz) !== t) { r[0] = T[t] || (T[t] = Utilities.parseDate(t, tz, 'yyyy-MM-dd')); ubah = true; } });
  if (ubah) sh.getRange(AWAL + a - 1, KOL_KIRIM, v.length, 1).setValues(v);
}
function sheetMp_(ss) { return sheetBerjudul_(ss, 'SO Marketplace', JUDUL_MP, 'Penjualan'); }
// Pesanan tahun berjalan yang sudah lama bisa dipindah ke file arsip (baris Arsip Marketplace di sheet Link Data) supaya sheet utamanya tetap ringan.
// Isinya hanya dibaca: sheet SO Marketplace dengan judul yang sama, dan sheet Wilayah yang sudah diringkas per nomor keluar, barang, dan kota.
var JUDUL_AW = ['Nomor Keluar', 'Kode Produk', 'Kota/Kabupaten', 'Provinsi', 'Qty'];
function arsipMp_() { return alamatFile_('Arsip Marketplace') ? fileLuar_('Arsip Marketplace') : null; }
function rapatKode_(s) { return teks_(s).toUpperCase().replace(/[^A-Z0-9]/g, ''); }
function kunciSku_(sku, variasi, nama) { return rapat_(sku) ? rapat_(sku) + '|' + rapat_(variasi) : '|' + rapat_(variasi) + '|' + rapat_(nama); } // sama dengan kunciSku di web (src/js/marketplace.js)
function bacaPeta_(ss) {
  var sh = sheetBerjudul_(ss, 'Peta SKU', JUDUL_PSKU, 'Penjualan'), n = Math.max(0, akhirKolom_(sh, 4) - AWAL + 1), p = {};
  (n ? sh.getRange(AWAL, 1, n, 5).getValues() : []).forEach(function (r, i) { if (teks_(r[3])) p[kunciSku_(r[0], r[1], r[2])] = { kode: teks_(r[3]), barang: teks_(r[4]), no: i + 1 }; });
  return { sh: sh, p: p, akhir: n };
}
function kamus_() { var p = {}, isi = []; return { isi: isi, no: function (t) { var k = 'k' + t; return p[k] === undefined ? (p[k] = isi.push(t) - 1) : p[k]; } }; }
// Isi sheet pesanan dan arsipnya jutaan sel, terlalu lama kalau dibaca setiap kali dashboard wilayah dibuka. Ringkasannya disimpan padat di sheet tersembunyi
// Wilayah Padat di file Warehouse: kolom A pesanan berjalan, kolom B arsip. Baris 1 kunci|jumlah potongan, (kunci arsip yang diakhiri * diisi dari luar dan tidak pernah dibaca ulang dari sheetnya), lalu teksnya per 30.000 huruf (batas Google 50.000 per sel).
// Teksnya: baris pertama JSON {k: kode barang, w: 'provinsi\tkota', o: pesanan yang dicatat sendiri}, lalu satu baris per nomor keluar: nomor|kode:kota*jumlah,kota;kode:... (nomor urut basis 36, jumlah 1 tidak ditulis)
var PADAT = 'Wilayah Padat', POTONG_PADAT = 30000;
function versiMp_(naik) { var p = props_(), v = Number(p.getProperty('VER_MP')) || 1; if (naik) p.setProperty('VER_MP', String(++v)); return v; } // naik setiap kali pesanan atau nomor keluarnya berubah
function bacaPadat_(ss, kol) {
  var sh = ss.getSheetByName(PADAT); if (!sh) return null; var x = teks_(sh.getRange(1, kol).getValue()), i = x.lastIndexOf('|'), n = Number(x.slice(i + 1)); if (i < 0 || !(n > 0)) return null;
  return { kunci: x.slice(0, i), t: sh.getRange(2, kol, n, 1).getValues().map(function (r) { return String(r[0]).slice(1); }).join('') };
}
function tulisPadat_(ss, kol, kunci, t) { // setiap potongan diawali ~ supaya tidak dianggap angka atau rumus
  var sh = ss.getSheetByName(PADAT), l = [], i; if (!sh) { sh = ss.insertSheet(PADAT); try { sh.hideSheet(); } catch (e) {} }
  for (i = 0; i < t.length; i += POTONG_PADAT) l.push(['~' + t.substr(i, POTONG_PADAT)]);
  if (sh.getMaxRows() < l.length + 1) sh.insertRowsAfter(sh.getMaxRows(), l.length + 1 - sh.getMaxRows());
  sh.getRange(1, kol).setValue(''); sh.getRange(2, kol, l.length, 1).setValues(l); sh.getRange(1, kol).setValue(kunci + '|' + l.length); return { kunci: kunci, t: t };
}
function padatWil_() { // kumpulkan(nomor, kode, wilayah, qty) lalu teks(order)
  var K = kamus_(), V = kamus_(), m = {}, urut = [];
  return { isi: function (no, kode, w, q) { if (!no || !kode) return; var o = m[no], a = K.no(kode), b = V.no(w); if (!o) { o = m[no] = {}; urut.push(no); } o = o[a] = o[a] || {}; o[b] = (o[b] || 0) + q; },
    teks: function (order) { return JSON.stringify({ k: K.isi, w: V.isi, o: order || {} }) + '\n' + urut.map(function (no) { return no + '|' + Object.keys(m[no]).map(function (a) { var o = m[no][a]; return Number(a).toString(36) + ':' + Object.keys(o).map(function (b) { return Number(b).toString(36) + (o[b] === 1 ? '' : '*' + o[b]); }).join(','); }).join(';'); }).join('\n'); } };
}
function padatUtama_(satu, sh) {
  sh = sh || sheetMp_(fileLuar_('Sales Order')); var n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1), order = {}, P = padatWil_(); if (!n) return P.teks(order);
  var kol = function (k, w) { return sh.getRange(AWAL, k, n, w).getValues(); }, awal = kol(1, 1), brg = kol(8, 1), qty = kol(10, 1), prov = kol(17, 2), nk = kol(JUDUL_MP.length, 1);
  awal.forEach(function (r, i) { var k = teks_(nk[i][0]); if (!k) return; var no = teks_(r[0]), w = teks_(prov[i][1]) + '\t' + teks_(prov[i][0]); if (satu[no]) order[no] = w; else P.isi(k, teks_(brg[i][0]), w, Number(qty[i][0]) || 0); }); // satu: dicatat keluar sendiri, bukan rombongan
  return P.teks(order);
}
function padatArsip_() {
  var ar = arsipMp_() || alamatFile_('Arsip Wilayah') && fileLuar_('Arsip Wilayah'), sw = ar && sheetBerjudul_(ar, 'Wilayah', JUDUL_AW, 'Arsip Marketplace'), n = sw ? Math.max(0, akhirKolom_(sw, 1) - AWAL + 1) : 0, P = padatWil_();
  (n ? sw.getRange(AWAL, 1, n, 5).getValues() : []).forEach(function (r) { P.isi(teks_(r[0]), teks_(r[1]), teks_(r[3]) + '\t' + teks_(r[2]), Number(r[4]) || 0); }); return P.teks();
}
/** Provinsi dan kota pembeli untuk Dashboard Penjualan. Alamat dan nama pembeli tidak ikut dikirim. baru: 1 membaca ulang semuanya, 2 hanya pesanan berjalan. Hasil lama: 1 berarti ada pesanan baru yang belum masuk ringkasan, browser memintanya lagi di belakang. */
function muatWilayah(cara, baru) { jaga_();
  var cust = [], satu = {}, sk = sheetKontak_('customer'), ss = fileLuar_('Warehouse'), id = alamatFile_('Arsip Marketplace') || alamatFile_('Arsip Wilayah'), a = null;
  bacaKontak_('customer', sk).daftar.forEach(function (c) { if (c.prov) cust.push([c.kode, c.nama, c.prov, c.kota]); });
  var KL = bacaKeluar_(ss).l, SM = fileLuar_('Sales Order').getSheetByName('SO Marketplace'); KL.forEach(function (x) { if (x.status === 'Keluar' && x.jenis === 'Terjual' && pasar_(x.order) && x.order.indexOf('Marketplace ') !== 0) satu[x.order] = 1; });
  var kunci = versiMp_() + '#' + heks_(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, Object.keys(satu).sort().join('|'))).slice(0, 12) + '#' + KL.length + '#' + (SM ? SM.getLastRow() : 0), u = bacaPadat_(ss, 1); // jumlah barisnya ikut, jadi data yang ditulis langsung di sheet juga memicu ringkasan baru
  if (!u || baru) u = tulisPadat_(ss, 1, kunci, padatUtama_(satu));
  if (id) { a = bacaPadat_(ss, 2); if (!a || a.kunci.indexOf(id[0]) !== 0 || baru === 1 && a.kunci === id[0]) a = tulisPadat_(ss, 2, id[0], padatArsip_()); }
  var PB = padatBulan_(ss, satu); return JSON.stringify({ cust: cust, padat: [u.t].concat(a ? a.t : [], PB.t), lama: u.kunci === kunci && !PB.kurang ? 0 : 1 });
}
// Arsip berisi ratusan ribu baris dan tidak berubah, jadi tanggal tiap BLOK_AR barisnya diingat 6 jam: bulan di luar arsip tidak perlu membuka filenya sama sekali. Tombol Perbarui membaca ulang.
var BLOK_AR = 2000;
function blokArsip_(baru) {
  var id = alamatFile_('Arsip Marketplace'), C = CacheService.getScriptCache(), k, t; if (!id) return null; k = 'blokmp_' + id[0]; t = baru ? null : C.get(k); if (t) return JSON.parse(t);
  var ss = fileLuar_('Arsip Marketplace'), sh = sheetMp_(ss), tz = ss.getSpreadsheetTimeZone(), n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1), hafal = {}, B = [];
  (n ? sh.getRange(AWAL, 2, n, 1).getValues() : []).forEach(function (r, i) {
    var h = r[0] instanceof Date ? +r[0] : teks_(r[0]), b = hafal[h]; if (b === undefined) b = hafal[h] = tanggal_(r[0], tz); if (!b) return;
    var j = Math.floor(i / BLOK_AR), x = B[j] = B[j] || [b, b]; if (b < x[0]) x[0] = b; if (b > x[1]) x[1] = b;
  });
  var o = { n: n, b: B }; try { C.put(k, JSON.stringify(o), 21600); } catch (e) {} return o;
}
function bacaMp_(ss, dari, sampai, baris, blok) { // blok: hasil blokArsip_, supaya kolom tanggalnya tidak dibaca lagi
  var sh = sheetMp_(ss), tz = ss.getSpreadsheetTimeZone(), n = blok ? blok.n : Math.max(0, akhirKolom_(sh, 1) - AWAL + 1), a = 0, z = 0, hafal = {}, MAKS = 70000;
  if (blok) blok.b.forEach(function (x, j) { if (x && x[0] <= sampai && x[1] >= dari) { a = a || j * BLOK_AR + 1; z = Math.min(n, (j + 1) * BLOK_AR); } });
  else (n ? sh.getRange(AWAL, 2, n, 1).getValues() : []).forEach(function (r, i) {
    var k = r[0] instanceof Date ? +r[0] : teks_(r[0]), b = hafal[k]; if (b === undefined) b = hafal[k] = tanggal_(r[0], tz);
    if (b && b >= dari && b <= sampai) { a = a || i + 1; z = i + 1; }
  });
  if (a && baris.length + z - a >= MAKS * 1.5) throw new Error('Pesanannya terlalu banyak. Persempit tanggalnya.');
  var kr = a && adaKirim_(sh) ? 1 : 0;
  (a ? sh.getRange(AWAL + a - 1, 1, z - a + 1, JUDUL_MP.length + kr).getValues() : []).forEach(function (r) {
    if (!teks_(r[0])) return; var k = r[1] instanceof Date ? +r[1] : teks_(r[1]), h = k + 't', t = hafal[h] || (hafal[h] = tanggal_(r[1], tz)); if (!t || t < dari || t > sampai) return; if (baris.length >= MAKS) throw new Error('Pesanannya terlalu banyak. Persempit tanggalnya.');
    var o = r.map(function (x, i) { return ANGKA_MP.indexOf(i) < 0 ? teks_(x) : Number(x) || 0; }); o[1] = t; if (kr) o[JUDUL_MP.length] = r[JUDUL_MP.length] ? tanggal_(r[JUDUL_MP.length], tz) : ''; o.splice(14, 1); baris.push(o); // Total Netto dihitung di web
  });
}
/** Pesanan antara dua tanggal (yyyy-mm-dd), keduanya ikut. */
function muatPasar(dari, sampai, ringkas, baru) { jaga_(); // ringkas: tulisan yang berulang dikirim sekali di kamus, barisnya menyebut nomornya
  if (!sampai && /^\d{4}-\d{2}$/.test(dari)) { sampai = dari + '-31'; dari += '-01'; } // halaman lama yang belum dimuat ulang
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dari) || !/^\d{4}-\d{2}-\d{2}$/.test(sampai)) throw new Error('Tanggal belum benar.');
  var ss = fileLuar_('Sales Order'), blok = blokArsip_(baru), baris = [];
  if (blok && blok.b.some(function (x) { return x && x[0] <= sampai && x[1] >= dari; })) bacaMp_(fileLuar_('Arsip Marketplace'), dari, sampai, baris, blok);
  arsipBulan_(dari, sampai).forEach(function (a) { bacaMp_(fileLuar_(a.nama), dari, sampai, baris); });
  bacaMp_(ss, dari, sampai, baris);
  var peta = Object.keys(bacaPeta_(ss).p); if (!ringkas) return JSON.stringify({ baris: baris, peta: peta });
  var kolom = [2, 3, 5, 6, 7, 8, 15, 16, 17], K = kamus_(); baris.forEach(function (o) { kolom.forEach(function (i) { o[i] = K.no(o[i]); }); });
  return JSON.stringify({ baris: baris, peta: peta, kamus: K.isi, kolom: kolom });
}
/** Pesanan marketplace dari semua bulan yang barangnya belum keluar, atau baru keluar sebagian, untuk form Barang Keluar. */
function muatTungguPasar() { jaga_();
  var ss = fileLuar_('Sales Order'), sh = sheetMp_(ss), tz = ss.getSpreadsheetTimeZone(), n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1), satu = {}, hafal = {}, l = [], MAKS = 12000;
  if (!n) return JSON.stringify({ baris: [], lebih: false, alur: {} });
  bacaKeluar_(fileLuar_('Warehouse')).l.forEach(function (x) { if (x.status === 'Keluar' && x.jenis === 'Terjual' && pasar_(x.order)) satu[x.order] = 1; });
  var kunci = sh.getRange(AWAL, 1, n, 4).getValues(), tanda = sh.getRange(AWAL, JUDUL_MP.length, n, 1).getValues(), pilih = [];
  kunci.forEach(function (r, i) { var no = teks_(r[0]); if (no && TUNGGU_MP.indexOf(teks_(r[3])) >= 0 && (!teks_(tanda[i][0]) || satu[no])) pilih.push(i); });
  var lebih = pilih.length > MAKS; if (lebih) { pilih = pilih.slice(-MAKS); var p = teks_(kunci[pilih[0]][0]); while (pilih.length && teks_(kunci[pilih[0]][0]) === p) pilih.shift(); } // jangan memotong satu pesanan di tengah
  if (pilih.length) { var a = pilih[0], v = sh.getRange(AWAL + a, 1, pilih[pilih.length - 1] - a + 1, JUDUL_MP.length).getValues();
    pilih.forEach(function (i) { var r = v[i - a], k = r[1] instanceof Date ? +r[1] : teks_(r[1]), o = r.map(function (x, j) { return ANGKA_MP.indexOf(j) < 0 ? teks_(x) : Number(x) || 0; }); o[1] = hafal[k] || (hafal[k] = tanggal_(r[1], tz)); o.splice(14, 1); l.push(o); }); }
  var alur = {}; if (lewatSiap_('mp')) bacaAlur_(sheetAlur_(ss)).v.forEach(function (r) { if (r[9] !== 'Batal') alur[r[2]] = [r[0], r[9]]; });
  return JSON.stringify({ baris: l, lebih: lebih, alur: alur });
}
/** isi.baris: [nomor, tanggal, channel, status, sku, variasi, nama, qty, retur, harga, bruto, diskon, user, kota, prov, metode, resi]. Semua baris satu pesanan harus datang bersama. */
function simpanPasar(isi) { jaga_();
  return terkunci_(function () {
    var kirim = JSON.parse(isi), masuk = kirim.baris || [], ss = fileLuar_('Sales Order'), sh = sheetMp_(ss), tz = ss.getSpreadsheetTimeZone(), peta = bacaPeta_(ss).p, W = JUDUL_MP.length, produk = {}, order = {}, urut = [], letak = {}, a = 0, z = 0, hari = {}, tglBatal = {}, tglKirim = {};
    if (!masuk.length || masuk.length > 6000) throw new Error('Jumlah baris import belum benar.');
    semuaProduk_().produk.forEach(function (p) { produk[rapatKode_(p.kode)] = p; });
    masuk.forEach(function (r) {
      var no = teks_(r[0]), t = teks_(r[1]), sku = teks_(r[4]), m = peta[kunciSku_(sku, r[5], r[6])], p = !m && rapatKode_(sku) && produk[rapatKode_(sku)];
      if (!no || no.length > 60 || !/^\d{4}-\d{2}-\d{2}$/.test(t) || URUT_MP.indexOf(r[3]) < 0) throw new Error('Pesanan ' + no + ' belum benar.');
      for (var i = 7; i < 12; i++) if (typeof r[i] !== 'number' || !isFinite(r[i]) || Math.abs(r[i]) > 1e12) throw new Error('Angka di pesanan ' + no + ' belum benar.');
      if (!order[no]) { order[no] = []; urut.push(no); } if (/^\d{4}-\d{2}-\d{2}$/.test(teks_(r[17]))) tglBatal[no] = teks_(r[17]); if (/^\d{4}-\d{2}-\d{2}$/.test(teks_(r[18])) && teks_(r[18]) >= t) tglKirim[no] = teks_(r[18]);
      var x = function (i) { return teks_(r[i]).slice(0, 250); };
      order[no].push([no, t, x(2), r[3], x(4), x(5), x(6), m ? m.kode : p ? p.kode : '', m ? m.barang : p ? p.nama : '', r[7], r[8] || '', r[9], r[10], r[11] || '', r[10] - r[11], x(12), x(13), x(14), x(15), x(16), '']);
    });
    var n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1), hasil = { baru: 0, ubah: 0, sama: 0 }, tambah = [], ganti = {}, putus = [], balik = [], ar = arsipMp_(), sa = ar && sheetMp_(ar), na = sa ? Math.max(0, akhirKolom_(sa, 1) - AWAL + 1) : 0;
    (na ? sa.getRange(AWAL, 1, na, 1).getValues() : []).forEach(function (r) { var no = teks_(r[0]); if (order[no]) { delete order[no]; hasil.sama++; } }); // sudah ada di arsip
    urut = urut.filter(function (no) { return order[no]; });
    if (!kirim.buat && !kirim.ubah) sudahCair_(ss, order, urut, tz);
    jagaRapi_(); var olah = function (ss, sh, arsip) { // arsip: file bulanan, hanya pesanan yang sudah ada di sana yang diperbarui
    var tz = ss.getSpreadsheetTimeZone(), n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1), letak = {}, a = 0, z = 0, tambah = [], ganti = {}, hari = {};
    (n ? sh.getRange(AWAL, 1, n, 1).getValues() : []).forEach(function (r, i) { var no = teks_(r[0]); if (order[no]) { (letak[no] = letak[no] || []).push(i + 1); a = a || i + 1; z = i + 1; } });
    if (kirim.buat && (!arsip && hasil.sama || a)) throw new Error('Nomor pesanan ' + teks_(masuk[0][0]) + ' sudah ada.'); // dicatat sendiri, bukan import
    if (kirim.ubah && !a && !arsip) throw new Error('Pesanan ini sudah tidak bisa diubah. Muat ulang halaman.');
    var lama = a ? sh.getRange(AWAL + a - 1, 1, z - a + 1, W).getValues() : [], isiLama = function (b) { return lama[b - a].map(function (x, i) { return i === 1 ? tanggal_(x, tz) : ANGKA_MP.indexOf(i) < 0 ? teks_(x) : x === '' ? '' : Number(x) || 0; }); };
    urut.forEach(function (no) {
      var b = order[no], L = letak[no]; if (!L) { if (arsip) return; hasil.baru++; b.forEach(function (r) { tambah.push(r); }); return; }
      var S = L.map(isiLama); b.forEach(function (r) { r[20] = S[0][20]; if (!r[19] && !kirim.ubah) r[19] = S[0][19]; }); // nomor keluarnya tetap, dan resi yang sudah ada tidak terhapus oleh file yang belum ada resinya
      if (URUT_MP.indexOf(b[0][3]) < URUT_MP.indexOf(S[0][3]) || JSON.stringify(S) === JSON.stringify(b)) { hasil.sama++; return; } // file yang lebih lama tidak memundurkan status
      if (kirim.ubah && S[0][20]) throw new Error('Barang ' + no + ' sudah dicatat keluar di ' + S[0][20] + '. Batalkan ' + S[0][20] + ' dulu.');
      hasil.ubah++; if (b[0][3] === 'Batal') putus.push(no); var kb = perluRetur_(b, S, tglBatal[no]); if (kb) balik.push(kb); b.forEach(function (r, i) { if (i < L.length) ganti[L[i]] = r; else tambah.push(r); }); L.slice(b.length).forEach(function (x) { ganti[x] = null; });
    });
    var sel = function (r) { return r.map(function (x, i) { return i === 1 ? hari[x] || (hari[x] = Utilities.parseDate(x, tz, 'yyyy-MM-dd')) : ANGKA_MP.indexOf(i) < 0 ? aman_(x) : x; }); }, g = Object.keys(ganti).map(Number).sort(function (x, y) { return x - y; });
    // baris yang berubah ditulis dalam satu blok, karena menulis ribuan baris satu per satu terlalu lama
    if (g.length) { var blok = [], kosong = JUDUL_MP.map(function () { return ''; }); for (var i = g[0]; i <= g[g.length - 1]; i++) { var r = ganti[i] === undefined ? isiLama(i) : ganti[i]; blok.push(r && r[0] ? sel(r) : kosong); } capPeta_(sh, ganti, W); sh.getRange(AWAL + g[0] - 1, 1, blok.length, W).setValues(blok); }
    if (tambah.length) { siapkan_(sh, n + tambah.length); capPasar_(sh, n + 1, tambah); sh.getRange(AWAL + n, 1, tambah.length, W).setValues(tambah.map(sel)); }
    if (arsip) { Object.keys(letak).forEach(function (no) { delete order[no]; }); urut = urut.filter(function (no) { return order[no]; }); } };
    var TB = urut.map(function (no) { return order[no][0][1]; }).sort(); if (urut.length) arsipBulan_(TB[0], TB[TB.length - 1]).forEach(function (a) { if (!urut.length) return; var f = fileLuar_(a.nama); olah(f, sheetMp_(f), true); });
    if (urut.length) olah(ss, sh, false);
    tulisKirim_(ss, sh, tglKirim, tz);
    if (urut.some(function (no) { return order[no][0][2] === 'Website'; })) { SpreadsheetApp.flush(); pisahOngkir_(ss); }
    if (putus.length) alurBatal_(ss, putus);
    if (balik.length) hasil.retur = catatBatal_(balik).length;
    if (hasil.ubah) versiMp_(1); // pesanan baru belum punya nomor keluar, jadi ringkasannya tetap sama
    if (hasil.baru + hasil.ubah) catat_('Pesanan Marketplace', [kirim.buat ? 'Tambah ' + teks_(masuk[0][0]) : kirim.ubah ? 'Ubah ' + teks_(masuk[0][0]) : 'Import ' + hasil.baru + ' pesanan baru, ' + hasil.ubah + ' diperbarui']);
    SpreadsheetApp.flush();
    return JSON.stringify(hasil);
  });
}

// ========== Resi yang discan sebelum pesanannya diimport ==========
// Resi yang belum dikenal didata dulu di sheet Scan Resi. Stok dan penjualan belum berubah. Setelah pesanannya diimport, resinya cocok dengan sendirinya dan
// barang keluarnya dicatat dari web memakai tanggal scan. Baris tidak pernah dihapus, hanya statusnya yang berubah: Menunggu, Dicatat, Dihapus.
var TITIP = 'Scan Resi', JUDUL_TITIP = ['No Resi', 'Tanggal Keluar', 'Waktu Scan', 'Dipindai Oleh', 'Gudang', 'Status', 'Nomor Pesanan', 'Nomor Keluar'], MAKS_TITIP = 5000;
function sheetTitip_(ss, buat) {
  if (ss.getSheetByName(TITIP)) return sheetBerjudul_(ss, TITIP, JUDUL_TITIP, 'Penjualan'); if (!buat) return null;
  var sh = ss.insertSheet(TITIP); sh.getRange(1, 1).setValue('Scan Resi'); sh.getRange(2, 1).setValue('Diisi dari ERP: resi yang discan sebelum pesanannya diimport. Jangan mengurutkan ulang barisnya.');
  sh.getRange(3, 1, 1, JUDUL_TITIP.length).setValues([JUDUL_TITIP]); sh.setFrozenRows(3); return sh;
}
function bacaTitip_(sh, tz) { // hanya yang masih menunggu. b: baris di sheet
  var n = sh ? Math.max(0, akhirKolom_(sh, 1) - AWAL + 1) : 0, dari = Math.max(0, n - MAKS_TITIP), l = [];
  (n ? sh.getRange(AWAL + dari, 1, n - dari, JUDUL_TITIP.length).getValues() : []).forEach(function (r, i) { if (teks_(r[0]) && teks_(r[5]) === 'Menunggu') l.push({ b: AWAL + dari + i, r: teks_(r[0]), t: tanggal_(r[1], tz), w: teks_(r[2]), o: teks_(r[3]), g: teks_(r[4]) ? kodeGd_(r[4]) : '' }); });
  return { l: l, n: n };
}
/** Pesanan untuk setiap resi (atau nomor pesanan) di daftar: {resi: [[nomor, channel, status, nomor keluar]]}. Satu resi bisa berisi beberapa pesanan. */
function cocokTitip_(ss, daftar) {
  var mau = {}, sudah = {}, sh = sheetMp_(ss), n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1); daftar.forEach(function (r) { mau[rapatKode_(r)] = []; }); if (!n || !daftar.length) return mau;
  var a = sh.getRange(AWAL, 1, n, 4).getValues(), z = sh.getRange(AWAL, 20, n, 2).getValues();
  a.forEach(function (r, i) { var no = teks_(r[0]); if (!no) return; [rapatKode_(z[i][0]), rapatKode_(no)].forEach(function (k) { if (k && mau[k] && !sudah[k + '|' + no]) { sudah[k + '|' + no] = 1; mau[k].push([no, teks_(r[2]), teks_(r[3]), teks_(z[i][1])]); } }); });
  return mau;
}
function statusTitip_(sh, ubah) { ubah.forEach(function (x) { sh.getRange(x.b, 6, 1, 3).setValues([[x.s, aman_(x.no || ''), aman_(x.k || '')]]); }); }
function muatTitipResi() { jaga_();
  var ss = fileLuar_('Sales Order'), sh = sheetTitip_(ss), T = bacaTitip_(sh, ss.getSpreadsheetTimeZone()), C = cocokTitip_(ss, T.l.map(function (x) { return x.r; })), selesai = [];
  var l = T.l.filter(function (x) { x.p = C[rapatKode_(x.r)]; if (!x.p.length || !x.p.every(function (p) { return p[3]; })) return true; selesai.push({ b: x.b, s: 'Dicatat', no: x.p.map(function (p) { return p[0]; }).join(', '), k: x.p[0][3] }); return false; });
  if (selesai.length) try { terkunci_(function () { statusTitip_(sh, selesai.slice(0, 300)); }); } catch (e) {} // sedang ada yang menyimpan: ditandai saat dibuka berikutnya
  l.forEach(function (x) { delete x.b; }); return JSON.stringify({ l: l });
}
/** isi: {tambah: [{r, t}], gd, hapus: [resi]}. Mengembalikan {gagal: {resi: alasan}}. */
function simpanTitipResi(isi) { jaga_();
  return terkunci_(function () {
    var u = JSON.parse(isi), ss = fileLuar_('Sales Order'), tz = ss.getSpreadsheetTimeZone(), sh = sheetTitip_(ss, true), T = bacaTitip_(sh, tz), ada = {}, gagal = {}, baru = [], jam = Utilities.formatDate(new Date(), tz, 'dd/MM/yyyy HH:mm'), oleh = SESI_.nama || SESI_.u, tb = u.tambah || [], hp = u.hapus || [];
    if (tb.length + hp.length > 500) throw new Error('Terlalu banyak resi sekaligus.'); T.l.forEach(function (x) { ada[rapatKode_(x.r)] = x; });
    if (hp.length) { statusTitip_(sh, hp.map(function (r) { return ada[rapatKode_(r)]; }).filter(Boolean).map(function (x) { return { b: x.b, s: 'Dihapus' }; })); catat_(TITIP, ['Hapus ' + hp.length + ' resi: ' + hp.slice(0, 5).join(', ')]); }
    if (tb.length) {
      var gd = pakaiGd_(u.gd), C = cocokTitip_(ss, tb.map(function (x) { return teks_(x.r); }));
      tb.forEach(function (x) { var r = teks_(x.r), k = rapatKode_(r), t = teks_(x.t), p = C[k] || [];
        if (k.length < 6 || r.length > 60) { gagal[r] = 'Nomor resi tidak benar.'; return; } if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) throw new Error('Isi tanggal keluar.'); cekHari_(t, tz, 'keluar');
        if (ada[k]) { gagal[r] = 'Sudah didata pada ' + ada[k].w + '.'; return; }
        if (p.length && p.every(function (y) { return y[3]; })) { gagal[r] = 'Pesanan ' + p[0][0] + ' sudah dicatat keluar di ' + p[0][3] + '.'; return; }
        var b = p.filter(function (y) { return !y[3] && TUNGGU_MP.indexOf(y[2]) < 0; })[0]; if (b) { gagal[r] = 'Pesanan ' + b[0] + ' berstatus ' + b[2] + '. Jangan dikirim dulu.'; return; }
        ada[k] = { w: jam }; baru.push([aman_(r), Utilities.parseDate(t, tz, 'yyyy-MM-dd'), aman_(jam), aman_(oleh), banyakGd_() ? tulisGd_(gd) : '', 'Menunggu', '', '']); });
      if (baru.length) { siapkan_(sh, T.n + baru.length); sh.getRange(AWAL + T.n, 1, baru.length, JUDUL_TITIP.length).setValues(baru); catat_(TITIP, ['Scan ' + baru.length + ' resi, menunggu pesanan']); }
    }
    SpreadsheetApp.flush(); return JSON.stringify({ gagal: gagal });
  });
}

// ========== Pesanan batal yang barangnya belum kembali ==========
// Pesanan marketplace berstatus Batal yang sudah punya nomor keluar. Barang yang kembali dicatat sebagai retur biasa (alasannya diawali "Pesanan batal [nomor]"), jadi daftarnya dihitung di web.
// Sheet Batal Ditutup: pesanan yang dikeluarkan dari daftar tunggu tanpa retur. Baris terakhir setiap pesanan yang berlaku.
var BTUTUP = 'Batal Ditutup', JUDUL_BT = ['Nomor Pesanan', 'Waktu', 'Keterangan', 'Dicatat Oleh', 'Status'];
function sheetBt_(ss, buat) {
  if (ss.getSheetByName(BTUTUP)) return sheetBerjudul_(ss, BTUTUP, JUDUL_BT, 'Penjualan'); if (!buat) return null;
  var sh = ss.insertSheet(BTUTUP); sh.getRange(1, 1).setValue('Batal Ditutup'); sh.getRange(2, 1).setValue('Diisi dari ERP: pesanan batal yang ditutup tanpa retur barang.');
  sh.getRange(3, 1, 1, JUDUL_BT.length).setValues([JUDUL_BT]); sh.setFrozenRows(3); return sh;
}
function muatBatalPasar() { jaga_();
  var ss = fileLuar_('Sales Order'), sh = sheetMp_(ss), tz = ss.getSpreadsheetTimeZone(), n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1), W = JUDUL_MP.length, hafal = {}, l = [], tutup = {}, a = 0, z = 0, pilih = {};
  var st = n ? sh.getRange(AWAL, 4, n, 1).getValues() : [], kl = n ? sh.getRange(AWAL, W, n, 1).getValues() : [];
  st.forEach(function (r, i) { var k = teks_(kl[i][0]); if (teks_(r[0]) === 'Batal' && k && k.indexOf('SP-') !== 0) { pilih[i] = 1; if (!a) a = i + 1; z = i + 1; } }); // SP-: rekap lama, tanpa rincian barang
  (a ? sh.getRange(AWAL + a - 1, 1, z - a + 1, W).getValues() : []).forEach(function (r, j) { if (!pilih[a - 1 + j]) return;
    var k = r[1] instanceof Date ? +r[1] : teks_(r[1]), o = r.map(function (x, i) { return ANGKA_MP.indexOf(i) < 0 ? teks_(x) : Number(x) || 0; }); o[1] = hafal[k] || (hafal[k] = tanggal_(r[1], tz)); o.splice(14, 1); l.push(o); });
  var bt = sheetBt_(ss), m = bt ? Math.max(0, akhirKolom_(bt, 1) - AWAL + 1) : 0;
  (m ? bt.getRange(AWAL, 1, m, JUDUL_BT.length).getValues() : []).forEach(function (r) { if (teks_(r[4]) === 'Ditutup') tutup[teks_(r[0])] = [teks_(r[1]), teks_(r[2]), teks_(r[3])]; else delete tutup[teks_(r[0])]; });
  return JSON.stringify({ baris: l, tutup: tutup });
}
/** Nomor pesanan atau resi dari menu Retur Barang. isi: {no: [...]} mengembalikan resinya saja, {no: [satu], rinci: true} mengembalikan baris pesanannya. */
function muatPesananRetur(isi) { jaga_();
  var u = JSON.parse(isi), mau = {}, sisa = 0, resi = {}, baris = [], W = JUDUL_MP.length; (u.no || []).slice(0, 6000).forEach(function (k) { k = rapatKode_(k); if (k && !mau[k]) { mau[k] = 1; sisa++; } });
  ['Sales Order'].concat(arsipBulan_().map(function (a) { return a.nama; }).reverse(), 'Arsip Marketplace').forEach(function (nf) {
    if (!sisa || nf === 'Arsip Marketplace' && !arsipMp_()) return; var ss = fileLuar_(nf); var sh = sheetMp_(ss), tz = ss.getSpreadsheetTimeZone(), n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1); if (!n) return;
    var a, z, dapat = {}, geser = 0, cari = u.rinci && teks_(u.no[0]);
    if (cari) { // satu pesanan: dicari langsung di sheetnya, jauh lebih cepat daripada membaca semua baris. Kalau tidak ketemu persis, baru dibaca semuanya
      var s = [1, 20].reduce(function (s, k) { return s.length ? s : sh.getRange(AWAL, k, n, 1).createTextFinder(cari).matchEntireCell(true).findAll().map(function (x) { return x.getRow(); }); }, []).sort(function (x, y) { return x - y; });
      if (s.length && s[s.length - 1] - s[0] < 3000) { geser = s[0] - AWAL; var q = s[s.length - 1] - s[0] + 1; a = sh.getRange(s[0], 1, q, 1).getValues(); z = sh.getRange(s[0], 20, q, 1).getValues(); }
    }
    if (!a) { a = sh.getRange(AWAL, 1, n, 1).getValues(); z = sh.getRange(AWAL, 20, n, 1).getValues(); }
    a.forEach(function (r, i) { i += geser;
      var no = teks_(r[0]), rs = teks_(z[i - geser][0]), k = rapatKode_(no), j = rapatKode_(rs); if (!no) return; if (mau[k] === 1) k = k; else if (u.rinci && j && mau[j] === 1) k = j; else return;
      dapat[k] = 1; if (!resi[no]) resi[no] = rs; if (!u.rinci || baris.length >= 200) return;
      var o = sh.getRange(AWAL + i, 1, 1, W).getValues()[0], tg = tanggal_(o[1], tz); o = o.map(function (x, i) { return ANGKA_MP.indexOf(i) < 0 ? teks_(x) : Number(x) || 0; }); o[1] = tg; o.splice(14, 1); baris.push(o);
    });
    Object.keys(dapat).forEach(function (k) { delete mau[k]; sisa--; });
  });
  return JSON.stringify({ resi: resi, baris: baris });
}
/** isi: {nomor, ket} untuk menutup, atau {nomor, buka: true} */
function simpanBatalPasar(isi) { jaga_();
  return terkunci_(function () {
    var u = JSON.parse(isi), no = teks_(u.nomor), ket = teks_(u.ket).slice(0, 250), ss = fileLuar_('Sales Order'), sh = sheetBt_(ss, true), n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1), jam = Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'dd/MM/yyyy HH:mm'), oleh = SESI_.nama || SESI_.u;
    if (!no || no.length > 60 || !u.buka && !ket) throw new Error('Isi keterangan.');
    siapkan_(sh, n + 1); sh.getRange(AWAL + n, 1, 1, JUDUL_BT.length).setValues([[aman_(no), aman_(jam), aman_(ket), aman_(oleh), u.buka ? 'Dibuka' : 'Ditutup']]);
    catat_('Batal Belum Retur', [(u.buka ? 'Buka lagi ' : 'Tutup tanpa retur ') + no + (ket ? ': ' + ket : '')]); SpreadsheetApp.flush(); return JSON.stringify({ tutup: u.buka ? null : [jam, ket, oleh] });
  });
}

/** Barang yang harus diretur karena pesanannya baru menjadi Batal, atau Qty Retur-nya bertambah. Hanya pesanan yang barangnya sudah dicatat keluar: yang belum keluar memang belum menjadi penjualan. b: baris baru, S: baris lama */
function perluRetur_(b, S, tanggal) {
  var sp = S[0][20], btl = b[0][3] === 'Batal', g = {}, l; if (!sp || sp.indexOf('SP-') === 0) return null;
  b.forEach(function (r) { var o = g[r[7]] = g[r[7]] || { kode: r[7], qty: 0, dari: 0, t: 0 }; o.qty += btl ? r[9] : Math.min(r[9], Number(r[10]) || 0); o.dari += r[9]; o.t += r[14]; });
  S.forEach(function (r) { if (g[r[7]]) g[r[7]].qty -= S[0][3] === 'Batal' ? r[9] : Number(r[10]) || 0; });
  l = Object.keys(g).map(function (k) { return g[k]; }).filter(function (o) { return o.kode && o.qty > 0; });
  return l.length ? { no: b[0][0], sp: sp, batal: btl, tanggal: tanggal || '', barang: l } : null;
}
/** Mencatat retur berstatus Belum Kembali untuk pesanan-pesanan itu. Pesanan yang sudah punya retur (nomornya tertulis di Alasan) atau sudah ditutup dilewati. */
function catatBatal_(daftar) {
  var ss = fileLuar_('Warehouse'), R = bacaRetur_(ss), K = bacaKeluar_(ss).l, sp = {}, satu = {}, ada = {}, mat = null, bt = sheetBt_(fileLuar_('Sales Order')), m = bt ? Math.max(0, akhirKolom_(bt, 1) - AWAL + 1) : 0, tutup = {}, tulis = {}, jadi = [], kini = Utilities.formatDate(new Date(), R.tz, 'yyyy-MM-dd'), hari = function (t) { return Utilities.parseDate(t, R.tz, 'yyyy-MM-dd'); };
  (m ? bt.getRange(AWAL, 1, m, JUDUL_BT.length).getValues() : []).forEach(function (r) { tutup['k' + teks_(r[0])] = teks_(r[4]) === 'Ditutup'; });
  R.l.forEach(function (x) { if (x.status !== 'Batal' && x.jenis === 'Penjualan') x.alasan.split(/[^A-Za-z0-9]+/).forEach(function (k) { ada['k' + k] = 1; }); });
  K.forEach(function (x) { if (x.status === 'Keluar' && x.jenis === 'Terjual') { sp[x.nomor] = x; (satu['k' + x.order] = satu['k' + x.order] || []).push(x); } });
  daftar.forEach(function (u) {
    if (!u.lagi && (ada['k' + u.no] || tutup['k' + u.no])) return; var X = satu['k' + u.no] || (sp[u.sp] ? [sp[u.sp]] : []), butuh = {}; if (!X.length) return;
    u.barang.forEach(function (b) { if (!mat) mat = petaMaterial_(); var kv = mat[b.kode] && mat[b.kode].kv || 1; butuh[b.kode] = { q: tiga_(b.qty * kv), dari: tiga_(b.dari * kv), t: b.t }; });
    X.forEach(function (k) {
      var c = { tanggal: u.tanggal && u.tanggal <= kini ? u.tanggal : kini, jenis: 'Penjualan', asal: k.nomor, order: k.order, pihak: k.tujuan, alasan: (u.batal ? 'Pesanan batal [' : 'Pesanan diretur [') + u.no + ']', status: 'Belum Kembali', gd: k.gd, barang: [], baris: [] };
      if (c.tanggal < k.tanggal) c.tanggal = k.tanggal; if (terkunciP_(c.tanggal)) c.tanggal = besok_(bacaKunci_().t);
      // penjualan yang masih bisa dikoreksi dihitung per barang di seluruh nomor keluar itu, karena harga setiap pesanan bisa berbeda dari rata-ratanya
      var T = {}; k.barang.forEach(function (o) { var x = T[o.kode] = T[o.kode] || { q: 0, rj: 0, rp: 0 }; x.q = tiga_(x.q + o.qty); x.rj += o.jb - o.jd; x.rp += o.jp; }); R.l.forEach(function (r) { if (r.status !== 'Batal' && r.asal === k.nomor) r.barang.forEach(function (y) { var x = T[y.kode]; if (x) { x.q = tiga_(x.q - y.qty); x.rj -= y.rj; x.rp -= y.rp; } }); });
      k.barang.forEach(function (o) {
        var n = butuh[o.kode], x = T[o.kode]; if (!n || !(n.q > 0)) return; var q = o.qty, nl = o.nilai;
        R.l.forEach(function (r) { if (r.status !== 'Batal' && r.asal === k.nomor) r.barang.forEach(function (y) { if (y.kode === o.kode && y.por === o.por) { q = tiga_(q - y.qty); nl -= y.nilai; } }); });
        var a = Math.min(n.q, q); if (!(a > 0)) return; var t = Math.round(n.t * a / n.dari), b = { kode: o.kode, nama: o.nama, por: o.por, qty: a, satuan: o.satuan, nilai: ambilNilai_(nl, q, a), ppn: 0, debit: o.kredit, kredit: o.debit };
        if (a >= x.q || t > x.rj + x.rp) { b.rj = Math.max(0, x.rj); b.rp = Math.max(0, x.rp); } else { b.rp = x.rp > 0 ? Math.min(x.rp, t - Math.round(t * 100 / 111)) : 0; b.rj = t - b.rp; } x.q = tiga_(x.q - a); x.rj -= b.rj; x.rp -= b.rp;
        n.q = tiga_(n.q - a); c.barang.push(b);
      });
      if (!c.barang.length) return; c.nomor = nomorUrut_('RT', c.tanggal, '', R.l); c.barang.forEach(function (b) { c.baris.push(++R.akhir); tulis[R.akhir] = barisGd_(barisRet_(c, b, hari), c); }); R.l.push(c); jadi.push(c.nomor + ' (' + u.no + ')');
    });
  });
  if (jadi.length) { siapkan_(R.sh, R.akhir); tulisPeta_(R.sh, tulis, JUDUL_RET.length + (banyakGd_() ? 1 : 0)); catat_('Batal Belum Retur', [jadi.length + ' retur dicatat, barangnya belum kembali: ' + jadi.slice(0, 40).join(', ') + (jadi.length > 40 ? ', dan lainnya' : '')]); }
  return jadi;
}
/** isi: {pesanan, aksi}. terima {tanggal, barang: {kode: qty}, gd, catatan}, hilang {ket}, buka (dari Hilang), urung (penerimaannya dibatalkan). aksi susul {daftar: [nomor pesanan]}: mencatat retur untuk pesanan batal yang belum punya retur. */
// dus dari barang yang kembali: yang masih baik masuk stok lagi, yang rusak menjadi kerugian packaging (status Hilang, stok tidak bertambah). Diambil dari catatan kemasan terakhir yang masih bisa diretur
function returKemas_(ss, R, x, t, rusak, simpan) {
  var n = x.barang.reduce(function (a, b) { return tiga_(a + b.qty); }, 0), P = bacaKeluar_(ss).l.filter(function (y) { return kemasHari_(y) && y.tanggal <= t; }).sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : a.tanggal > b.tanggal ? -1 : 0; }), buat = {};
  KEMASAN.kode.forEach(function (k) {
    var r = Math.min(n, rusak[k] || 0); rusak[k] = tiga_((rusak[k] || 0) - r);
    [[tiga_(n - r), 'Selesai'], [r, 'Hilang']].forEach(function (j) { var s = j[0]; P.forEach(function (y) { y.barang.slice().reverse().forEach(function (b) {
      if (!(s > 0) || b.kode !== k) return; var q = b.qty, nl = b.nilai; R.l.concat(Object.keys(buat).map(function (i) { return buat[i]; })).forEach(function (z) { if (z.status !== 'Batal' && z.asal === y.nomor) z.barang.forEach(function (c) { if (c.kode === k && c.por === b.por) { q = tiga_(q - c.qty); nl -= c.nilai; } }); });
      var a = Math.min(s, q); if (!(a > 0)) return; s = tiga_(s - a); var i = y.nomor + j[1], c = buat[i] = buat[i] || { tanggal: t, jenis: 'Produksi', asal: y.nomor, order: KEMAS, pihak: y.tujuan, alasan: 'Dus dari ' + x.nomor + (j[1] === 'Hilang' ? ', rusak' : ', masih baik'), status: j[1], gd: y.gd, barang: [], baris: [] };
      c.barang.push({ kode: k, nama: b.nama, por: b.por, qty: a, satuan: b.satuan, nilai: ambilNilai_(nl, q, a), ppn: 0, debit: j[1] === 'Hilang' ? KEMASAN.rusak : b.kredit, kredit: b.debit, rj: 0, rp: 0 });
    }); }); });
  });
  Object.keys(buat).forEach(function (i) { var c = buat[i]; c.nomor = nomorUrut_('RT', c.tanggal, '', R.l); R.l.push(c); simpan(c); });
}
function rusakKemas_(dus) { var r = {}; KEMASAN.kode.forEach(function (k) { var q = dus[k]; if (typeof q !== 'number' || !isFinite(q) || q < 0) throw new Error('Keadaan dusnya belum benar.'); r[k] = tiga_(q); }); return r; }
function onlineKemas_(x) { return x.jenis === 'Terjual' && pasar_(x.order) && x.tujuan !== 'Offline'; }
function dusRetur_(R, x, batal) { return R.l.filter(function (r) { return r.order === KEMAS && (r.status === 'Batal') === batal && r.alasan.indexOf('Dus dari ' + x.nomor + ',') === 0; }); }
function batalDus_(R, x, S, simpan) { // S: stok per barang masuk sebelum dibatalkan
  dusRetur_(R, x, false).forEach(function (r) { if (r.status === 'Selesai') r.barang.forEach(function (b) { var o = S[b.por + '|' + b.kode]; if (!o || o.sg < b.qty) throw new Error(b.nama + ' dari retur ini sudah dipakai lagi, jadi ' + x.nomor + ' tidak bisa dibatalkan.'); }); r.status = 'Batal'; r.barang.forEach(function (b) { b.debit = b.kredit = ''; }); simpan(r); });
}
function aktifDus_(R, x, KL, simpan) { // retur yang dibatalkan diaktifkan lagi: dusnya ikut, dengan keadaan yang sama
  dusRetur_(R, x, true).forEach(function (r) {
    var y = KL.filter(function (y) { return y.nomor === r.asal && kemasHari_(y); })[0], rusak = /, rusak$/.test(r.alasan); if (!y) throw new Error(r.asal + ' tidak ditemukan atau sudah dibatalkan. Muat ulang halaman.');
    r.barang.forEach(function (b) {
      var o = y.barang.filter(function (c) { return c.kode === b.kode && c.por === b.por; })[0], q = o ? o.qty : 0, n = o ? o.nilai : 0; R.l.forEach(function (z) { if (z !== r && z.status !== 'Batal' && z.asal === r.asal) z.barang.forEach(function (c) { if (c.kode === b.kode && c.por === b.por) { q = tiga_(q - c.qty); n -= c.nilai; } }); });
      if (b.qty > q) throw new Error(b.nama + ' yang bisa diretur dari ' + r.asal + ' hanya ' + q + '. Buat retur baru.'); b.nilai = ambilNilai_(n, q, b.qty); b.debit = rusak ? KEMASAN.rusak : o.kredit; b.kredit = o.debit;
    });
    r.status = rusak ? 'Hilang' : 'Selesai'; simpan(r);
  });
}
function simpanReturBatal(isi) { jaga_();
  return terkunci_(function () {
    var u = JSON.parse(isi), no = teks_(u.pesanan), ss = fileLuar_('Warehouse');
    if (u.aksi === 'terima' && u.diretur) { // dari menu Retur Barang: pesanannya tidak berstatus batal, jadi returnya dibuat di sini sebanyak yang kembali saja
      var br = JSON.parse(muatPesananRetur(JSON.stringify({ no: [no], rinci: true }))).baris.filter(function (r) { return r[0] === no; }), M = petaMaterial_(), B = {}, sudah = {}; if (!br.length || !br[0][19]) throw new Error('Pesanan ' + no + ' tidak ditemukan, atau belum dicatat keluar.');
      bacaRetur_(ss).l.forEach(function (x) { if (x.status === 'Batal' || x.jenis !== 'Penjualan' || x.alasan.indexOf('[' + no + ']') < 0) return; if (x.status === 'Belum Kembali') throw new Error('Pesanan ' + no + ' sudah ditunggu di Batal Belum Retur. Muat ulang halaman.'); x.barang.forEach(function (b) { sudah[b.kode] = tiga_((sudah[b.kode] || 0) + b.qty); }); });
      br.forEach(function (r) { if (!r[7]) return; var o = B[r[7]] = B[r[7]] || { kode: r[7], qty: 0, dari: 0, t: 0 }; o.dari += r[9]; o.t += r[12] - r[13]; });
      Object.keys(u.barang || {}).forEach(function (k) { var q = u.barang[k], o = B[k], kv = M[k] && M[k].kv || 1; if (!q) return; if (typeof q !== 'number' || !isFinite(q) || q < 0) throw new Error('Jumlah ' + k + ' belum benar.'); if (!o || tiga_(q + (sudah[k] || 0)) > tiga_(o.dari * kv)) throw new Error(k + ' yang bisa diretur dari pesanan ini lebih sedikit dari itu. Muat ulang halaman.'); o.qty = q / kv; });
      catatBatal_([{ no: no, sp: br[0][19], batal: false, lagi: true, tanggal: teks_(u.tanggal), barang: Object.keys(B).map(function (k) { return B[k]; }).filter(function (b) { return b.qty > 0; }) }]); SpreadsheetApp.flush();
    } else if (u.aksi === 'susul' || u.aksi === 'terima' || u.aksi === 'hilang') {
      var mau = {}, g = {}, urut = []; (u.daftar || [no]).slice(0, 2000).forEach(function (k) { mau[teks_(k)] = 1; });
      JSON.parse(muatBatalPasar()).baris.forEach(function (r) { if (!mau[r[0]]) return; if (!g[r[0]]) { g[r[0]] = { no: r[0], sp: r[19], batal: true, tanggal: u.aksi === 'susul' ? '' : teks_(u.tanggal), barang: {} }; urut.push(r[0]); } var o = g[r[0]].barang[r[7]] = g[r[0]].barang[r[7]] || { kode: r[7], qty: 0, dari: 0, t: 0 }; o.qty += r[9]; o.dari += r[9]; o.t += r[12] - r[13]; });
      var j = catatBatal_(urut.map(function (k) { var x = g[k]; x.barang = Object.keys(x.barang).map(function (y) { return x.barang[y]; }).filter(function (b) { return b.kode; }); return x; })); if (u.aksi === 'susul') { SpreadsheetApp.flush(); return JSON.stringify({ jumlah: j.length }); }
    }
    if (!no) throw new Error('Nomor pesanan kosong.'); NILAI_ = {};
    var R = bacaRetur_(ss), hari = function (t) { return Utilities.parseDate(t, R.tz, 'yyyy-MM-dd'); }, dasar = { terima: 'Belum Kembali', hilang: 'Belum Kembali', buka: 'Hilang', urung: 'Selesai' }[u.aksi], tulis = {}, ubah = 0, polos = function (a) { return a.replace(KEMBALI, '').replace(/^(Pesanan \w+ \[[^\]]+\]).*$/, '$1'); };
    if (!dasar) throw new Error('Perintah belum benar.');
    var L = R.l.filter(function (x) { return x.jenis === 'Penjualan' && x.status === dasar && (u.aksi !== 'urung' || x.tk) && (u.aksi !== 'urung' || !u.nomor || x.nomor === u.nomor) && x.alasan.indexOf('[' + no + ']') >= 0; }); if (!L.length) throw new Error('Retur pesanan ' + no + ' tidak ditemukan, atau statusnya sudah berubah. Muat ulang halaman.');
    var simpan = function (x) { ubah++; while (x.baris.length < x.barang.length) x.baris.push(++R.akhir); x.barang.forEach(function (b, i) { tulis[x.baris[i]] = barisGd_(barisRet_(x, b, hari), x); }); };
    if (u.aksi === 'terima') {
      var t = teks_(u.tanggal), sisa = {}, total = 0, rusak = {}; if (KEMASAN && u.dus) rusak = rusakKemas_(u.dus); if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) throw new Error('Isi tanggal kembali.'); cekHari_(t, R.tz, 'retur'); var gd = pakaiGd_(u.gd);
      Object.keys(u.barang || {}).forEach(function (k) { var q = u.barang[k]; if (typeof q !== 'number' || !isFinite(q) || q < 0) throw new Error('Jumlah ' + k + ' belum benar.'); sisa[k] = tiga_(q); total += q; }); if (!(total > 0)) throw new Error('Isi jumlah barang yang kembali.');
      L.forEach(function (x) {
        if (t < x.tanggal && bacaKeluar_(ss).l.some(function (k) { return k.nomor === x.asal && t < k.tanggal; })) throw new Error('Tanggal kembali tidak boleh sebelum tanggal keluar.');
        var masuk = [], tinggal = [];
        x.barang.forEach(function (b) {
          var a = Math.min(b.qty, sisa[b.kode] || 0); sisa[b.kode] = tiga_((sisa[b.kode] || 0) - a); if (!(a > 0)) { tinggal.push(b); return; } if (a >= b.qty) { masuk.push(b); return; }
          var c = {}, e = {}; Object.keys(b).forEach(function (k) { c[k] = e[k] = b[k]; }); c.qty = a; e.qty = tiga_(b.qty - a); ['nilai', 'rj', 'rp'].forEach(function (k) { c[k] = ambilNilai_(b[k], b.qty, a); e[k] = b[k] - c[k]; }); masuk.push(c); tinggal.push(e);
        });
        if (!masuk.length) return; var asli = x.alasan, n = x.baris.length;
        x.barang = masuk; x.status = 'Selesai'; x.gd = gd; x.alasan = polos(asli) + (u.diretur ? '' : ', kembali ' + balikTgl_(t)) + (teks_(u.catatan) ? '. ' + teks_(u.catatan).slice(0, 300) : '');
        for (var i = masuk.length; i < n; i++) tulis[x.baris[i]] = null; x.baris = x.baris.slice(0, masuk.length); simpan(x);
        if (KEMASAN && u.dus) returKemas_(ss, R, x, t, rusak, simpan);
        if (tinggal.length) { var y = { tanggal: x.tanggal, jenis: x.jenis, asal: x.asal, order: x.order, pihak: x.pihak, alasan: polos(asli), status: 'Belum Kembali', gd: undefined, barang: tinggal, baris: [] }; y.nomor = nomorUrut_('RT', y.tanggal, '', R.l); R.l.push(y); simpan(y); }
      });
      Object.keys(sisa).forEach(function (k) { if (sisa[k] > 0) throw new Error(k + ' yang belum kembali lebih sedikit dari itu. Muat ulang halaman.'); });
    } else {
      if (u.aksi === 'hilang' && !teks_(u.ket)) throw new Error('Isi keterangan.'); L.forEach(function (x) { kunciP_(u.aksi === 'urung' ? x.tk || x.tanggal : x.tanggal, x.nomor); });
      if (u.aksi === 'urung') { var K = { masuk: bacaMasuk_(ss).l, keluar: bacaKeluar_(ss), retur: R, pindah: banyakGd_() ? bacaPindah_(ss).l : [] }; L.forEach(function (x) { izinGd_(x.gd); var S = lotGd_(K, x.gd); x.barang.forEach(function (b) { var o = S[b.por + '|' + b.kode]; if (!o || o.sg < b.qty) throw new Error(b.nama + ' dari retur ini sudah keluar lagi, jadi penerimaannya tidak bisa dibatalkan.'); });
        if (KEMASAN) batalDus_(R, x, S, function (r) { simpan(r); ubah--; }); }); }
      L.forEach(function (x) { x.status = u.aksi === 'hilang' ? 'Hilang' : 'Belum Kembali'; x.alasan = polos(x.alasan) + (u.aksi === 'hilang' ? '. ' + teks_(u.ket).slice(0, 250) : ''); simpan(x); });
    }
    siapkan_(R.sh, R.akhir); tulisPeta_(R.sh, tulis, JUDUL_RET.length + (banyakGd_() ? 1 : 0));
    catat_('Batal Belum Retur', [no + ' ' + { terima: 'barang kembali ' + balikTgl_(teks_(u.tanggal) || '0000-00-00'), hilang: 'barang tidak kembali: ' + teks_(u.ket), buka: 'dibuka lagi', urung: 'penerimaan dibatalkan' }[u.aksi]]); SpreadsheetApp.flush(); return JSON.stringify({ jumlah: ubah });
  });
}

// ========== Alur pesanan marketplace: kode penyiapan, gudang, packing ==========
// Satu kali upload pesanan marketplace, atau beberapa pesanan Non Marketplace, menjadi satu kode (AMB-tahun bulan tanggal-urutan). Sheet Penyiapan Pesanan di file Penjualan, satu baris satu barang.
// Tahap setiap pesanan: Penjualan (menunggu ditandatangani dan disetujui penjualan) -> Gudang (sedang disiapkan) -> Siap (disetujui gudang) -> Packing (diterima packing) -> Dikemas (selesai packing, dikonfirmasi atau resinya discan) -> Keluar (resinya discan). Batal: dilepas dari kodenya.
var ALUR = 'Penyiapan Pesanan', JUDUL_ALUR = ['Kode', 'Waktu Upload', 'Nomor Pesanan', 'Channel', 'SKU / Variasi', 'Kode Produk', 'Nama Barang', 'Qty', 'Ada', 'Tahap', 'Disiapkan Gudang', 'Waktu Gudang', 'Diterima Packing', 'Waktu Packing', 'Nomor Keluar', 'Dibuat Oleh', 'Nama File', 'Disetujui Penjualan', 'Waktu Penjualan', 'Selesai Packing', 'Waktu Selesai Packing'], MAKS_ALUR = 40000;
function sheetAlur_(ss, buat) {
  var ada = ss.getSheetByName(ALUR), W = JUDUL_ALUR.length; if (!ada && !buat) return null;
  if (ada) { // sheet lama belum punya kolom persetujuan penjualan dan selesai packing
    if (ada.getMaxColumns && ada.getMaxColumns() < W) ada.insertColumnsAfter(ada.getMaxColumns(), W - ada.getMaxColumns());
    var j = ada.getRange(3, 1, 1, W).getValues()[0].map(teks_), n = W; while (n > 17 && !j[n - 1]) n--; if (n >= 17 && n < W && j[n - 1] === JUDUL_ALUR[n - 1]) ada.getRange(3, n + 1, 1, W - n).setValues([JUDUL_ALUR.slice(n)]);
    return sheetBerjudul_(ss, ALUR, JUDUL_ALUR, 'Penjualan');
  }
  var sh = ss.insertSheet(ALUR); sh.getRange(1, 1).setValue('Penyiapan Pesanan'); sh.getRange(2, 1).setValue('Diisi dari ERP: satu kali upload pesanan menjadi satu kode. Kolom Ada dicentang gudang. Jangan mengurutkan ulang barisnya.');
  sh.getRange(3, 1, 1, JUDUL_ALUR.length).setValues([JUDUL_ALUR]); sh.setFrozenRows(3); return sh;
}
// Kolom Ada: TRUE kalau jumlahnya lengkap, angka kalau baru sebagian, kosong kalau tidak ada. Di sini selalu berupa jumlah.
function adaAlur_(x, qty) { var q = qty || 1, n = x === true || /^(true|ya|v)$/i.test(teks_(x)) ? q : Number(x) || 0; return Math.max(0, Math.min(q, n)); }
function penuhAlur_(r) { return r[8] >= (r[7] || 1); }
function bacaAlur_(sh) { // hanya baris terakhir yang dibaca, karena pesanan lama sudah selesai
  var n = sh ? Math.max(0, akhirKolom_(sh, 1) - AWAL + 1) : 0, dari = Math.max(0, n - MAKS_ALUR);
  return { sh: sh, n: n, dari: dari, v: n ? sh.getRange(AWAL + dari, 1, n - dari, JUDUL_ALUR.length).getValues().map(function (r) { return r.map(function (x, i) { return i === 7 ? Number(x) || 0 : i === 8 ? adaAlur_(x, Number(r[7]) || 0) : teks_(x); }); }) : [] };
}
function tulisAlur_(A, a, z) { // kolom Ada sampai Nomor Keluar untuk baris ke-a sampai ke-z
  A.sh.getRange(AWAL + A.dari + a, 9, z - a + 1, 7).setValues(A.v.slice(a, z + 1).map(function (r) { return r.slice(8, 15).map(function (x, i) { return i ? aman_(x) : penuhAlur_(r) ? true : x || ''; }); }));
  A.sh.getRange(AWAL + A.dari + a, 18, z - a + 1, 4).setValues(A.v.slice(a, z + 1).map(function (r) { return r.slice(17, 21).map(aman_); }));
}
function ubahAlur_(ss, f) { // f(baris) mengubah satu baris lalu mengembalikan true
  var sh = sheetAlur_(ss); if (!sh) return; var A = bacaAlur_(sh), a = -1, z = -1; A.v.forEach(function (r, i) { if (r[0] && f(r)) { if (a < 0) a = i; z = i; } }); if (a >= 0) tulisAlur_(A, a, z);
}
function set_(l) { var m = {}; l.forEach(function (x) { m['k' + teks_(x)] = 1; }); return m; }
function alurKeluar_(ss, m) { var oleh = SESI_ && (SESI_.nama || SESI_.u) || '', jam = Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'dd/MM/yyyy HH:mm'); ubahAlur_(ss, function (r) { if (!m['k' + r[2]] || r[9] === 'Batal' || r[9] === 'Keluar') return false; r[9] = 'Keluar'; r[14] = m['k' + r[2]]; if (!r[19]) { r[19] = oleh; r[20] = jam; } return true; }); }
function alurLepas_(ss, nomor, order) { ubahAlur_(ss, function (r) { if (r[9] !== 'Keluar' || r[order ? 2 : 14] !== nomor) return false; r[9] = r[19] ? 'Dikemas' : 'Packing'; r[14] = ''; return true; }); }
function alurBatal_(ss, daftar) { var m = set_(daftar); ubahAlur_(ss, function (r) { if (!m['k' + r[2]] || r[9] === 'Batal' || r[9] === 'Keluar') return false; r[9] = 'Batal'; return true; }); }
function kodeAlur_(ss, nomor) { var x = bacaAlur_(sheetAlur_(ss)).v.filter(function (r) { return r[2] === nomor && r[9] !== 'Batal'; })[0]; return x ? x[0] : ''; }
function cekAlur_(ss, daftar) { // pesanan yang punya kode penyiapan baru boleh keluar setelah diterima packing
  var sh = sheetAlur_(ss), P = { mp: lewatSiap_('mp'), so: lewatSiap_('so') }; daftar = daftar.filter(function (x) { return P[pasar_(teks_(x)) ? 'mp' : 'so']; }); if (!sh || !daftar.length) return; var m = set_(daftar);
  bacaAlur_(sh).v.forEach(function (r) { if (!m['k' + r[2]]) return; if (r[9] === 'Penjualan') throw new Error('Pesanan ' + r[2] + ' belum disetujui penjualan (' + r[0] + ').'); if (r[9] === 'Gudang') throw new Error('Pesanan ' + r[2] + ' belum disetujui gudang (' + r[0] + ').'); if (r[9] === 'Siap') throw new Error('Pesanan ' + r[2] + ' belum diterima packing (' + r[0] + ').'); });
}
/** Tanpa kode: ringkasan semua kode. Dengan kode: isi kode itu. */
function muatAlur(kode) { jaga_();
  var A = bacaAlur_(sheetAlur_(fileLuar_('Sales Order'))), m = {}, l = [], so = {}, lama = A.dari ? A.v.length && A.v[0][0] : null;
  if (kode) return JSON.stringify(isiAlur_(A, teks_(kode)));
  A.v.forEach(function (r) {
    if (!r[0] || r[0] === lama) return; var o = m[r[0]]; if (!o) { o = m[r[0]] = { kode: r[0], waktu: r[1], oleh: r[15], file: r[16], jenis: pasar_(r[2]) ? 'mp' : 'so', ch: {}, qty: 0, no: {}, tahap: {}, tahan: 0, jual: '', gudang: '', packing: '' }; l.push(o); }
    if (r[9] !== 'Batal') { o.qty += r[7]; if (o.jenis === 'so') so[r[2]] = r[0]; } if (r[17]) o.jual = r[17] + '|' + r[18]; if (r[10]) o.gudang = r[10] + '|' + r[11]; if (r[12]) o.packing = r[12] + '|' + r[13];
    if (!o.no[r[2]]) { o.no[r[2]] = 1; var c = r[3].split(' - ')[0]; o.ch[c] = (o.ch[c] || 0) + 1; o.tahap[r[9]] = (o.tahap[r[9]] || 0) + 1; }
  });
  // barang yang kurang: di kode yang sudah pernah disetujui gudang, atau yang jumlahnya sudah diisi sebagian
  var kurang = []; A.v.forEach(function (r) { if (r[9] === 'Gudang' && m[r[0]] && !penuhAlur_(r) && (m[r[0]].gudang || r[8])) kurang.push([r[0], r[2], r[5], r[6], r[7], r[8], r[4]]); });
  return JSON.stringify({ kurang: kurang, alur: l.map(function (o) { delete o.no; return o; }), so: so });
}
function isiAlur_(A, kode) {
  var b = [], k = null; A.v.forEach(function (r, i) { if (r[0] !== kode) return; if (!k) k = { kode: kode, jenis: pasar_(r[2]) ? 'mp' : 'so', waktu: r[1], oleh: r[15], file: r[16], jual: r[17], jamJ: r[18] }; b.push(r.slice(2, 15).concat(r[19], r[20])); });
  if (!k) throw new Error('Kode ' + kode + ' tidak ditemukan.'); k.baris = b; return k;
}
function punyaMenu_(l) { return !SESI_.menu || l.some(function (m) { return SESI_.menu.indexOf(m) >= 0; }); }
/** aksi: buat {nomor, file} atau {dari, sampai, channel} atau {jenis: 'so', nomor}, serah {kode}, ceklis {kode, ubah: {urutan: jumlah yang ada}, setuju}, terima {kode}, kembali {kode, nomor, baris}, batal {kode} */
function simpanAlur(isi) { jaga_();
  return terkunci_(function () {
    var u = JSON.parse(isi), jual = ['marketplace', 'so'], izin = { buat: [u.jenis === 'so' ? 'so' : 'marketplace'], serah: jual, batal: jual, ceklis: ['siapkan'], terima: ['packing'], kembali: ['packing'], kemas: ['packing'] }[u.aksi], ss = fileLuar_('Sales Order'), jam = Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'dd/MM/yyyy HH:mm'), oleh = SESI_.nama || SESI_.u;
    if (!izin) throw new Error('Perintah tidak dikenal.'); if (!punyaMenu_(izin)) throw new Error('Akun ini tidak punya akses untuk itu. Minta Superadmin menambahkan menunya.');
    if (u.aksi === 'buat') return buatAlur_(ss, u, jam, oleh);
    if (u.aksi === 'kemas') return kemasAlur_(ss, u, jam, oleh);
    var A = bacaAlur_(sheetAlur_(ss)), kode = teks_(u.kode), I = [], g = {}, jml = {}; A.v.forEach(function (r, i) { if (r[0] === kode) I.push(i); }); if (!I.length) throw new Error('Kode ' + kode + ' tidak ditemukan.');
    var R = I.map(function (i) { return A.v[i]; }), serah = u.aksi === 'serah';
    if ((serah || u.aksi === 'batal') && !punyaMenu_([pasar_(R[0][2]) ? 'marketplace' : 'so'])) throw new Error('Akun ini tidak punya akses untuk itu. Minta Superadmin menambahkan menunya.');
    if (serah) {
      R.forEach(function (r) { if (r[9] === 'Penjualan') { r[9] = 'Gudang'; r[17] = oleh; r[18] = jam; jml[r[2]] = 1; } });
      if (!Object.keys(jml).length) throw new Error(kode + ' sudah disetujui atau dibatalkan. Muat ulang halaman.');
      catat_(ALUR, [kode + ': penjualan menyetujui ' + Object.keys(jml).length + ' pesanan']);
    } else if (u.aksi === 'ceklis') {
      Object.keys(u.ubah || {}).forEach(function (k) { var r = R[Number(k)]; if (!r) throw new Error('Isi kode ini sudah berubah. Buka lagi.'); if (r[9] === 'Gudang') r[8] = adaAlur_(u.ubah[k], r[7]); });
      if (u.setuju) {
        R.forEach(function (r) { if (r[9] === 'Gudang') g[r[2]] = g[r[2]] !== false && penuhAlur_(r); });
        R.forEach(function (r) { if (r[9] === 'Gudang' && g[r[2]]) { r[9] = 'Siap'; r[10] = oleh; r[11] = jam; r[12] = r[13] = ''; jml[r[2]] = 1; } });
        if (!Object.keys(jml).length) throw new Error('Belum ada pesanan yang semua barangnya lengkap.');
        catat_(ALUR, [kode + ': gudang menyetujui ' + Object.keys(jml).length + ' pesanan']);
      }
    } else if (u.aksi === 'terima') {
      R.forEach(function (r) { if (r[9] === 'Siap') { r[9] = 'Packing'; r[12] = oleh; r[13] = jam; jml[r[2]] = 1; } });
      if (!Object.keys(jml).length) throw new Error('Tidak ada pesanan yang menunggu diterima. Muat ulang halaman.');
      catat_(ALUR, [kode + ': packing menerima ' + Object.keys(jml).length + ' pesanan']);
    } else if (u.aksi === 'kembali') {
      var no = teks_(u.nomor), br = typeof u.baris === 'number' ? R[u.baris] : null; if (br && br[2] !== no) throw new Error('Isi kode ini sudah berubah. Buka lagi.'); // baris: barang yang bermasalah, hanya itu yang centangnya dilepas
      R.forEach(function (r) { if (r[2] === no && ['Siap', 'Packing', 'Dikemas'].indexOf(r[9]) >= 0) { r[9] = 'Gudang'; r[19] = r[20] = ''; if (!br || r === br) r[8] = 0; jml[no] = 1; } });
      if (!jml[no]) throw new Error('Pesanan ' + no + ' tidak bisa dikembalikan. Muat ulang halaman.'); catat_(ALUR, [kode + ': ' + no + ' dikembalikan ke gudang' + (br ? ', ' + br[6] : '')]);
    } else {
      R.forEach(function (r) { if (['Packing', 'Dikemas', 'Keluar'].indexOf(r[9]) >= 0) throw new Error(kode + ' sudah diproses packing, jadi tidak bisa dibatalkan.'); });
      R.forEach(function (r) { r[9] = 'Batal'; }); catat_(ALUR, [kode + ' dibatalkan']);
    }
    tulisAlur_(A, I[0], I[I.length - 1]); SpreadsheetApp.flush(); var h = isiAlur_(A, kode); h.jumlah = Object.keys(jml).length; return JSON.stringify(h);
  });
}
/** Packing selesai per pesanan, dari tombol atau scan resi. nomor boleh dari beberapa kode. urung: dikembalikan ke sedang dipacking. */
function kemasAlur_(ss, u, jam, oleh) {
  var l = (u.nomor || []).map(teks_), m = set_(l), kata = { Penjualan: 'belum disetujui penjualan', Gudang: 'belum disetujui gudang', Siap: 'belum diterima packing', Dikemas: 'sudah selesai packing', Keluar: 'sudah keluar', Packing: 'belum selesai packing' }, dari = u.urung ? 'Dikemas' : 'Packing', ok = {}, gagal = {}, kena = {};
  if (!l.length || l.length > 5000) throw new Error('Tidak ada pesanan yang dipilih.');
  ubahAlur_(ss, function (r) { if (!m['k' + r[2]] || r[9] === 'Batal') return false; if (r[9] !== dari) { gagal[r[2]] = r[2] + ' ' + (kata[r[9]] || 'tidak bisa diubah') + ' (' + r[0] + ').'; return false; }
    r[9] = u.urung ? 'Packing' : 'Dikemas'; r[19] = u.urung ? '' : oleh; r[20] = u.urung ? '' : jam; ok[r[2]] = 1; kena[r[0]] = 1; return true; });
  l.forEach(function (n) { if (!ok[n] && !gagal[n]) gagal[n] = n + ' tidak punya kode penyiapan.'; }); var jml = Object.keys(ok).length;
  if (jml) catat_(ALUR, [Object.keys(kena).join(', ') + ': ' + jml + ' pesanan ' + (u.urung ? 'batal selesai packing' : 'selesai packing')]); SpreadsheetApp.flush();
  if (!u.kode) return JSON.stringify({ ok: Object.keys(ok), gagal: gagal }); if (!jml) throw new Error(gagal[l[0]]); var h = isiAlur_(bacaAlur_(sheetAlur_(ss)), teks_(u.kode)); h.jumlah = jml; return JSON.stringify(h);
}
function buatAlur_(ss, u, jam, oleh) { // pesanan yang perlu dikirim, belum keluar, dan belum punya kode. Kode baru menunggu disetujui penjualan
  if (!lewatSiap_(u.jenis === 'so' ? 'so' : 'mp')) throw new Error('Penyiapan pesanan dimatikan di Aturan Perusahaan. Catat langsung di Barang Keluar.');
  var so = u.jenis === 'so', pilih = (u.nomor || []).length, tg = /^\d{4}-\d{2}-\d{2}$/; if (pilih > 20000 || !pilih && (so || !tg.test(u.dari) || !tg.test(u.sampai))) throw new Error('Tidak ada pesanan yang dipilih.');
  var sa = sheetAlur_(ss, true), A = bacaAlur_(sa), t = jam.slice(8, 10) + jam.slice(3, 5) + jam.slice(0, 2), awal = 'AMB-' + t + '-', urut = 0, mau = set_(u.nomor || []), sudah = {}, baris = [], no = {};
  A.v.forEach(function (r) { if (r[9] !== 'Batal') sudah['k' + r[2]] = 1; if (r[0].indexOf(awal) === 0) urut = Math.max(urut, Number(r[0].slice(awal.length)) || 0); });
  var kode = awal + ('00' + (urut + 1)).slice(-Math.max(3, String(urut + 1).length));
  if (so) {
    var keluar = {}; bacaKeluar_(fileLuar_('Warehouse')).l.forEach(function (x) { if (x.status === 'Keluar' && x.jenis === 'Terjual') keluar['k' + x.order] = 1; });
    bacaSo_(ss).l.forEach(function (x) { var k = 'k' + x.nomor; if (!mau[k] || sudah[k] || keluar[k] || x.status === 'Batal') return; no[x.nomor] = 1;
      x.barang.forEach(function (b) { baris.push([x.nomor, x.channel.replace(/ - /g, ' ') + ' - ' + (x.customer || 'Umum'), b.satuan, b.kode, b.nama, b.qty]); }); });
  } else {
    var sh = sheetMp_(ss), n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1), a = 0, z = 0, tz = ss.getSpreadsheetTimeZone(), hafal = {}, masuk = function (x) { var h = x instanceof Date ? +x : teks_(x), d = hafal[h] || (hafal[h] = tanggal_(x, tz) || '-'); return d >= u.dari && d <= u.sampai; };
    (n ? sh.getRange(AWAL, 1, n, 2).getValues() : []).forEach(function (r, i) { if (pilih ? mau['k' + teks_(r[0])] : masuk(r[1])) { a = a || i + 1; z = i + 1; } });
    (a ? sh.getRange(AWAL + a - 1, 1, z - a + 1, JUDUL_MP.length).getValues() : []).forEach(function (r) {
      var k = teks_(r[0]); if (!(pilih ? mau['k' + k] : masuk(r[1])) || u.channel && teks_(r[2]) !== u.channel || sudah['k' + k] || teks_(r[3]) !== 'Perlu Dikirim' || teks_(r[20])) return; no[k] = 1;
      baris.push([k, teks_(r[2]), [teks_(r[4]), teks_(r[5])].filter(String).join(' / '), teks_(r[7]), teks_(r[8]) || [teks_(r[6]), teks_(r[5])].filter(String).join(', '), Number(r[9]) || 0]);
    });
  }
  if (!baris.length) return JSON.stringify({ kode: '', pesanan: 0 }); if (baris.length > 30000) throw new Error('Pesanannya terlalu banyak untuk satu kode. Persempit tanggalnya.');
  siapkan_(sa, A.n + baris.length); // barang satu pesanan selalu berurutan
  sa.getRange(AWAL + A.n, 1, baris.length, JUDUL_ALUR.length).setValues(baris.map(function (b) { return [aman_(kode), aman_(jam), aman_(b[0]), aman_(b[1].slice(0, 200)), aman_(b[2].slice(0, 200)), aman_(b[3]), aman_(b[4].slice(0, 250)), b[5], '', 'Penjualan', '', '', '', '', '', aman_(oleh), aman_(teks_(u.file).slice(0, 150)), '', '', '', '']; }));
  catat_(ALUR, [kode + ' dibuat, ' + Object.keys(no).length + ' pesanan']); SpreadsheetApp.flush(); return JSON.stringify({ kode: kode, pesanan: Object.keys(no).length });
}
/** Hari yang penjualannya sudah masuk dari Rekap Marketplace tidak boleh dicatat keluar lagi, supaya stok dan jurnalnya tidak dobel. */
function cekRekap_(channel, t) {
  var sh = fileLuar_('Sales Order').getSheetByName('Rekap Marketplace'); if (!sh) return; var n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1), tz = induk_().getSpreadsheetTimeZone();
  (n ? sh.getRange(AWAL, 1, n, 3).getValues() : []).forEach(function (r) { if (teks_(r[0]) && teks_(r[0]).indexOf('EST-') !== 0 && teks_(r[2]) === channel && tanggal_(r[1], tz) === t) throw new Error('Penjualan ' + channel + ' tanggal ' + balikTgl_(t) + ' sudah tercatat di Rekap Marketplace. Pakai tanggal keluar yang lain.'); });
}
function simpanPetaSku(isi) { jaga_();
  return terkunci_(function () {
    var u = JSON.parse(isi).peta || [], ss = fileLuar_('Sales Order'), d = bacaPeta_(ss), sh = sheetMp_(ss), produk = {}, baru = {}, tulis = {}, kena = 0;
    if (!u.length || u.length > 500) throw new Error('Pilih barang untuk minimal satu SKU.');
    semuaProduk_().produk.forEach(function (p) { produk[p.kode] = p; });
    u.forEach(function (x) {
      var p = produk[teks_(x.kode)], k = kunciSku_(x.sku, x.variasi, x.nama); if (!p) throw new Error(x.kode + ' tidak ada di Database Produk. Muat ulang halaman.');
      baru[k] = p; tulis[d.p[k] ? d.p[k].no : ++d.akhir] = [aman_(x.sku), aman_(x.variasi), aman_(x.nama), aman_(p.kode), aman_(p.nama)];
    });
    tulisPeta_(d.sh, tulis, 5);
    var n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1), v = n ? sh.getRange(AWAL, 5, n, 5).getValues() : [];
    var o = v.map(function (r) { var p = (teks_(r[0]) || teks_(r[1]) || teks_(r[2])) && baru[kunciSku_(r[0], r[1], r[2])]; if (p) kena++; return p ? [aman_(p.kode), aman_(p.nama)] : [aman_(r[3]), aman_(r[4])]; });
    if (kena) { sh.getRange(AWAL, 8, n, 2).setValues(o); versiMp_(1); }
    catat_('Pesanan Marketplace', ['Cocokkan ' + u.length + ' SKU (' + kena + ' baris pesanan)']);
    SpreadsheetApp.flush();
    return JSON.stringify({ baris: kena });
  });
}

// ========== Kas & Bank ==========
// File 02, sheet Konsol: isi buku semua kas dan bank dengan kolom yang sama dengan Konsol di file 02 PRTBL, ditambah nomor, jenis, dan status.
// Pindah buku ditulis dua baris dengan nomor yang sama: kredit di kas asal, lalu debit di kas tujuan dengan catatan Dropping Dana.
var JUDUL_KAS = ['Nomor Transaksi', 'Tanggal', 'No Ref', 'Keterangan', 'Sumber Kas', 'Debit', 'Kredit', 'Catatan', 'Akun', 'Akun CF', 'Nama Customer / Vendor', 'Jenis', 'Status'];
var AWAL_KAS = { 'Kas masuk': 'KM', 'Kas keluar': 'KK', 'Pindah buku': 'PB', 'Saldo awal': 'SA' };
function kodeAkun_(s) { return teks_(s).split('|')[0].trim(); }
function dua_(x) { return Math.round(x * 100) / 100; }
function bacaKas_(ss) {
  var sh = sheetBerjudul_(ss, 'Konsol', JUDUL_KAS, 'Buku Kas & Bank'), tz = ss.getSpreadsheetTimeZone(), n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1), peta = {}, l = [];
  nilai_(sh, 'Konsol', n, JUDUL_KAS.length).forEach(function (r, i) {
    var no = teks_(r[0]); if (!no) return;
    var d = Number(r[5]) || 0, k = Number(r[6]) || 0, jenis = teks_(r[11]), x = peta[no];
    if (!AWAL_KAS[jenis]) throw new Error('Jenis transaksi ' + no + ' di sheet Konsol belum benar.');
    if (!x) { x = peta[no] = { nomor: no, tanggal: tanggal_(r[1], tz), ref: teks_(r[2]), ket: teks_(r[3]), jenis: jenis, akun: '', nominal: 0, lawan: '', cf: cf_(r[9]), nama: teks_(r[10]), status: teks_(r[12]) === 'Batal' ? 'Batal' : 'Aktif', baris: [] }; l.push(x); }
    x.baris.push(i + 1); if (jenis === 'Pindah buku' && d) return;
    x.akun = teks_(r[4]); x.lawan = teks_(r[8]); x.nominal = dua_(jenis === 'Saldo awal' ? d - k : jenis === 'Kas masuk' ? d : k);
  });
  return { l: l, sh: sh, akhir: n, tz: tz };
}
function kirimKas_(l) { return JSON.stringify({ kas: polos_(l, ['nomor', 'tanggal', 'ref', 'ket', 'jenis', 'akun', 'nominal', 'lawan', 'cf', 'nama', 'status']) }); }
function muatKas() { jaga_(); return kirimKas_(bacaKas_(fileLuar_('Buku Kas & Bank')).l); }
function capKas_(x) { return [x.tanggal, x.ref, x.ket, x.akun, x.nominal, x.lawan, x.cf, x.nama, x.status].join('~'); } // sama dengan cap di web (src/js/kas.js)
function periksaKas_(u, coa, tz) {
  var akun = function (s, kas, apa) { var a = coa.akun.filter(function (a) { return a.account === 'Sub' && a.kode === kodeAkun_(s); })[0]; if (!a) throw new Error(apa + ' tidak ada di COA.'); if (kas !== a.kasbank) throw new Error(kas ? a.nama + ' bukan akun Kas & Bank di COA.' : a.nama + ' adalah kas atau bank. Pakai Pindah buku.'); return a.kode + ' | ' + a.nama; };
  var x = { tanggal: teks_(u.tanggal), ref: teks_(u.ref), ket: teks_(u.ket), jenis: u.jenis, nominal: u.nominal, lawan: '', cf: '', nama: '', status: 'Aktif' }, pb = x.jenis === 'Pindah buku', sa = x.jenis === 'Saldo awal';
  if (!AWAL_KAS[x.jenis]) throw new Error('Jenis transaksi belum benar.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(x.tanggal)) throw new Error('Tanggal belum benar.'); cekHari_(x.tanggal, tz, 'transaksi');
  if (typeof x.nominal !== 'number' || !isFinite(x.nominal) || (sa ? x.nominal === 0 : x.nominal <= 0) || Math.abs(x.nominal) > 1e13) throw new Error('Nominal belum benar.'); x.nominal = dua_(x.nominal);
  if (sa) x.ket = 'Saldo Awal'; if (!x.ket) throw new Error('Isi keterangan.'); if (x.ket.length > 300 || x.ref.length > 60) throw new Error('Keterangan atau No Ref terlalu panjang.');
  x.akun = akun(u.akun, true, 'Kas atau bank'); if (sa) return x;
  x.lawan = akun(u.lawan, pb, pb ? 'Kas atau bank tujuan' : 'Akun'); if (pb) { if (x.lawan === x.akun) throw new Error('Kas asal dan tujuan tidak boleh sama.'); return x; }
  x.cf = cf_(u.cf); x.nama = teks_(u.nama).slice(0, 150); if (!coa.cf.some(function (c) { return c.kode + ' | ' + c.nama === x.cf; })) throw new Error('Akun CF tidak ada di COA.');
  return x;
}
function periksaAwalKas_(l, kena) { // satu saldo awal per kas, dan tidak ada transaksi sebelum tanggalnya
  l.forEach(function (s) {
    if (s.jenis !== 'Saldo awal' || s.status !== 'Aktif' || !kena[kodeAkun_(s.akun)]) return;
    l.forEach(function (x) {
      if (x === s || x.status !== 'Aktif' || (kodeAkun_(x.akun) !== kodeAkun_(s.akun) && kodeAkun_(x.lawan) !== kodeAkun_(s.akun))) return;
      if (x.jenis === 'Saldo awal') throw new Error('Saldo awal ' + s.akun + ' sudah ada. Ubah yang itu.');
      if (x.tanggal < s.tanggal) throw new Error((x.nomor || 'Transaksi ini') + ' bertanggal ' + balikTgl_(x.tanggal) + ', sebelum saldo awal ' + s.akun + ' (' + balikTgl_(s.tanggal) + ').');
    });
  });
}
function simpanKas(isi) { jaga_();
  return terkunci_(function () {
    var ubah = JSON.parse(isi).kas || {}, d = bacaKas_(fileLuar_('Buku Kas & Bank')), l = d.l, coa = null, tulis = {}, ringkas = [], kena = {}, ubahan = [];
    Object.keys(ubah).forEach(function (k) {
      var u = ubah[k], x = l.filter(function (y) { return y.nomor === teks_(u.nomor); })[0];
      if (!u.buat && !x) throw new Error(u.nomor + ' tidak ditemukan. Muat ulang halaman.');
      if (!POS_ && !punyaMenu_(['kas']) && [u.buat || u.isi ? u.lawan : x.lawan, x ? x.lawan : u.lawan].some(function (s) { return [akunPt_('umj'), akunPt_('umb')].map(kodeAkun_).indexOf(kodeAkun_(s)) < 0; })) throw new Error('Akun ini hanya boleh mencatat uang muka.');
      if (!SDM_ && x && POLA_PJ.test(x.ref)) throw new Error(x.nomor + ' berasal dari Pengajuan Pencairan ' + x.ref + '. Batalkan pencairannya di menu itu.'); if (!SDM_ && x && /^(GJ|KSB)\d{16}$/.test(x.ref)) throw new Error(x.nomor + ' berasal dari HRIS. Ubah atau batalkan di menu ' + (x.ref.charAt(0) === 'G' ? 'Penggajian' : 'Kasbon') + ', nomor ' + x.ref + '.');
      if (!u.buat) kunciP_(x.tanggal, x.nomor); if (!u.buat && u.cek && capKas_(x) !== u.cek) throw new Error(x.nomor + ' baru saja diubah orang lain. Muat ulang halaman.');
      if (u.buat || u.isi) {
        coa = coa || bacaCoa_(sheet_()); if (!u.buat && (u.jenis !== x.jenis || x.status !== 'Aktif')) throw new Error(x.nomor + ' tidak bisa diubah.');
        var c = periksaKas_(u, coa, d.tz);
        if (u.buat) { c.nomor = nomorUrut_(AWAL_KAS[c.jenis], c.tanggal, teks_(u.nomor), l); c.baris = [++d.akhir]; if (c.jenis === 'Pindah buku') c.baris.push(++d.akhir); BARU_.kas = c.nomor; l.push(c); x = c; }
        else Object.keys(c).forEach(function (f) { x[f] = c[f]; });
        ringkas.push((u.buat ? 'Tambah ' : 'Ubah ') + x.nomor + ' (' + x.jenis + ' ' + x.nominal + ', ' + x.ket + ')');
      } else {
        if (u.status !== 'Aktif' && u.status !== 'Batal') throw new Error('Status belum benar.');
        x.status = u.status; ringkas.push(x.nomor + ' menjadi ' + u.status);
      }
      kena[kodeAkun_(x.akun)] = 1; if (x.jenis === 'Pindah buku') kena[kodeAkun_(x.lawan)] = 1; ubahan.push(x);
    });
    periksaAwalKas_(l, kena);
    ubahan.forEach(function (x) {
      var t = Utilities.parseDate(x.tanggal, d.tz, 'yyyy-MM-dd'), b = function (akun, db, kr, cat, lawan) { return [x.nomor, t, aman_(x.ref), aman_(x.ket), akun, db || '', kr || '', cat, lawan, x.cf, aman_(x.nama), x.jenis, x.status]; }, n = x.nominal;
      if (x.jenis === 'Pindah buku') { if (x.baris.length !== 2) throw new Error(x.nomor + ' harus punya dua baris di sheet Konsol.'); tulis[x.baris[0]] = b(x.akun, 0, n, '-', x.lawan); tulis[x.baris[1]] = b(x.lawan, n, 0, 'Dropping Dana', x.akun); }
      else if (x.jenis === 'Saldo awal') tulis[x.baris[0]] = b(x.akun, n > 0 ? n : 0, n < 0 ? -n : 0, 'Saldo Awal', '');
      else tulis[x.baris[0]] = x.jenis === 'Kas masuk' ? b(x.akun, n, 0, '-', x.lawan) : b(x.akun, 0, n, '-', x.lawan);
    });
    tulisPeta_(d.sh, tulis, JUDUL_KAS.length); catat_('Kas & Bank', ringkas); SpreadsheetApp.flush();
    return kirimKas_(l);
  });
}

// ========== Rekap Marketplace ==========
// File 06, sheet Rekap Marketplace: satu baris satu hari satu channel, dari laporan marketplace yang sudah jadi. Hanya dibaca. PT yang tidak memakainya tidak perlu punya sheetnya.
// Rincian Terjual: KODE=qty,bruto,diskon dipisah titik koma. Rincian Retur: KODE=qty,nilai. Jurnal dan barangnya disusun di web (src/js/rekap.js).
var JUDUL_RK = ['Nomor', 'Tanggal', 'Channel', 'Jumlah Pesanan', 'Pcs Terjual', 'Pcs Retur', 'Penjualan Bruto', 'Diskon', 'Retur Penjualan', 'HPP', 'Pembalikan HPP Retur', 'Komisi Platform', 'Ongkos Kirim', 'Iklan', 'Layanan Platform Lain', 'PPh 22 Dipungut', 'Keterangan', 'Rincian Terjual', 'Rincian Retur'];
function muatRekap() { jaga_();
  var ss = fileLuar_('Sales Order'); if (!ss.getSheetByName('Rekap Marketplace')) return '{"rekap":[]}';
  var sh = sheetBerjudul_(ss, 'Rekap Marketplace', JUDUL_RK, 'Penjualan'), tz = ss.getSpreadsheetTimeZone(), n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1);
  return JSON.stringify({ rekap: nilai_(sh, 'Rekap Marketplace', n, JUDUL_RK.length).filter(function (r) { return teks_(r[0]); }).map(function (r) { return r.map(function (x, i) { return i === 1 ? tanggal_(x, tz) : i > 2 && i < 16 ? Number(x) || 0 : teks_(x); }); }) });
}

// ========== Settlement Marketplace ==========
// File 06, sheet Settlement (dibuat sendiri saat import pertama): satu baris satu hari pencairan satu channel, dari file penghasilan Shopee dan TikTok Shop.
// Kolom Rincian berisi pesanannya: nomor:nilai pesanan,komisi,ongkir,iklan,layanan,pph,penyesuaian, dipisah titik koma, nol di belakang tidak ditulis. Penyesuaian di luar pesanan memakai nomor~tanda.
// Import ulang menggabungkan per nomor, jadi tidak pernah dobel. Jurnalnya disusun di web (src/js/settle.js) sebagai kas masuk ke akun Saldo channel itu.
var SETTLE = 'Settlement', JUDUL_ST = ['Nomor', 'Tanggal', 'Channel', 'Jumlah Pesanan', 'Nilai Pesanan', 'Komisi Platform', 'Ongkos Kirim', 'Iklan', 'Layanan Platform Lain', 'PPh 22 Dipungut', 'Penyesuaian', 'Masuk Saldo', 'Biaya Dicatat Dari', 'Nama File', 'Waktu Import', 'Diimpor Oleh'], RINCI_ST = 14, ISI_ST = 45000, LEBAR_ST = 30;
function sheetSt_(ss, buat) {
  var sh = ss.getSheetByName(SETTLE); if (sh) return sheetBerjudul_(ss, SETTLE, JUDUL_ST, 'Penjualan'); if (!buat) return null;
  sh = ss.insertSheet(SETTLE); if (sh.getMaxColumns && sh.getMaxColumns() < LEBAR_ST) sh.insertColumnsAfter(sh.getMaxColumns(), LEBAR_ST - sh.getMaxColumns());
  var j = JUDUL_ST.slice(); for (var i = 1; i <= RINCI_ST; i++) j.push('Rincian ' + i);
  sh.getRange(1, 1).setValue('Settlement Marketplace'); sh.getRange(2, 1).setValue('Diisi dari ERP, satu baris satu hari pencairan. Jangan mengubah kolom Rincian.'); sh.getRange(3, 1, 1, LEBAR_ST).setValues([j]); sh.setFrozenRows(3); return sh;
}
function banyakSt_(sh) { return sh ? Math.max(0, akhirKolom_(sh, 1) - AWAL + 1) : 0; }
function muatSettle() { jaga_();
  var ss = fileLuar_('Sales Order'), sh = sheetSt_(ss), n = banyakSt_(sh), tz = ss.getSpreadsheetTimeZone();
  return JSON.stringify({ settle: (n ? sh.getRange(AWAL, 1, n, JUDUL_ST.length).getValues() : []).filter(function (r) { return teks_(r[0]); }).map(function (r) { return r.map(function (x, i) { return i === 1 ? tanggal_(x, tz) : i > 2 && i < 12 ? Number(x) || 0 : teks_(x); }); }) });
}
/** Rincian pesanan yang cair antara dua tanggal: [[nomor settlement, teks rincian]] */
function muatSettleRinci(dari, sampai) { jaga_();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dari) || !/^\d{4}-\d{2}-\d{2}$/.test(sampai)) throw new Error('Tanggal belum benar.');
  var ss = fileLuar_('Sales Order'), sh = sheetSt_(ss), n = banyakSt_(sh), tz = ss.getSpreadsheetTimeZone(), a = 0, z = 0; if (!n) return JSON.stringify({ rinci: [] });
  var k = sh.getRange(AWAL, 1, n, 2).getValues(), kena = k.map(function (r, i) { var t = teks_(r[0]) && tanggal_(r[1], tz), ok = t && t >= dari && t <= sampai; if (ok) { a = a || i + 1; z = i + 1; } return ok; });
  return JSON.stringify({ rinci: (a ? sh.getRange(AWAL + a - 1, JUDUL_ST.length + 1, z - a + 1, RINCI_ST).getValues() : []).map(function (r, i) { return [teks_(k[a - 1 + i][0]), r.map(teks_).join('')]; }).filter(function (r, i) { return kena[a - 1 + i]; }) });
}
/** Pesanan yang uangnya sudah cair menjadi Selesai. Yang dibayar Rp0 tidak diubah, hanya dihitung, karena bisa retur atau batal. Batal tidak disentuh. cair: {nomor pesanan: nilai} */
// Pesanan website dicari lewat referensi pembayaran Xendit di Metode Bayar. Website dibayar sebelum dikirim, jadi yang belum dikirim tidak menjadi Selesai.
function kunciCair_(no, ch, metode) { var m = teks_(ch) === 'Website' && /^Xendit (\w{25})/.exec(teks_(metode)); return m ? m[1] : no; }
function belumKirim_(ch, st) { return teks_(ch) === 'Website' && ['Dikirim', 'Diterima'].indexOf(teks_(st)) < 0; }
function selesaiCair_(ss, cair, hasil, web) {
  hasil.selesai = 0; hasil.nol = 0; var sh = sheetMp_(ss), n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1), S = URUT_MP.indexOf('Selesai'), a = 0, z = 0, sudah = {}; if (!n) return;
  var no = sh.getRange(AWAL, 1, n, 1).getValues(), st = sh.getRange(AWAL, 4, n, 1).getValues(), ch = web ? sh.getRange(AWAL, 3, n, 1).getValues() : null, mt = web ? sh.getRange(AWAL, 19, n, 1).getValues() : null;
  no.forEach(function (r, i) { if (web && belumKirim_(ch[i][0], st[i][0])) return; var k = web ? kunciCair_(teks_(r[0]), ch[i][0], mt[i][0]) : teks_(r[0]), v = cair[k], u = URUT_MP.indexOf(teks_(st[i][0])); if (!k || v === undefined || u < 0 || u >= S) return;
    if (!sudah[k]) { sudah[k] = 1; if (v > 0) hasil.selesai++; else hasil.nol++; } if (v > 0) { st[i][0] = 'Selesai'; a = a || i + 1; z = i + 1; } });
  if (a) sh.getRange(AWAL + a - 1, 4, z - a + 1, 1).setValues(st.slice(a - 1, z));
}
/** Uang yang masuk Xendit termasuk ongkir dari pembeli, sedangkan pesanan website hanya berisi nilai barangnya. Selisihnya dipindah ke kolom Ongkos Kirim sebagai pengurang biaya.
 *  Dijalankan setiap settlement atau pesanan website diimport, jadi urutannya bebas. Yang sudah dipisah tidak diubah lagi. */
function pisahOngkir_(ss) {
  var sh = sheetSt_(ss), n = banyakSt_(sh), so = sheetMp_(ss), m = Math.max(0, akhirKolom_(so, 1) - AWAL + 1), N = {}, tulis = {}, jml = 0; if (!n || !m) return 0;
  var S = sh.getRange(AWAL, 1, n, LEBAR_ST).getValues(); if (!S.some(function (r) { return teks_(r[2]) === 'Website'; })) return 0;
  var ch = so.getRange(AWAL, 3, m, 1).getValues(), br = so.getRange(AWAL, 13, m, 2).getValues(), mt = so.getRange(AWAL, 19, m, 1).getValues();
  ch.forEach(function (r, i) { var k = teks_(r[0]) === 'Website' && kunciCair_('', r[0], mt[i][0]); if (k) N[k] = (N[k] || 0) + (Number(br[i][0]) || 0) - (Number(br[i][1]) || 0); });
  S.forEach(function (r, i) {
    if (teks_(r[2]) !== 'Website') return; var ubah = false, j = [0, 0, 0, 0, 0, 0, 0], p = [];
    var s = r.slice(JUDUL_ST.length).map(teks_).join('').split(';').filter(Boolean).map(function (x) {
      var a = x.indexOf(':'), k = x.slice(0, a), v = x.slice(a + 1).split(',').map(Number), o; while (v.length < 7) v.push(0);
      if (N[k] > 0 && !v[2] && (o = Math.round(v[0] - N[k])) > 0) { v[0] -= o; v[2] = -o; ubah = true; jml++; }
      v.forEach(function (y, q) { j[q] += y || 0; }); while (v.length > 1 && !v[v.length - 1]) v.pop(); return k + ':' + v.join(',');
    }).join(';'); if (!ubah) return;
    for (var q = 0; q < s.length; q += ISI_ST) p.push("'" + s.substr(q, ISI_ST)); while (p.length < RINCI_ST) p.push('');
    tulis[i + 1] = r.slice(0, 4).concat(j, r.slice(11, JUDUL_ST.length).map(function (x, q) { return q ? aman_(teks_(x)) : x; }), p);
  });
  if (jml) tulisPeta_(sh, tulis, LEBAR_ST); return jml;
}
/** Kebalikannya: settlement diimport lebih dulu, pesanannya menyusul. Pesanan di order yang uangnya sudah pernah cair langsung menjadi Selesai. */
function sudahCair_(ss, order, urut, tz) {
  var U = URUT_MP.indexOf('Selesai'), mau = {}, dari = '', cair = {}, sh = sheetSt_(ss), n = banyakSt_(sh), a = 0, z = 0; if (!n) return;
  urut.forEach(function (no) { var r = order[no][0]; if (URUT_MP.indexOf(r[3]) < U && !belumKirim_(r[2], r[3])) { mau[kunciCair_(no, r[2], r[18])] = no; if (!dari || r[1] < dari) dari = r[1]; } }); if (!dari) return;
  var k = sh.getRange(AWAL, 1, n, 2).getValues().map(function (r, i) { var t = teks_(r[0]) && tanggal_(r[1], tz), ok = !!t && t >= dari; if (ok) { a = a || i + 1; z = i + 1; } return ok; }); if (!a) return;
  sh.getRange(AWAL + a - 1, JUDUL_ST.length + 1, z - a + 1, RINCI_ST).getValues().forEach(function (r, i) { if (k[a - 1 + i]) r.map(teks_).join('').split(';').forEach(function (x) { var j = x.indexOf(':'), no = x.slice(0, j); if (j > 0 && mau[no]) cair[mau[no]] = (cair[mau[no]] || 0) + (parseFloat(x.slice(j + 1)) || 0); }); });
  Object.keys(cair).forEach(function (no) { if (cair[no] > 0) order[no].forEach(function (r) { r[3] = 'Selesai'; }); });
}
/** isi: {channel, file, biaya: 'Rekap' atau 'Settlement', hari: {'yyyy-mm-dd': teks rincian}} */
function simpanSettle(isi) { jaga_();
  return terkunci_(function () {
    var cair = {}, u = JSON.parse(isi), ch = teks_(u.channel), H = u.hari || {}, T = Object.keys(H).sort(), ss = fileLuar_('Sales Order'), tz = ss.getSpreadsheetTimeZone(), ada = {}, hasil = { baru: 0, ubah: 0, sama: 0 }, POLA = /^[A-Za-z0-9_~-]{3,60}:-?\d{1,12}(,-?\d{1,12}){0,6}$/;
    if (['Shopee', 'TikTok Shop', 'Website'].indexOf(ch) < 0) throw new Error('Channel belum dikenal.'); if (['Rekap', 'Settlement'].indexOf(u.biaya) < 0) throw new Error('Pilih dari mana biaya platform dicatat.'); if (!T.length || T.length > 400) throw new Error('Tidak ada pencairan yang disimpan.');
    T.forEach(function (t) { if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) throw new Error('Tanggal pencairan belum benar.'); cekHari_(t, tz, 'pencairan', 1); });
    var sh = sheetSt_(ss, true), n = banyakSt_(sh), tulis = {}, jam = Utilities.formatDate(new Date(), tz, 'dd/MM/yyyy HH:mm'), oleh = SESI_.nama || SESI_.u, kd = { Shopee: 'SH', Website: 'WB' }[ch] || 'TI';
    (n ? sh.getRange(AWAL, 1, n, 1).getValues() : []).forEach(function (r, i) { if (teks_(r[0])) ada[teks_(r[0])] = i + 1; });
    T.forEach(function (t) {
      var no = 'ST-' + kd + '-' + t, b = ada[no], m = {}, urut = [], baca = function (s, baru) { teks_(s).split(';').forEach(function (x) { if (!x) return; if (baru && !POLA.test(x)) throw new Error('Rincian pencairan ' + balikTgl_(t) + ' belum benar: ' + x.slice(0, 60)); var i = x.indexOf(':'), k = 'k' + x.slice(0, i); if (m[k] === undefined) urut.push(k); if (baru) { if (m[k] === undefined) hasil.baru++; else if (m[k] === x.slice(i + 1)) hasil.sama++; else hasil.ubah++; } m[k] = x.slice(i + 1); }); };
      var lama = b ? sh.getRange(AWAL + b - 1, 1, 1, LEBAR_ST).getValues()[0] : null; if (lama) baca(lama.slice(JUDUL_ST.length).map(teks_).join(''));
      var h0 = hasil.baru + hasil.ubah; baca(H[t], 1);
      var j = [0, 0, 0, 0, 0, 0, 0], pesanan = 0, s = urut.map(function (k) { m[k].split(',').forEach(function (x, i) { j[i] += Number(x) || 0; }); if (k.indexOf('~') < 0) { pesanan++; cair[k.slice(1)] = (cair[k.slice(1)] || 0) + (Number(m[k].split(',')[0]) || 0); } return k.slice(1) + ':' + m[k]; }).join(';'), p = [];
      if (terkunciP_(t)) { if (hasil.baru + hasil.ubah > h0) kunciP_(t, 'Settlement ' + ch); return; } // file yang sama boleh diimport lagi, asal isinya tidak berubah
      for (var i = 0; i < s.length; i += ISI_ST) p.push("'" + s.substr(i, ISI_ST)); if (p.length > RINCI_ST) throw new Error('Pesanan yang cair ' + balikTgl_(t) + ' terlalu banyak untuk satu hari.'); while (p.length < RINCI_ST) p.push('');
      tulis[b || ++n] = [no, Utilities.parseDate(t, tz, 'yyyy-MM-dd'), ch, pesanan].concat(j, [j[0] - j[1] - j[2] - j[3] - j[4] - j[5] + j[6], u.biaya, aman_(teks_(u.file).slice(0, 150)), aman_(jam), aman_(oleh)], p);
    });
    tulisPeta_(sh, tulis, LEBAR_ST); selesaiCair_(ss, cair, hasil, ch === 'Website'); if (ch === 'Website') pisahOngkir_(ss); catat_(SETTLE, [ch + ' ' + balikTgl_(T[0]) + ' sampai ' + balikTgl_(T[T.length - 1]) + ': ' + hasil.baru + ' baru, ' + hasil.ubah + ' diperbarui' + (hasil.selesai ? ', ' + hasil.selesai + ' pesanan menjadi Selesai' : '')]); SpreadsheetApp.flush();
    return JSON.stringify(hasil);
  });
}
/** Uang masuk bank dari marketplace yang dulu langsung mengurangi piutang diubah menjadi pindah buku dari akun Saldo channel itu. isi: {akun, nomor: [KM...]} */
function alihkanSettle(isi) { jaga_();
  return terkunci_(function () {
    var u = JSON.parse(isi), mau = {}, d = bacaKas_(fileLuar_('Buku Kas & Bank')), a = bacaCoa_(sheet_()).akun.filter(function (a) { return a.account === 'Sub' && a.kode === kodeAkun_(u.akun); })[0], P = kodeAkun_(akunPt_('piutang')), W = JUDUL_KAS.length, tambah = [], jml = 0;
    if (!a || !a.kasbank) throw new Error('Akun saldo marketplace belum ada di COA sebagai Kas & Bank.'); (u.nomor || []).forEach(function (n) { mau[teks_(n)] = 1; }); a = a.kode + ' | ' + a.nama;
    var L = d.l.filter(function (x) { return mau[x.nomor] && x.jenis === 'Kas masuk' && x.status === 'Aktif' && kodeAkun_(x.lawan) === P && kodeAkun_(x.akun) !== kodeAkun_(a); }); if (!L.length) throw new Error('Tidak ada uang masuk yang bisa dialihkan. Muat ulang halaman.'); if (L.length > 2000) throw new Error('Terlalu banyak sekaligus. Persempit tanggalnya.');
    L.forEach(function (x) { kunciP_(x.tanggal, x.nomor); }); var no = L.map(function (x) { return x.baris[0]; }), awal = Math.min.apply(null, no), akhir = Math.max.apply(null, no), v = d.sh.getRange(AWAL + awal - 1, 1, akhir - awal + 1, W).getValues(), urut = {};
    d.l.forEach(function (y) { if (y.nomor.indexOf('PB') === 0) { var k = y.nomor.slice(0, 10); urut[k] = Math.max(urut[k] || 0, Number(y.nomor.slice(10)) || 0); } });
    L.forEach(function (x) { var k = 'PB' + x.tanggal.replace(/-/g, ''); urut[k] = (urut[k] || 0) + 1; var n = k + ('0000000' + urut[k]).slice(-8), t = v[x.baris[0] - awal][1], b = function (akun, db, kr, cat, lawan) { return [n, t, x.ref, x.ket, akun, db, kr, cat, lawan, '', x.nama, 'Pindah buku', 'Aktif']; };
      v[x.baris[0] - awal] = b(a, '', x.nominal, '-', x.akun); tambah.push(b(x.akun, x.nominal, '', 'Dropping Dana', a)); jml += x.nominal; });
    siapkan_(d.sh, d.akhir + tambah.length); var cb = {}; L.forEach(function (x) { cb[x.baris[0]] = v[x.baris[0] - awal][0]; }); tambah.forEach(function (r, i) { cb[d.akhir + i + 1] = r[0]; }); capBaris_(d.sh, W, [1], cb); d.sh.getRange(AWAL + awal - 1, 1, v.length, W).setValues(v.map(function (r) { return r.map(tulisan_); })); d.sh.getRange(AWAL + d.akhir, 1, tambah.length, W).setValues(tambah.map(function (r) { return r.map(tulisan_); }));
    catat_('Kas & Bank', [L.length + ' uang masuk (' + dua_(jml) + ') dialihkan menjadi penarikan dari ' + a]); SpreadsheetApp.flush(); return JSON.stringify({ jumlah: L.length, nominal: dua_(jml) });
  });
}

// ========== Produksi ==========
// Dua sheet di file Warehouse, dibuat saat pertama kali dipakai:
// Struktur Produk (satu baris satu bahan atau satu proses, untuk 1 pcs barang jadi) dan Laporan Produksi (satu nomor satu orang atau makloon di satu hari, satu baris satu pesanan di satu proses).
// Isian laporan mengikuti file 13. Laporan Produksi dan 13. Split Proses Produksi South Legend Garment: LPR untuk karyawan, OUT untuk makloon.
// Bahan yang benar-benar diambil tetap dicatat di Barang Keluar (Produksi), jadi stok dan jurnalnya tidak berubah dari sini.
var STRUKTUR = 'Struktur Produk', JUDUL_SP = ['Kode Produk', 'Nama Produk', 'Jenis', 'Kode Material', 'Nama Material / Proses', 'Qty per Pcs', 'Satuan', 'Dipakai di Proses', 'Dikerjakan', 'Upah per Pcs', 'Catatan', 'Diubah Oleh'];
var LAPP = 'Laporan Produksi', JUDUL_LP = ['Nomor Laporan', 'Tanggal', 'Dikerjakan', 'Divisi', 'Nama Karyawan / Makloon', 'No SO', 'Kode Produk', 'Nama Produk', 'Qty Order', 'Nama Proses', 'Level', 'Artikel', 'Jam Mulai', 'Jam Selesai', 'Total Jam', 'Bagus', 'Rijek', 'Total Output', 'Upah Dihitung', 'Tarif', 'Total Upah', 'Upah per Pcs', 'Catatan', 'Dibuat Oleh', 'Status', 'Jumlah Diambil']; // Status Dikerjakan: barangnya sudah diambil untuk dikerjakan, hasilnya belum dilaporkan, belum ada upah
var KERJA_ = ['Karyawan', 'Makloon'];
function sheetProd_(ss, nama, judul, ket, buat) {
  var sh = ss.getSheetByName(nama); if (sh && sh.getLastRow() > 3) { if (sh.getMaxColumns() < judul.length) sh.insertColumnsAfter(sh.getMaxColumns(), judul.length - sh.getMaxColumns()); for (var q = judul.length; q > 1 && !teks_(sh.getRange(3, q).getValue()); q--) sh.getRange(3, q).setValue(judul[q - 1]); return sheetBerjudul_(ss, nama, judul, 'Gudang'); } // kolom terakhir bisa baru ditambahkan
  if (!buat) return null; // sheet yang belum berisi mengikuti judul kolom terbaru
  sh = sh || ss.insertSheet(nama); sh.getRange(1, 1).setValue(nama); sh.getRange(2, 1).setValue(ket); sh.getRange(3, 1, 1, judul.length).setValues([judul]); sh.setFrozenRows(3); return sh;
}
function angkaOk_(n, maks) { return typeof n === 'number' && isFinite(n) && n >= 0 && n <= maks; }
function bacaStruktur_(ss, buat) {
  if (!sheetProd_(ss, STRUKTUR, JUDUL_SP, 'Diisi dari ERP: bahan dan proses untuk membuat 1 pcs. Jangan mengurutkan ulang barisnya.', buat)) return { l: [], sh: null, akhir: 0, tz: ss.getSpreadsheetTimeZone() };
  return bacaBaris_(ss, STRUKTUR, JUDUL_SP, function (r) { return {
    x: { nama: teks_(r[1]), catatan: teks_(r[10]), oleh: teks_(r[11]) },
    b: { j: teks_(r[2]) === 'Proses' ? 'P' : 'M', kode: teks_(r[3]), nama: teks_(r[4]), qty: Number(r[5]) || 0, satuan: teks_(r[6]), proses: teks_(r[7]), oleh: teks_(r[8]) === KERJA_[1] ? KERJA_[1] : KERJA_[0], upah: Number(r[9]) || 0 } }; });
}
function kirimStruktur_(l) { return JSON.stringify({ struktur: l.map(function (x) { return { kode: x.nomor, nama: x.nama, catatan: x.catatan, oleh: x.oleh, barang: x.barang }; }) }); }
function muatStruktur() { jaga_(); return kirimStruktur_(bacaStruktur_(fileLuar_('Warehouse')).l); }
function capStruktur_(x) { return [x.catatan].concat(x.barang.map(function (b) { return [b.j, b.kode, b.nama, b.qty, b.satuan, b.proses, b.oleh, b.upah].join('^'); })).join('~'); } // sama dengan cap di web (src/js/produksi.js)
/** isi: {struktur: {k: {kode, nama, catatan, barang, cek, hapus}}}. cek: cap isi yang terakhir dilihat, kosong untuk struktur baru. */
function simpanStruktur(isi) { jaga_();
  return terkunci_(function () {
    var ubah = JSON.parse(isi).struktur || {}, d = bacaStruktur_(fileLuar_('Warehouse'), 1), l = d.l, mat = null, tulis = {}, ringkas = [];
    Object.keys(ubah).forEach(function (k) {
      var u = ubah[k], kode = teks_(u.kode), x = l.filter(function (y) { return y.nomor === kode; })[0]; if (!kode) throw new Error('Pilih produknya.');
      if (x ? capStruktur_(x) !== (u.cek || '') : u.cek) throw new Error('Struktur ' + kode + ' baru saja diubah orang lain. Muat ulang halaman.');
      if (u.hapus) { if (!x) return; x.baris.forEach(function (n) { tulis[n] = null; }); l.splice(l.indexOf(x), 1); ringkas.push('Hapus struktur ' + kode); return; }
      if (!u.barang || !u.barang.length || u.barang.length > 200) throw new Error('Isi minimal satu material atau satu proses, paling banyak 200 baris.');
      if (teks_(u.catatan).length > 300) throw new Error('Catatan terlalu panjang.'); var ada = {}; mat = mat || petaMaterial_();
      var br = u.barang.map(function (b) {
        if (b.j === 'P') { var n = teks_(b.nama); if (!n || n.length > 80 || ada['p' + n]) throw new Error('Nama proses kosong atau ditulis dua kali.'); ada['p' + n] = 1; if (!angkaOk_(b.upah || 0, 1e9)) throw new Error('Upah ' + n + ' belum benar.');
          return { j: 'P', kode: '', nama: n, qty: 0, satuan: '', proses: '', oleh: b.oleh === KERJA_[1] ? KERJA_[1] : KERJA_[0], upah: dua_(b.upah || 0) }; }
        var m = mat[teks_(b.kode)], p = teks_(b.proses).slice(0, 80), s = teks_(b.satuan); if (!m) throw new Error(teks_(b.nama) + ' tidak ada di Database Material.'); if (m.kode === kode) throw new Error('Produk tidak boleh menjadi bahan untuk dirinya sendiri.');
        if (ada['m' + m.kode + '|' + p]) throw new Error(m.nama + ' ditulis dua kali di proses yang sama.'); ada['m' + m.kode + '|' + p] = 1;
        if (!angkaOk_(b.qty, 1e6) || !b.qty) throw new Error('Isi qty ' + m.nama + '.'); if (!s || s.length > 30) throw new Error('Satuan ' + m.nama + ' belum benar.');
        return { j: 'M', kode: m.kode, nama: teks_(b.nama).slice(0, 200) || m.nama, qty: Math.round(b.qty * 1e6) / 1e6, satuan: s, proses: p, oleh: KERJA_[0], upah: 0 };
      });
      ringkas.push((x ? 'Ubah struktur ' : 'Tambah struktur ') + kode); if (!x) l.push(x = { nomor: kode, baris: [] });
      x.nama = teks_(u.nama).slice(0, 200); x.catatan = teks_(u.catatan); x.oleh = SESI_.nama || SESI_.u; x.barang = br;
      while (x.baris.length > br.length) tulis[x.baris.pop()] = null; while (x.baris.length < br.length) x.baris.push(++d.akhir);
      br.forEach(function (b, i) { tulis[x.baris[i]] = b.j === 'P' ? [aman_(kode), aman_(x.nama), 'Proses', '', aman_(b.nama), '', '', '', b.oleh, b.upah || '', aman_(x.catatan), aman_(x.oleh)] : [aman_(kode), aman_(x.nama), 'Material', aman_(b.kode), aman_(b.nama), b.qty, aman_(b.satuan), aman_(b.proses), '', '', aman_(x.catatan), aman_(x.oleh)]; });
    });
    tulisPeta_(d.sh, tulis, JUDUL_SP.length); catat_('Struktur Produk', ringkas); SpreadsheetApp.flush(); return kirimStruktur_(l);
  });
}
function bacaProduksi_(ss, buat) {
  if (!sheetProd_(ss, LAPP, JUDUL_LP, 'Diisi dari ERP: hasil kerja setiap proses. Jangan mengurutkan ulang barisnya.', buat)) return { l: [], sh: null, akhir: 0, tz: ss.getSpreadsheetTimeZone() };
  return bacaBaris_(ss, LAPP, JUDUL_LP, function (r, tz) { var per = teks_(r[18]) === 'Per jam' ? 'jam' : 'pcs'; return {
    x: { tanggal: tanggal_(r[1], tz), kerja: teks_(r[2]) === KERJA_[1] ? KERJA_[1] : KERJA_[0], divisi: teks_(r[3]), nama: teks_(r[4]), mulai: teks_(r[12]), selesai: teks_(r[13]), per: per, tarif: per === 'jam' ? Number(r[19]) || 0 : 0, catatan: teks_(r[22]), oleh: teks_(r[23]), status: ['Batal', 'Dikerjakan'].indexOf(teks_(r[24])) < 0 ? 'Aktif' : teks_(r[24]) },
    b: { order: teks_(r[5]), kode: teks_(r[6]), produk: teks_(r[7]), qo: Number(r[8]) || 0, proses: teks_(r[9]), level: teks_(r[10]), artikel: teks_(r[11]), jam: Number(r[14]) || 0, bagus: Number(r[15]) || 0, rijek: Number(r[16]) || 0, tarif: per === 'pcs' ? Number(r[19]) || 0 : 0, upah: Number(r[20]) || 0, masuk: Number(r[25]) || 0 } }; });
}
function kirimProduksi_(l) { return JSON.stringify({ produksi: polos_(l, ['nomor', 'tanggal', 'kerja', 'divisi', 'nama', 'mulai', 'selesai', 'per', 'tarif', 'catatan', 'oleh', 'status', 'barang']) }); }
function muatProduksi() { jaga_(); return kirimProduksi_(bacaProduksi_(fileLuar_('Warehouse')).l); }
function capProduksi_(x) { return [x.tanggal, x.kerja, x.divisi, x.nama, x.mulai, x.selesai, x.per, x.tarif, x.catatan, x.status].concat(x.barang.map(function (b) { return [b.order, b.kode, b.qo, b.proses, b.level, b.artikel, b.bagus, b.rijek, b.tarif, b.masuk || 0].join('^'); })).join('~'); } // sama dengan cap di web
function jamKerja_(a, z) { var m = function (t) { t = t.split(':'); return Number(t[0]) * 60 + Number(t[1]); }; if (!a || !z) return 0; var n = m(z) - m(a); return dua_((n < 0 ? n + 1440 : n) / 60); } // lewat tengah malam: selesai di hari berikutnya
/** Jam dan upah setiap baris. Jam kerja satu laporan dibagi menurut jumlah output, selisih pembulatannya di baris terakhir. Sama dengan bagiL di web. */
function bagiProduksi_(x) {
  var J = jamKerja_(x.mulai, x.selesai), U = x.per === 'jam' ? dua_(J * x.tarif) : 0, t = 0, j = 0, u = 0, n = x.barang.length; x.barang.forEach(function (b) { t += b.bagus + b.rijek; });
  x.barang.forEach(function (b, i) { var p = (b.bagus + b.rijek) / t; b.jam = i === n - 1 ? dua_(J - j) : dua_(J * p); j += b.jam; if (x.per === 'jam') { b.upah = i === n - 1 ? dua_(U - u) : dua_(U * p); u += b.upah; } else b.upah = dua_(b.tarif * b.bagus); });
  return x; // upah per pcs hanya untuk yang bagus, sama dengan file South Legend
}
function periksaProduksi_(u, tz) {
  var x = { tanggal: teks_(u.tanggal), kerja: u.kerja === KERJA_[1] ? KERJA_[1] : KERJA_[0], divisi: teks_(u.divisi), nama: teks_(u.nama), mulai: teks_(u.mulai), selesai: teks_(u.selesai), per: u.per === 'jam' && u.kerja !== KERJA_[1] ? 'jam' : 'pcs', tarif: 0, catatan: teks_(u.catatan), status: u.status === 'Dikerjakan' ? 'Dikerjakan' : 'Aktif' }, mulai = x.status === 'Dikerjakan', J = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(x.tanggal)) throw new Error('Tanggal belum benar.'); cekHari_(x.tanggal, tz, 'produksi'); if (!x.nama || x.nama.length > 80) throw new Error('Isi nama yang mengerjakan.'); if (x.divisi.length > 60 || x.catatan.length > 500) throw new Error('Divisi atau catatan terlalu panjang.');
  if (x.mulai && !J.test(x.mulai) || x.selesai && !J.test(x.selesai) || !x.mulai !== !x.selesai) throw new Error('Isi jam mulai dan jam selesai.'); if (x.per === 'jam') { if (!angkaOk_(u.tarif || 0, 1e9)) throw new Error('Upah per jam belum benar.'); x.tarif = dua_(u.tarif || 0); }
  if (!u.barang || !u.barang.length || u.barang.length > 200) throw new Error('Isi 1 sampai 200 baris hasil kerja.');
  x.barang = u.barang.map(function (b, i) {
    var o = { order: teks_(b.order), kode: teks_(b.kode), produk: teks_(b.produk).slice(0, 200), qo: b.qo, proses: teks_(b.proses), level: teks_(b.level), artikel: teks_(b.artikel), bagus: b.bagus || 0, rijek: b.rijek || 0, tarif: x.per === 'pcs' && !mulai ? b.tarif || 0 : 0, masuk: b.masuk || 0 }, di = ' di baris ' + (i + 1) + '.';
    if (!o.order || o.order.length > 80) throw new Error('Isi No SO' + di); if (!o.kode || !o.produk) throw new Error('Pilih produk' + di); if (!angkaOk_(o.qo, 1e7) || !o.qo) throw new Error('Isi qty order' + di);
    if (!o.proses || o.proses.length > 80) throw new Error('Pilih proses' + di); if (o.level.length > 40 || o.artikel.length > 40) throw new Error('Level atau artikel terlalu panjang' + di);
    if (!angkaOk_(o.masuk, 1e7) || mulai && !o.masuk) throw new Error('Isi jumlah yang dikerjakan' + di); if (mulai) o.bagus = o.rijek = 0; else if (!angkaOk_(o.bagus, 1e7) || !angkaOk_(o.rijek, 1e7) || !(o.bagus + o.rijek)) throw new Error('Isi jumlah bagus atau rijek' + di); if (!angkaOk_(o.tarif, 1e9)) throw new Error('Harga per pcs belum benar' + di);
    o.qo = tiga_(o.qo); o.bagus = tiga_(o.bagus); o.rijek = tiga_(o.rijek); o.masuk = tiga_(o.masuk); o.tarif = dua_(o.tarif); return o;
  });
  return bagiProduksi_(x);
}
/** Pesanan Produksi yang masih berlaku, dengan jumlah setiap barang dalam satuan terkecil. */
function pesananProduksi_(nomor, L) {
  var x = (L || bacaSo_(fileLuar_('Sales Order')).l).filter(function (y) { return y.nomor === nomor; })[0], g = {}, mat;
  if (!x || !diproduksi_(x)) throw new Error(nomor + ' tidak ada di Pesanan Produksi.'); if (x.status !== 'Baru') throw new Error(nomor + (x.status === 'Batal' ? ' sudah dibatalkan.' : ' sudah ditandai selesai.')); mat = petaMaterial_();
  x.barang.forEach(function (b) { var m = mat[b.kode], k = m && rapat_(b.satuan) === rapat_(m.satuan) ? { uk: m.uk || konv_(m.satuan).uk, kv: m.kv || konv_(m.satuan).kv } : konv_(b.satuan), o = g[b.kode] = g[b.kode] || { nama: b.nama, us: k.uk, qs: 0 }; o.qs = tiga_(o.qs + b.qty * k.kv); });
  return { x: x, g: g };
}
/** Pesanan yang sudah dikerjakan tidak bisa dibatalkan. Kalau isinya diubah, barang yang sudah dilaporkan harus tetap ada. */
function dipakaiProduksi_(nomor, mau, barang) {
  var ss = fileLuar_('Warehouse'), cek = function (no, l) { l.forEach(function (b) { if (!barang || !barang.some(function (y) { return y.kode === b.kode; })) throw new Error(nomor + ' tidak bisa ' + mau + ', karena ' + (barang ? b.kode + ' sudah ada di ' : 'sudah dikerjakan di ') + no + '.'); }); };
  bacaProduksi_(ss).l.forEach(function (x) { if (x.status !== 'Batal') cek(x.nomor, x.barang.filter(function (b) { return b.order === nomor; })); }); bacaKirim_(ss).l.forEach(function (x) { if (x.status !== 'Batal' && x.order === nomor) cek(x.nomor, x.barang); });
}
/**
 * Modal barang jadi satu pesanan: (kode, qty) => nilai. Upah dihitung per barang; bahan yang diambil untuk pesanan itu dibagi menurut qty dikali HPP di Database Produk (atau qty saja).
 * Penerimaan sebagian mendapat bagian menurut qty, dan yang terakhir menghabiskan sisanya. Kalau pesanannya sudah ditutup kiriman terakhir, biayanya dibagi ke yang benar-benar dikirim, jadi biaya barang rijek ikut ditanggung barang yang jadi. Sama dengan modalJadi di web (src/js/produksi.js).
 */
function biayaProduksi_(ss, order, masuk, kirim) {
  var P = pesananProduksi_(order), g = P.g, kode = Object.keys(g), hpp = {}, nomor = {}, bahan = 0, w = 0, asal = {};
  semuaProduk_().produk.forEach(function (p) { if (g[p.kode]) hpp[p.kode] = Number(p.hpp) || 0; }); var pakai = kode.every(function (k) { return hpp[k] > 0; });
  kode.forEach(function (k) { var o = g[k]; o.w = o.qs * (pakai ? hpp[k] : 1); w += o.w; o.upah = o.pindah = o.jadi = 0; });
  bacaKeluar_(ss).l.forEach(function (x) { if (x.jenis === 'Produksi' && x.status === 'Keluar' && x.order === order) { asal[x.nomor] = 1; x.barang.forEach(function (b) { if (b.kredit !== 'Tanpa jurnal') bahan += b.nilai; }); } });
  bacaRetur_(ss).l.forEach(function (x) { if (x.status === 'Selesai' && x.jenis === 'Produksi' && asal[x.asal]) x.barang.forEach(function (b) { bahan -= b.nilai; }); });
  bacaProduksi_(ss).l.forEach(function (x) { if (x.status === 'Aktif') x.barang.forEach(function (b) { if (b.order === order && g[b.kode]) g[b.kode].upah += b.upah; }); });
  kirim.forEach(function (x) { if (x.order === order) nomor[x.nomor] = 1; });
  masuk.forEach(function (x) { if (x.status === 'Diterima' && nomor[x.po]) x.barang.forEach(function (b) { var o = g[b.kode]; if (o) { o.pindah += b.nilai; o.jadi = tiga_(o.jadi + b.qty); } }); });
  if (kirim.some(function (x) { return x.order === order && x.akhir && x.status !== 'Batal'; })) { w = 0; kode.forEach(function (k) { g[k].qs = 0; });
    kirim.forEach(function (x) { if (x.order === order && x.status !== 'Batal') x.barang.forEach(function (b) { if (g[b.kode]) g[b.kode].qs = tiga_(g[b.kode].qs + b.qty); }); });
    kode.forEach(function (k) { var o = g[k]; o.w = o.qs * (pakai ? hpp[k] : 1); w += o.w; if (!o.qs) { bahan += o.upah; o.upah = 0; } }); }
  return function (k, q) { var o = g[k]; if (!o) throw new Error(k + ' tidak ada di ' + order + '.'); var sisa = Math.max(0, o.upah + bahan * o.w / w - o.pindah), kurang = tiga_(o.qs - o.jadi), n = Math.max(0, Math.round(q >= kurang ? sisa : sisa * q / kurang)); o.pindah += n; o.jadi = tiga_(o.jadi + q); return n; };
}
/** isi: {produksi: {k: {...}}}. buat: laporan baru; isi: true mengganti isinya; selain itu hanya mengubah status. */
function simpanProduksi(isi) { jaga_();
  return terkunci_(function () {
    var ubah = JSON.parse(isi).produksi || {}, d = bacaProduksi_(fileLuar_('Warehouse'), 1), l = d.l, tulis = {}, ringkas = [], LSO = null;
    Object.keys(ubah).forEach(function (k) {
      var u = ubah[k], x = l.filter(function (y) { return y.nomor === teks_(u.nomor); })[0];
      if (!u.buat && !x) throw new Error(u.nomor + ' tidak ditemukan. Muat ulang halaman.'); if (!u.buat && u.cek && capProduksi_(x) !== u.cek) throw new Error(x.nomor + ' baru saja diubah orang lain. Muat ulang halaman.'); if (!u.buat && x.status !== 'Dikerjakan') kunciP_(x.tanggal, x.nomor);
      if (u.buat || u.isi) {
        if (!u.buat && x.status === 'Batal') throw new Error(x.nomor + ' sudah dibatalkan, jadi tidak bisa diubah.'); if (!u.buat) u.kerja = x.kerja; var c = periksaProduksi_(u, d.tz), PS = {}; LSO = LSO || bacaSo_(fileLuar_('Sales Order')).l; c.barang.forEach(function (b) { var p = PS[b.order] = PS[b.order] || pesananProduksi_(b.order, LSO); if (!p.g[b.kode]) throw new Error(b.produk + ' tidak ada di ' + b.order + '.'); });
        if (u.buat) { c.nomor = nomorUrut_(c.kerja === KERJA_[1] ? 'OUT' : 'LPR', c.tanggal, teks_(u.nomor), l); c.oleh = SESI_.nama || SESI_.u; c.baris = []; l.push(c); x = c; } else Object.keys(c).forEach(function (f) { x[f] = c[f]; });
        while (x.baris.length > x.barang.length) tulis[x.baris.pop()] = null; while (x.baris.length < x.barang.length) x.baris.push(++d.akhir); ringkas.push((u.buat ? 'Tambah ' : 'Ubah ') + x.nomor + ' (' + x.nama + ', ' + x.barang.length + ' baris)');
      } else { if (['Aktif', 'Dikerjakan', 'Batal'].indexOf(u.status) < 0) throw new Error('Status belum benar.'); x.status = u.status === 'Batal' ? 'Batal' : x.barang.some(function (b) { return b.bagus + b.rijek; }) ? 'Aktif' : 'Dikerjakan'; ringkas.push(x.nomor + ' menjadi ' + x.status); }
      var h = Utilities.parseDate(x.tanggal, d.tz, 'yyyy-MM-dd');
      x.barang.forEach(function (b, i) { var o = tiga_(b.bagus + b.rijek), t = x.per === 'jam' ? x.tarif : b.tarif; tulis[x.baris[i]] = [aman_(x.nomor), h, x.kerja, aman_(x.divisi), aman_(x.nama), aman_(b.order), aman_(b.kode), aman_(b.produk), b.qo, aman_(b.proses), aman_(b.level), aman_(b.artikel), aman_(x.mulai), aman_(x.selesai), b.jam || '', b.bagus, b.rijek || '', o, x.per === 'jam' ? 'Per jam' : 'Per pcs', t || '', b.upah || '', b.upah && o ? dua_(b.upah / o) : '', aman_(x.catatan), aman_(x.oleh), x.status, b.masuk || '']; });
    });
    tulisPeta_(d.sh, tulis, JUDUL_LP.length); catat_('Laporan Produksi', ringkas); SpreadsheetApp.flush(); return kirimProduksi_(l);
  });
}

// ========== Kirim ke Gudang ==========
// Hasil packing yang dikirim ke gudang, satu nomor FG untuk satu pesanan produksi. Belum menambah stok dan belum menjadi jurnal: itu terjadi saat gudang menerimanya di Barang Masuk.
var KIRIMG = 'Kirim ke Gudang', JUDUL_FG = ['Nomor FG', 'Tanggal', 'No SO', 'Kode Produk', 'Nama Produk', 'Qty', 'Satuan', 'Pengirim', 'Catatan', 'Dibuat Oleh', 'Status', 'Kiriman Terakhir'], PRODUKSI_ = 'Produksi sendiri';
function dariProduksi_(x) { return /^FG\d{16}$/.test(x.po); }
function bacaKirim_(ss, buat) {
  if (!sheetProd_(ss, KIRIMG, JUDUL_FG, 'Diisi dari ERP: hasil produksi yang dikirim ke gudang. Jangan mengurutkan ulang barisnya.', buat)) return { l: [], sh: null, akhir: 0, tz: ss.getSpreadsheetTimeZone() };
  return bacaBaris_(ss, KIRIMG, JUDUL_FG, function (r, tz) { return {
    x: { tanggal: tanggal_(r[1], tz), order: teks_(r[2]), pengirim: teks_(r[7]), catatan: teks_(r[8]), oleh: teks_(r[9]), status: teks_(r[10]) === 'Batal' ? 'Batal' : 'Dikirim', akhir: teks_(r[11]) === 'Ya' },
    b: { kode: teks_(r[3]), nama: teks_(r[4]), qty: Number(r[5]) || 0, satuan: teks_(r[6]) } }; });
}
function kirimKirim_(l) { return JSON.stringify({ kirim: polos_(l, ['nomor', 'tanggal', 'order', 'pengirim', 'catatan', 'oleh', 'status', 'akhir', 'barang']) }); }
function muatKirim() { jaga_(); return kirimKirim_(bacaKirim_(fileLuar_('Warehouse')).l); }
/** isi: {kirim: {k: {...}}}. buat: kiriman baru; selain itu hanya mengubah status. */
function simpanKirim(isi) { jaga_();
  return terkunci_(function () {
    var ubah = JSON.parse(isi).kirim || {}, ss = fileLuar_('Warehouse'), d = bacaKirim_(ss, 1), l = d.l, tulis = {}, ringkas = [];
    var tutup = function (order, x) { var y = l.filter(function (y) { return y !== x && y.order === order && y.akhir && y.status !== 'Batal'; })[0]; if (y) throw new Error(y.nomor + ' sudah menjadi kiriman terakhir ' + order + '. Batalkan ' + y.nomor + ' dulu.'); };
    Object.keys(ubah).forEach(function (k) {
      var u = ubah[k], x = l.filter(function (y) { return y.nomor === teks_(u.nomor); })[0];
      if (!u.buat) {
        if (!x) throw new Error(u.nomor + ' tidak ditemukan. Muat ulang halaman.'); if (u.status !== 'Dikirim' && u.status !== 'Batal') throw new Error('Status belum benar.'); if (u.cek && x.status !== u.cek) throw new Error('Status ' + x.nomor + ' baru saja diubah orang lain. Muat ulang halaman.');
        if (u.status === 'Batal') { var t = bacaMasuk_(ss).l.filter(function (y) { return y.po === x.nomor && y.status === 'Diterima'; })[0]; if (t) throw new Error(x.nomor + ' sudah diterima gudang di ' + t.nomor + '. Batalkan ' + t.nomor + ' dulu.'); } else pesananProduksi_(x.order);
        if (u.status !== x.status) kunciP_(x.tanggal, x.nomor); x.status = u.status; tutup(x.order, x); if (x.akhir === undefined) x.akhir = false; ringkas.push(x.nomor + ' menjadi ' + u.status);
      } else {
        var c = { nomor: teks_(u.nomor), tanggal: teks_(u.tanggal), order: teks_(u.order), pengirim: teks_(u.pengirim), catatan: teks_(u.catatan), oleh: SESI_.nama || SESI_.u, status: 'Dikirim', baris: [], barang: [] }, ada = {};
        if (!/^\d{4}-\d{2}-\d{2}$/.test(c.tanggal)) throw new Error('Tanggal belum benar.'); cekHari_(c.tanggal, d.tz, 'kirim'); if (c.pengirim.length > 80 || c.catatan.length > 500) throw new Error('Isian terlalu panjang.');
        var P = pesananProduksi_(c.order); tutup(c.order); if (!u.barang || !u.barang.length || u.barang.length > 300) throw new Error('Isi jumlah barang yang dikirim.');
        c.barang = u.barang.map(function (b) { var kd = teks_(b.kode), o = P.g[kd]; if (!o || ada[kd]) throw new Error(kd + ' tidak ada di ' + c.order + '.'); ada[kd] = 1; if (!angkaOk_(b.qty, 1e7) || !b.qty) throw new Error('Jumlah ' + o.nama + ' belum benar.'); return { kode: kd, nama: o.nama, qty: tiga_(b.qty), satuan: o.us }; });
        c.akhir = !!u.akhir || Object.keys(P.g).every(function (kd) { var q = 0; l.concat(c).forEach(function (y) { if (y.order === c.order && y.status !== 'Batal') y.barang.forEach(function (b) { if (b.kode === kd) q = tiga_(q + b.qty); }); }); return q >= P.g[kd].qs; }); // semua yang dipesan sudah dikirim: otomatis kiriman terakhir
        c.nomor = nomorUrut_('FG', c.tanggal, c.nomor, l); while (c.baris.length < c.barang.length) c.baris.push(++d.akhir); l.push(c); x = c; ringkas.push('Tambah ' + c.nomor + ' (' + c.order + ', ' + c.barang.length + ' barang)');
      }
      var h = Utilities.parseDate(x.tanggal, d.tz, 'yyyy-MM-dd'); x.barang.forEach(function (b, i) { tulis[x.baris[i]] = [aman_(x.nomor), h, aman_(x.order), aman_(b.kode), aman_(b.nama), b.qty, aman_(b.satuan), aman_(x.pengirim), aman_(x.catatan), aman_(x.oleh), x.status, x.akhir ? 'Ya' : '']; });
    });
    tulisPeta_(d.sh, tulis, JUDUL_FG.length); catat_('Kirim ke Gudang', ringkas); SpreadsheetApp.flush(); return kirimKirim_(l);
  });
}

// ========== Database Karyawan ==========
// Sheet Database Karyawan di file 01 mengikuti South Legend: karyawan dan makloon dalam satu daftar, dibedakan kolom Status. Dua kolom ditambahkan ERP: Upah per Minggu dan Aktif.
// Data pribadi (tempat dan tanggal lahir, alamat, rekening) tidak pernah dikirim ke web dan tidak diubah dari sini.
var KARYAWAN = 'Database Karyawan', JUDUL_KR = ['Nama Karyawan', 'Divisi', 'Tempat Lahir', 'Tanggal Lahir', 'Alamat', 'Nama Bank', 'Nomor Rekening', 'Status', 'Nama Rekening', 'Tanggal Masuk'], TAMBAH_KR = ['Upah per Minggu', 'Aktif'];
function bacaKaryawan_(buat, tambah) { // tambah: kolom HRIS yang dibuat kalau belum ada (Sdm.gs)
  var ss = induk_(), sh = ss.getSheetByName(KARYAWAN); if (!sh) { if (!buat) return { l: [], akhir: 0 }; sh = ss.insertSheet(KARYAWAN); sh.getRange(1, 1).setValue('Database Karyawan & Vendor'); sh.getRange(3, 1, 1, JUDUL_KR.length).setValues([JUDUL_KR]); sh.setFrozenRows(3); }
  var lebar = Math.max(JUDUL_KR.length, sh.getLastColumn()), j = sh.getRange(3, 1, 1, lebar).getValues()[0].map(teks_), k = {}; while (j.length && !j[j.length - 1]) j.pop();
  ['Nama Karyawan', 'Divisi', 'Status'].concat(TAMBAH_KR, tambah || []).forEach(function (n) { var i = j.indexOf(n); if (i < 0) { if (['Nama Karyawan', 'Divisi', 'Status'].indexOf(n) >= 0) throw new Error('Judul kolom sheet ' + KARYAWAN + ' berubah. Kolom ' + n + ' tidak ditemukan di baris 3.'); if (!buat) return; i = j.length; j.push(n); if (sh.getMaxColumns() < i + 1) sh.insertColumnsAfter(sh.getMaxColumns(), i + 1 - sh.getMaxColumns()); sh.getRange(3, i + 1).setValue(n); } k[n] = i; }); j.forEach(function (n, i) { if (n && k[n] === undefined) k[n] = i; });
  var n = Math.max(0, akhirKolom_(sh, k['Nama Karyawan'] + 1) - AWAL + 1), ada = {}, l = [];
  if (n) sh.getRange(AWAL, 1, n, j.length).getValues().forEach(function (r, i) {
    var nama = teks_(r[k['Nama Karyawan']]), x = nama.toLowerCase(); if (!nama || ada[x]) return; ada[x] = 1; var s = teks_(r[k['Status']]), a = k['Aktif'] === undefined ? '' : teks_(r[k['Aktif']]);
    l.push({ nama: nama, divisi: teks_(r[k['Divisi']]), jenis: /^(vendor|makloon|maklon)$/i.test(s) ? KERJA_[1] : KERJA_[0], minggu: k['Upah per Minggu'] === undefined ? 0 : Number(r[k['Upah per Minggu']]) || 0, aktif: !/^(tidak|nonaktif|false)$/i.test(a), baris: i + 1, r: r });
  });
  return { l: l, sh: sh, k: k, akhir: n };
}
/** Upah hanya dikirim ke akun yang membuat Laporan Produksi: upah per jam yang berlaku per tanggal (dari Data Gaji), atau upah per minggu yang lama. */
function kirimKaryawan_(l) {
  var K = ['nama', 'divisi', 'jenis', 'aktif', 'masuk', 'keluar', 'wajib', 'jadwal', 'lokasi', 'hp']; if (SESI_ && (SESI_.semua || (SESI_.menu || []).indexOf('produksi') >= 0)) { K.push('minggu', 'uj'); var R = bacaDg_().l; l.forEach(function (x) { var n = x.nama.toLowerCase(); x.uj = R.filter(function (y) { return y.dasar === 'jam' && y.nama.toLowerCase() === n; }).map(function (y) { return [y.t, y.tarif]; }); if (!x.uj.length) delete x.uj; }); }
  return JSON.stringify({ karyawan: polos_(l, K) });
}
function muatKaryawan() { jaga_(); return kirimKaryawan_(sdmKaryawan_().l); }
/** isi: {karyawan: {k: {nama, divisi, jenis, minggu, aktif, asal, hapus}}}. asal: nama yang diubah atau dihapus, kosong untuk yang baru. */
function simpanKaryawan(isi) { jaga_();
  return terkunci_(function () {
    var ubah = JSON.parse(isi).karyawan || {}, d = sdmKaryawan_(Object.keys(ubah).some(function (k) { return ubah[k].sdm; }) ? KR_ABSEN : []), l = d.l, ringkas = [], sama = function (a, b) { return a.toLowerCase() === b.toLowerCase(); }, L = null, dipakai = function (n) { if (!L) L = bacaProduksi_(fileLuar_('Warehouse')).l; return L.some(function (x) { return sama(x.nama, n); }) || dipakaiSdm_(n); };
    Object.keys(ubah).forEach(function (key) {
      var u = ubah[key], asal = teks_(u.asal), n = teks_(u.nama), x = asal && l.filter(function (y) { return sama(y.nama, asal); })[0]; if (asal && !x) throw new Error(asal + ' tidak ditemukan. Muat ulang halaman.');
      if (u.hapus) { if (!x) return; if (dipakai(x.nama)) throw new Error(x.nama + ' sudah ada di laporan produksi, absensi, atau gaji, jadi tidak bisa dihapus. Nonaktifkan saja.'); d.sh.deleteRow(AWAL + x.baris - 1); l.splice(l.indexOf(x), 1); l.forEach(function (y) { if (y.baris > x.baris) y.baris--; }); d.akhir--; ringkas.push('Hapus ' + x.nama); return; }
      if (!n || n.length > 80) throw new Error('Isi nama, paling panjang 80 huruf.'); if (teks_(u.divisi).length > 60) throw new Error('Divisi terlalu panjang.'); if (!angkaOk_(u.minggu || 0, 1e9)) throw new Error('Upah per minggu belum benar.');
      if (l.some(function (y) { return y !== x && sama(y.nama, n); })) throw new Error(n + ' sudah ada di Database Karyawan.'); if (x && !sama(x.nama, n) && dipakai(x.nama)) throw new Error(x.nama + ' sudah ada di laporan produksi, absensi, atau gaji, jadi namanya tidak bisa diganti.');
      if (!x) { x = { baris: ++d.akhir }; l.push(x); siapkan_(d.sh, x.baris); }
      x.nama = n; x.divisi = teks_(u.divisi); x.jenis = u.jenis === KERJA_[1] ? KERJA_[1] : KERJA_[0]; if (u.minggu !== undefined || x.minggu === undefined) x.minggu = dua_(u.minggu || 0); x.aktif = u.aktif !== false;
      var isiK = { 'Nama Karyawan': aman_(x.nama), 'Divisi': aman_(x.divisi), 'Status': x.jenis, 'Upah per Minggu': x.minggu || '', 'Aktif': x.aktif ? 'Ya' : 'Tidak' }, S = isiSdm_(u, zona_()), cb = {}; cb[x.baris] = x.nama; capBaris_(d.sh, 1, [d.k['Nama Karyawan'] + 1], cb); Object.keys(S).forEach(function (c) { isiK[c] = S[c]; }); tulisKr_(d, x, isiK); if (u.sdm) { x.masuk = teks_(u.sdm.masuk); x.keluar = teks_(u.sdm.keluar); x.wajib = u.sdm.wajib !== false; x.jadwal = teks_(u.sdm.jadwal); x.lokasi = teks_(u.sdm.lokasi); }
      ringkas.push((asal ? 'Ubah ' : 'Tambah ') + x.nama + (x.aktif ? '' : ', nonaktif'));
    });
    catat_('Database Karyawan', ringkas); SpreadsheetApp.flush(); return kirimKaryawan_(l);
  });
}

// ========== Aset ==========
// Sheet Aset di file Buku Kas & Bank, satu baris satu aset di PO aset. Asetnya lahir saat PO-nya diterima, jadi setiap aset selalu punya PO.
// Jurnal penerimaan dan penyusutan garis lurus disusun di web (src/js/aset.js), tidak ditulis di sheet.
var ASET = 'Aset', JUDUL_AS = ['Nomor PO', 'Tanggal PO', 'Kode Vendor', 'Nama Vendor', 'Jatuh Tempo (Hari)', 'Cara Bayar', 'Catatan', 'Status', 'Tanggal Diterima', 'Kode Aset', 'Nama Aset', 'Akun Aset', 'Qty', 'Harga / Unit', 'PPN %', 'PPN', 'Total', 'Umur (Tahun)', 'Nilai Sisa', 'Dibuat Oleh'], CARA_AS = ['Hutang', 'Kas & Bank'];
function sheetAset_(ss, buat) {
  var sh = ss.getSheetByName(ASET); if (sh) return sheetBerjudul_(ss, ASET, JUDUL_AS, 'Buku Kas & Bank'); if (!buat) return null;
  sh = ss.insertSheet(ASET); sh.getRange(1, 1).setValue('Aset'); sh.getRange(2, 1).setValue('Diisi dari ERP, satu baris satu aset. Penyusutannya dihitung otomatis di ERP.');
  sh.getRange(3, 1, 1, JUDUL_AS.length).setValues([JUDUL_AS]); sh.setFrozenRows(3); return sh;
}
function bacaAset_(ss, buat) {
  if (!sheetAset_(ss, buat)) return { l: [], sh: null, akhir: 0, tz: ss.getSpreadsheetTimeZone() };
  return bacaBaris_(ss, ASET, JUDUL_AS, function (r, tz) { return {
    x: { tanggal: tanggal_(r[1], tz), vk: teks_(r[2]), vendor: teks_(r[3]), hari: Number(r[4]) || 0, cara: teks_(r[5]) === CARA_AS[1] ? CARA_AS[1] : CARA_AS[0], catatan: teks_(r[6]), status: teks_(r[7]) || 'Menunggu', terima: tanggal_(r[8], tz), oleh: teks_(r[19]) },
    b: { kode: teks_(r[9]), nama: teks_(r[10]), akun: teks_(r[11]), qty: Number(r[12]) || 0, harga: Number(r[13]) || 0, ppnp: Number(r[14]) || 0, umur: Number(r[17]) || 0, sisa: Number(r[18]) || 0 } }; }, 'Buku Kas & Bank');
}
function nilaiAset_(b) { var j = Math.round(b.qty * b.harga), p = Math.round(j * b.ppnp / 100); return { jml: j, ppn: p, total: j + p }; } // sama dengan nilai di web
function totalAset_(x) { return x.barang.reduce(function (a, b) { return a + nilaiAset_(b).total; }, 0); }
function kirimAset_(l) {
  var S = l.length ? petaSetuju_('po', fileLuar_('Purchase Order')) : null;
  return JSON.stringify({ aset: polos_(l, ['nomor', 'tanggal', 'vk', 'vendor', 'hari', 'cara', 'catatan', 'status', 'terima', 'oleh', 'barang']).map(function (x) { x.setuju = S({ nomor: x.nomor, status: x.status === 'Diterima' ? 'Disetujui' : x.status }, x.barang.reduce(function (a, b) { return a + nilaiAset_(b).total; }, 0)); return x; }) });
}
function muatAset() { jaga_(); return kirimAset_(bacaAset_(fileLuar_('Buku Kas & Bank')).l); }
function periksaUmur_(b, akun) {
  if (typeof b.umur !== 'number' || b.umur % 1 || b.umur < 0 || b.umur > 50) throw new Error('Umur ' + b.nama + ' harus 0 sampai 50 tahun.');
  if (typeof b.sisa !== 'number' || !(b.sisa >= 0) || b.sisa > nilaiAset_(b).jml) throw new Error('Nilai sisa ' + b.nama + ' tidak boleh lebih besar dari harganya.');
}
function periksaAset_(u, coa, tz) {
  var x = { tanggal: teks_(u.tanggal), vk: teks_(u.vk), vendor: teks_(u.vendor), hari: u.hari || 0, cara: teks_(u.cara), catatan: teks_(u.catatan), status: 'Menunggu', terima: '' }, ok = function (n, m) { return typeof n === 'number' && isFinite(n) && n > 0 && n <= m; };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(x.tanggal)) throw new Error('Tanggal PO belum benar.'); cekHari_(x.tanggal, tz, 'PO');
  if (!x.vendor || x.vendor.length > 120 || x.catatan.length > 500) throw new Error('Vendor kosong atau isian terlalu panjang.');
  if (CARA_AS.indexOf(x.cara) < 0) throw new Error('Pilih cara bayarnya.'); if (x.hari % 1 || x.hari < 0 || x.hari > 365) throw new Error('Jatuh tempo harus 0 sampai 365 hari.');
  if (!u.barang || !u.barang.length || u.barang.length > 100) throw new Error('PO harus berisi 1 sampai 100 aset.');
  x.barang = u.barang.map(function (b) {
    var a = coa.akun.filter(function (a) { return a.account === 'Sub' && a.kode === kodeAkun_(b.akun); })[0], o = { kode: '', nama: teks_(b.nama), qty: b.qty, harga: b.harga, ppnp: x.cara === CARA_AS[0] ? b.ppnp || 0 : 0, umur: b.umur, sisa: b.sisa || 0 };
    if (!o.nama || o.nama.length > 150) throw new Error('Isi nama aset, paling panjang 150 huruf.'); if (!a || !/^1\.[23]-1-/.test(a.kode)) throw new Error('Pilih akun aset untuk ' + o.nama + '.');
    if (!ok(o.qty, 1e6) || !ok(o.harga, 1e12) || typeof o.ppnp !== 'number' || o.ppnp < 0 || o.ppnp > 100) throw new Error('Jumlah atau harga ' + o.nama + ' belum benar.');
    o.qty = tiga_(o.qty); o.harga = dua_(o.harga); o.akun = a.kode + ' | ' + a.nama; periksaUmur_(o); return o;
  }); return x;
}
/** isi: {aset: {k: {nomor, ...}}}. buat/barang: PO baru atau diubah; status: persetujuan; terima: tanggal barang datang; buka: batal terima; susut: {kode, nama, umur, sisa}. cek: status sebelum diubah. */
function simpanAset(isi) { jaga_();
  return terkunci_(function () {
    var ubah = JSON.parse(isi).aset || {}, d = bacaAset_(fileLuar_('Buku Kas & Bank'), 1), l = d.l, coa = null, tulis = {}, ringkas = [], catatan = [], hari = function (t) { return t ? Utilities.parseDate(t, d.tz, 'yyyy-MM-dd') : ''; };
    var urut = 0; l.forEach(function (x) { x.barang.forEach(function (b) { var m = /^AST-(\d+)$/.exec(b.kode); if (m) urut = Math.max(urut, Number(m[1])); }); });
    Object.keys(ubah).forEach(function (k) {
      var u = ubah[k], x = l.filter(function (x) { return x.nomor === teks_(u.nomor); })[0], total = function (x) { return x.barang.reduce(function (a, b) { return a + nilaiAset_(b).total; }, 0); };
      if (!u.buat && !x) throw new Error(u.nomor + ' tidak ditemukan. Muat ulang halaman.');
      if (!u.buat && u.cek && x.status !== u.cek) throw new Error('Status ' + x.nomor + ' baru saja diubah orang lain menjadi ' + x.status + '. Muat ulang halaman.');
      if (u.susut) {
        var b = x.barang.filter(function (b) { return b.kode && b.kode === teks_(u.susut.kode); })[0]; if (!b || x.status !== 'Diterima') throw new Error('Aset tidak ditemukan. Muat ulang halaman.'); if (u.susut.umur !== b.umur || (u.susut.sisa || 0) !== (b.sisa || 0)) kunciP_(x.terima, b.kode + ' diterima dan');
        var c = { nama: teks_(u.susut.nama), qty: b.qty, harga: b.harga, ppnp: b.ppnp, umur: u.susut.umur, sisa: u.susut.sisa || 0 }; if (!c.nama || c.nama.length > 150) throw new Error('Isi nama aset, paling panjang 150 huruf.'); periksaUmur_(c);
        ringkas.push('Ubah ' + b.kode + ' ' + c.nama + ': umur ' + b.umur + ' menjadi ' + c.umur + ' tahun, nilai sisa ' + b.sisa + ' menjadi ' + c.sisa); b.nama = c.nama; b.umur = c.umur; b.sisa = c.sisa;
      } else if (u.barang) {
        if (x && !u.buat && ['Menunggu', 'Ditolak'].indexOf(x.status) < 0) throw new Error(x.nomor + ' sudah ' + x.status.toLowerCase() + ', jadi tidak bisa diubah.');
        coa = coa || bacaCoa_(sheet_()); var y = periksaAset_(u, coa, d.tz), awalan = 'POA' + y.tanggal.replace(/-/g, '');
        if (u.buat) { var n = 0; l.forEach(function (z) { if (z.nomor.indexOf(awalan) === 0) n = Math.max(n, Number(z.nomor.slice(11)) || 0); }); y.nomor = awalan + ('0000000' + (n + 1)).slice(-8); y.baris = []; y.oleh = SESI_.nama || SESI_.u; l.push(y); }
        else { y.nomor = x.nomor; y.baris = x.baris; y.oleh = x.oleh; l[l.indexOf(x)] = y; }
        while (y.baris.length > y.barang.length) tulis[y.baris.pop()] = null; while (y.baris.length < y.barang.length) y.baris.push(++d.akhir);
        x = y; catatan.push([x.nomor, u.buat ? 'Diajukan' : 'Diubah', '']); ringkas.push((u.buat ? 'Tambah ' : 'Ubah ') + x.nomor + ' (' + x.vendor + ', ' + x.barang.length + ' aset, total ' + total(x) + ')');
      } else if (u.terima) {
        if (x.status !== 'Disetujui') throw new Error(x.nomor + ' belum disetujui, jadi belum bisa diterima.'); var t = teks_(u.terima); if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) throw new Error('Tanggal diterima belum benar.'); cekHari_(t, d.tz, 'diterima');
        if (t < x.tanggal) throw new Error('Tanggal diterima tidak boleh sebelum tanggal PO.');
        x.status = 'Diterima'; x.terima = t; x.barang.forEach(function (b) { if (!b.kode) b.kode = 'AST-' + ('000' + (++urut)).slice(-Math.max(4, String(urut).length)); }); ringkas.push(x.nomor + ' diterima ' + balikTgl_(t) + ': ' + x.barang.map(function (b) { return b.kode; }).join(', '));
      } else if (u.buka) {
        if (x.status !== 'Diterima') throw new Error(x.nomor + ' belum diterima.'); kunciP_(x.terima, x.nomor); if (!bolehBuka_('po', aturSetuju_())) throw new Error('Hanya pemberi persetujuan yang bisa membatalkan penerimaan ' + x.nomor + '.');
        x.status = 'Disetujui'; x.terima = ''; ringkas.push('Penerimaan ' + x.nomor + ' dibatalkan');
      } else {
        if (['Menunggu', 'Disetujui', 'Ditolak', 'Batal'].indexOf(u.status) < 0) throw new Error('Status belum benar.'); if (x.status === 'Diterima') throw new Error(x.nomor + ' sudah diterima. Batalkan penerimaannya dulu.');
        x.status = putuskan_('po', x, u, total(x), catatan); ringkas.push(x.nomor + ' ' + teksPutusan_(u, x));
      }
      x.barang.forEach(function (b, i) { var h = nilaiAset_(b); tulis[x.baris[i]] = [aman_(x.nomor), hari(x.tanggal), aman_(x.vk), aman_(x.vendor), x.hari, aman_(x.cara), aman_(x.catatan), x.status, hari(x.terima), aman_(b.kode), aman_(b.nama), aman_(b.akun), b.qty, b.harga, b.ppnp || '', h.ppn || '', h.total, b.umur, b.sisa || '', aman_(x.oleh)]; });
    });
    tulisPeta_(d.sh, tulis, JUDUL_AS.length); tulisSetuju_(fileLuar_('Purchase Order'), catatan); kabari_('po', fileLuar_('Purchase Order'), catatan, l, { nama: 'PO aset', buka: 'aset', menu: 'aset', total: totalAset_, info: function (x) { return [['Vendor', x.vendor], ['Total', rpTeks_(totalAset_(x))]]; } }); catat_('Aset', ringkas); SpreadsheetApp.flush();
    return kirimAset_(l);
  });
}

// ========== Jurnal Manual ==========
// Untuk jurnal yang tidak berasal dari menu lain, misalnya penyusutan. Sheet Jurnal Manual di file Buku Kas & Bank, satu baris satu akun.
// Akun kas dan bank tidak boleh dipakai di sini, supaya saldo di Kas & Bank selalu sama dengan Neraca.
var JUDUL_JM = ['Nomor Jurnal', 'Tanggal', 'Keterangan', 'Akun', 'Debit', 'Kredit', 'Catatan', 'Dibuat Oleh', 'Status'];
function bacaManual_(ss) {
  return bacaBaris_(ss, 'Jurnal Manual', JUDUL_JM, function (r, tz) { return {
    x: { tanggal: tanggal_(r[1], tz), ket: teks_(r[2]), oleh: teks_(r[7]), status: teks_(r[8]) === 'Batal' ? 'Batal' : 'Aktif' },
    b: { akun: teks_(r[3]), d: Number(r[4]) || 0, k: Number(r[5]) || 0, cat: teks_(r[6]) } }; }, 'Buku Kas & Bank');
}
function kirimManual_(l) { return JSON.stringify({ manual: polos_(l, ['nomor', 'tanggal', 'ket', 'oleh', 'status', 'barang']) }); }
function muatManual() { jaga_(); return kirimManual_(bacaManual_(fileLuar_('Buku Kas & Bank')).l); }
function capManual_(x) { return [x.tanggal, x.ket, x.status].concat(x.barang.map(function (b) { return [b.akun, b.d, b.k, b.cat].join('^'); })).join('~'); } // sama dengan cap di web (src/js/manual.js)
function periksaManual_(u, coa, tz) {
  var x = { tanggal: teks_(u.tanggal), ket: teks_(u.ket), status: 'Aktif' }, D = 0, K = 0, ok = function (n) { return typeof n === 'number' && isFinite(n) && n >= 0 && n <= 1e13; };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(x.tanggal)) throw new Error('Tanggal belum benar.'); cekHari_(x.tanggal, tz, 'jurnal');
  if (!x.ket || x.ket.length > 300) throw new Error('Isi keterangan, paling panjang 300 huruf.');
  if (!u.barang || u.barang.length < 2 || u.barang.length > 100) throw new Error('Jurnal harus berisi 2 sampai 100 baris.');
  x.barang = u.barang.map(function (b, i) {
    var a = coa.akun.filter(function (a) { return a.account === 'Sub' && a.kode === kodeAkun_(b.akun); })[0], d = b.d || 0, k = b.k || 0;
    if (!a) throw new Error('Akun di baris ' + (i + 1) + ' tidak ada di COA.'); if (a.kasbank) throw new Error(a.nama + ' adalah kas atau bank. Catat di menu Kas & Bank.');
    if (!ok(d) || !ok(k) || !d === !k) throw new Error('Isi debit atau kredit di baris ' + (i + 1) + ', salah satu saja.');
    d = dua_(d); k = dua_(k); D = dua_(D + d); K = dua_(K + k); return { akun: a.kode + ' | ' + a.nama, d: d, k: k, cat: teks_(b.cat).slice(0, 200) };
  });
  if (D !== K) throw new Error('Total debit dan kredit belum sama.'); return x;
}
function simpanManual(isi) { jaga_();
  return terkunci_(function () {
    var ubah = JSON.parse(isi).manual || {}, d = bacaManual_(fileLuar_('Buku Kas & Bank')), l = d.l, coa = null, tulis = {}, ringkas = [];
    Object.keys(ubah).forEach(function (k) {
      var u = ubah[k], x = l.filter(function (y) { return y.nomor === teks_(u.nomor); })[0];
      if (!u.buat && !x) throw new Error(u.nomor + ' tidak ditemukan. Muat ulang halaman.');
      if (!u.buat) kunciP_(x.tanggal, x.nomor); if (!u.buat && u.cek && capManual_(x) !== u.cek) throw new Error(x.nomor + ' baru saja diubah orang lain. Muat ulang halaman.');
      if (u.buat || u.isi) {
        coa = coa || bacaCoa_(sheet_()); if (!u.buat && x.status !== 'Aktif') throw new Error(x.nomor + ' sudah dibatalkan, jadi tidak bisa diubah.');
        var c = periksaManual_(u, coa, d.tz);
        if (u.buat) { c.nomor = nomorUrut_('JM', c.tanggal, teks_(u.nomor), l); c.oleh = SESI_.nama || SESI_.u; c.baris = []; l.push(c); x = c; }
        else Object.keys(c).forEach(function (f) { x[f] = c[f]; });
        while (x.baris.length > x.barang.length) tulis[x.baris.pop()] = null;
        while (x.baris.length < x.barang.length) x.baris.push(++d.akhir);
        ringkas.push((u.buat ? 'Tambah ' : 'Ubah ') + x.nomor + ' (' + x.ket + ')');
      } else {
        if (u.status !== 'Aktif' && u.status !== 'Batal') throw new Error('Status belum benar.');
        x.status = u.status; ringkas.push(x.nomor + ' menjadi ' + u.status);
      }
      x.barang.forEach(function (b, i) { tulis[x.baris[i]] = [x.nomor, Utilities.parseDate(x.tanggal, d.tz, 'yyyy-MM-dd'), aman_(x.ket), b.akun, b.d || '', b.k || '', aman_(b.cat), aman_(x.oleh), x.status]; });
    });
    tulisPeta_(d.sh, tulis, JUDUL_JM.length); catat_('Jurnal Manual', ringkas); SpreadsheetApp.flush();
    return kirimManual_(l);
  });
}

// ========== HP sebagai alat scan untuk web yang terbuka di komputer ==========
// Hasil scan dititipkan sebentar di cache Google, tidak ditulis ke sheet. Setiap sisi hanya menulis kuncinya sendiri, jadi tidak perlu mengunci
// dan tidak menghalangi orang yang sedang menyimpan. HP mengirim ulang sampai komputer menjawab, jadi hasil scan tidak hilang kalau koneksi putus.
var UMUR_PINDAI = 21600;
function kunciPindai_(kode, sisi) { if (!/^[a-z0-9]{16}$/.test(kode)) throw new Error('Kode sambungan tidak benar.'); return 'pindai_' + kode + sisi; }
/** Dipanggil komputer. jawab: {id: [jenis, pesan]}. Mengembalikan scan yang belum dijawab dan berapa lama (ms) sejak kabar terakhir dari HP. */
function pindaiKomputer(kode, jawab, tahap) { jaga_(); tahap = teks_(tahap);
  var c = CacheService.getScriptCache(), k = kunciPindai_(kode, '_pc'), h = kunciPindai_(kode, '_hp');
  if (tahap === 'putus') { c.remove(k); c.remove(h); return '{}'; }
  // tujuan scan: kasir (pos), pesanan non marketplace (so), pindah gudang (pindah), atau resi marketplace (mp). HP hanya menerima daftar sesuai tujuan ini
  var m = (/(pos|so|pindah|opname|produksi|kirim|cari)$/.exec(tahap) || ['', 'mp'])[1]; if (SESI_.menu && m !== 'cari' && !(m === 'mp' ? ['keluar', 'marketplace'] : [m]).some(function (x) { return SESI_.menu.indexOf(x) >= 0; })) throw new Error('Akun ini tidak punya akses ke menu itu.');
  if (/^buka/.test(tahap)) induk_();
  c.put(k, JSON.stringify({ j: JSON.parse(jawab || '{}'), t: Date.now(), m: m }), UMUR_PINDAI);
  var x = JSON.parse(c.get(h) || 'null'); return JSON.stringify({ l: x ? x.l : [], umur: x ? Date.now() - x.t : null });
}
/** 300 pesanan non marketplace terakhir, supaya nomor pesanan dan nomor struk juga dikenal saat discan. */
function nomorSo_(f) { bacaSo_(fileLuar_('Sales Order')).l.slice(-300).forEach(function (y) { f(y, strukPos_(y)); }); }
/** Dipanggil HP. besar: barangnya terlalu banyak untuk dikirim ke HP, jadi kode yang tidak ada di daftar tetap dikirim dan komputer yang memeriksanya ke Database Produk lengkap. l: [[id, kode]] yang belum dijawab komputer. Saat bergabung, ikut dikirim daftar yang dikenal: nomor dan resi yang menunggu dikirim, atau kode dan nama barang untuk kasir. */
function pindaiHp(kode, hp, l, gabung) {
  var c = CacheService.getScriptCache(), h = kunciPindai_(kode, '_hp'), s = c.get(kunciPindai_(kode, '_pc')), o = {}, bs = false; if (!s) throw new Error('Sambungan sudah berakhir. Scan QR yang baru di komputer.');
  s = JSON.parse(s); if (gabung) { SESI_ = SESI_ || { u: 'hp' }; bs = ['pos', 'pindah', 'opname', 'so'].indexOf(s.m) >= 0 && besar_(sheetProduk_()); } // sambungannya dibuat komputer yang sudah masuk
  if (gabung && s.m === 'pos') { if (bs) bacaMasuk_(fileLuar_('Warehouse')).l.forEach(function (x) { x.barang.forEach(function (b) { o[b.kode] = b.nama; }); }); else semuaProduk_().produk.forEach(function (p) { o[p.kode] = p.nama; });
    nomorSo_(function (y, s) { if (s) o[s.struk] = 'Struk ' + s.struk; }); }
  else if (gabung && (s.m === 'pindah' || s.m === 'opname')) { if (bs) bacaMasuk_(fileLuar_('Warehouse')).l.forEach(function (x) { x.barang.forEach(function (b) { o[b.kode] = b.nama; }); }); else semuaProduk_().produk.forEach(function (p) { o[p.kode] = p.nama; }); bacaMaterial_(sheetMaterial_()).forEach(function (x) { if (x.nama && x.kode) o[x.kode] = teks_(x.nama + ' ' + x.warna); }); }
  else if (gabung && s.m === 'so') { if (!bs) semuaProduk_().produk.forEach(function (p) { o[p.kode] = p.nama; }); bacaMaterial_(sheetMaterial_()).forEach(function (x) { if (x.nama && x.kode) o[x.kode] = teks_(x.nama + ' ' + x.warna); }); nomorSo_(function (y) { o[y.nomor] = 'Pesanan ' + y.nomor; }); }
  else if (gabung && (s.m === 'produksi' || s.m === 'kirim')) { bacaSo_(fileLuar_('Sales Order')).l.forEach(function (y) { if (y.status === 'Baru' && diproduksi_(y)) o[y.nomor] = y.nomor; }); }
  else if (gabung && s.m === 'cari') { } // kotak cari menerima kode apa pun
  else if (gabung) JSON.parse(muatTungguPasar()).baris.forEach(function (r) { o[r[0]] = r[JUDUL_MP.indexOf('No Resi') - 1]; }); // kolom Total Netto tidak ikut dikirim
  else { var x = JSON.parse(c.get(h) || 'null'); if (x && x.hp !== teks_(hp)) throw new Error('Sambungan ini sedang dipakai HP lain.'); }
  l = JSON.parse(l || '[]').slice(0, 300).map(function (x) { return [teks_(x[0]).slice(0, 20), teks_(x[1]).slice(0, 80)]; });
  c.put(h, JSON.stringify({ hp: teks_(hp).slice(0, 20), l: l, t: Date.now() }), UMUR_PINDAI);
  return JSON.stringify({ jawab: s.j, umur: Date.now() - s.t, m: s.m || 'mp', besar: bs, kenal: gabung ? Object.keys(o).map(function (n) { return [n, o[n]]; }) : null });
}

// ========== POS ==========
// Satu penjualan kasir menjadi tiga catatan yang sudah ada: Pesanan Non Marketplace (Sumber POS), Barang Keluar (Terjual), dan kas masuk.
// Nomor struk dibuat di perangkat kasir. Kalau pengirimannya terputus, struk yang sama dikirim lagi dan dilanjutkan, tidak tercatat dua kali.
var METODE_POS = ['Cash', 'QRIS', 'Transfer', 'Debit'];
function aturanPos_(coa) {
  var P = JSON.parse(props_().getProperty('POS') || '{}'), kas = coa.akun.filter(function (a) { return a.account === 'Sub' && a.kasbank && a.nama && !a.nonaktif; }), ada = {}, h = { toko: P.toko || 'BECUANDA', alamat: P.alamat || '', kaki: P.kaki || 'Terima kasih', kertas: P.kertas === 80 ? 80 : 58, ppn: modePos_(P), ubah: P.ubah !== false, batal: P.batal === true, kas: {} };
  kas.forEach(function (a) { ada[a.kode] = 1; });
  var tunai = kas.filter(function (a) { return /toko|kasir/i.test(a.nama); })[0] || kas.filter(function (a) { return a.kode.indexOf('1.1-1') === 0; })[0] || kas[0], bank = kas.filter(function (a) { return a.kode.indexOf('1.1-2') === 0; })[0] || tunai;
  METODE_POS.forEach(function (m) { var k = P.kas && P.kas[m], d = m === 'Cash' ? tunai : bank; h.kas[m] = ada[k] ? k : d ? d.kode : ''; });
  h.akun = kas.map(function (a) { return { kode: a.kode, nama: a.nama }; }); return h;
}
// catatan pesanan POS: Struk <nomor>, kasir <username>[, pengganti <struk lama>][, dibatalkan <username>: <alasan>]
function strukPos_(x) { var m = /^Struk (P\d{6}-[A-Z0-9]{5})(?:, kasir ([^,]*))?(?:, pengganti (P\d{6}-[A-Z0-9]{5}))?(?:, dibatalkan ([^:]*): (.*))?$/.exec(x.catatan); return m && x.sumber === 'POS' ? { struk: m[1], kasir: m[2] || '', ganti: m[3] || '', oleh: m[4] || '', alasan: m[5] || '' } : null; }
function riwayatPos_(l, keluar, kas, t, mode) {
  return l.filter(function (x) { return x.tanggal === t && strukPos_(x); }).map(function (x) {
    var s = strukPos_(x), tot = 0, b = x.barang.map(function (b) { var h = hitungSo_(b), n = h.netto + h.ppn; tot += n; var f = mode === 'tambah' || !h.netto ? 1 : n / h.netto; return { kode: b.kode, nama: b.nama, qty: b.qty, satuan: b.satuan, total: n, kotor: Math.round(h.bruto * f), ppn: mode === 'tambah' ? h.ppn : 0 }; });
    var lengkap = keluar.some(function (y) { return y.status === 'Keluar' && y.order === x.nomor; }) && (!tot || kas.some(function (y) { return y.status === 'Aktif' && y.ref === s.struk; }));
    return { struk: s.struk, kasir: s.kasir, ganti: s.ganti, oleh: s.oleh, alasan: s.alasan, nomor: x.nomor, tanggal: x.tanggal, bayar: x.bayar, customer: x.customer, total: tot, barang: b, status: x.status === 'Batal' ? 'Batal' : lengkap ? 'Lunas' : 'Belum lengkap' };
  }).reverse();
}
function lotPos_(ss, keluar, gd) { return lotGd_({ masuk: bacaMasuk_(ss).l, keluar: { l: keluar }, retur: bacaRetur_(ss), pindah: banyakGd_() ? bacaPindah_(ss).l : [] }, gd); } // kasir memakai gudang akunnya, atau gudang utama
function lotUrut_(L, tanggal) { return Object.keys(L).map(function (k) { return L[k]; }).filter(function (o) { return o.sg > 0 && (!tanggal || o.tanggal <= tanggal); }).sort(function (x, y) { return x.tanggal < y.tanggal ? -1 : x.tanggal > y.tanggal ? 1 : x.por < y.por ? -1 : 1; }); }
/** Yang dibutuhkan layar kasir saja: harga jual dan sisa stok, tanpa harga pokok dan vendor. */
// bagian 'barang' (barang, stok, aturan) diminta lebih dulu supaya layar kasir cepat terbuka; 'lain' (penjualan hari ini, customer) menyusul
function muatPos(bagian, hari) { jaga_();
  var ss = fileLuar_('Warehouse'), t = hariIni_(ss.getSpreadsheetTimeZone());
  if (bagian === 'hari') { // penjualan di tanggal lain, untuk membatalkan struk lama
    if (!SESI_.semua) throw new Error('Penjualan hari lain hanya bisa dibuka Superadmin.'); if (!/^\d{4}-\d{2}-\d{2}$/.test(hari) || hari > t) throw new Error('Tanggal belum benar.');
    return JSON.stringify({ tanggal: hari, riwayat: riwayatPos_(bacaSo_(fileLuar_('Sales Order')).l, bacaKeluar_(ss).l, bacaKas_(fileLuar_('Buku Kas & Bank')).l, hari, modePos_(JSON.parse(props_().getProperty('POS') || '{}'))) });
  }
  var keluar = bacaKeluar_(ss).l, o = { tanggal: t };
  if (bagian !== 'lain') {
    var mat = petaMaterial_(), stok = {}; o.atur = aturanPos_(bacaCoa_(sheet_())); if (!SESI_.semua) delete o.atur.akun;
    var gd = pakaiGd_(); if (banyakGd_()) o.gd = namaGd_(gd);
    lotUrut_(lotPos_(ss, keluar, gd), t).forEach(function (x) { stok[x.kode] = tiga_((stok[x.kode] || 0) + x.sg); });
    var PD = semuaProduk_(), kol = function (r) { var n = PD.mentah.js.filter(function (x) { return r.test(x); })[0]; return n ? idKolom_(n) : ''; }, kw = kol(/warna/i), ku = kol(/ukuran|size/i), kj = kol(/^jenis/i);
    if (PD.besar) o.besar = PD.produk.length; // hanya yang ada stoknya yang dikirim ke kasir
    o.barang = (PD.besar ? PD.produk.filter(function (p) { return stok[p.kode] > 0; }) : PD.produk).map(function (p) { var m = mat[p.kode] || {}; return { kode: p.kode, nama: p.nama, ni: p.ni, w: p.sub[kw] || '', u: p.sub[ku] || '', j: kj && p.sub[kj] || undefined, harga: p.jual, satuan: m.satuan || 'Pcs', stok: Math.floor(tiga_((stok[p.kode] || 0) / (m.kv || 1))) }; });
  }
  if (bagian !== 'barang') {
    o.riwayat = riwayatPos_(bacaSo_(fileLuar_('Sales Order')).l, keluar, bacaKas_(fileLuar_('Buku Kas & Bank')).l, t, modePos_(JSON.parse(props_().getProperty('POS') || '{}')));
    o.customer = bacaKontak_('customer', sheetKontak_('customer')).daftar.filter(function (c) { return c.nama && c.channel !== 'Marketplace'; }).map(function (c) { return { kode: kodeKontak_('customer', c.no), nama: c.nama, channel: c.channel }; });
  }
  return JSON.stringify(o);
}
function hitungPos_(b, mode) { // sama dengan hitung di web (src/js/pos.js)
  var B = Math.round(b.qty * b.harga), T = Math.round(b.qty * (b.harga - b.diskon)), n = function (x) { return mode === 'termasuk' ? Math.round(x * 100 / 111) : x; }, bruto = n(B), netto = n(T);
  return { bruto: bruto, diskon: bruto - netto, netto: netto, ppn: mode === 'termasuk' ? T - netto : mode === 'tambah' ? Math.round(netto * 0.11) : 0 };
}
function simpanPos(isi) { jaga_();
  return terkunci_(function () {
    var u = JSON.parse(isi), struk = teks_(u.struk), coa = bacaCoa_(sheet_()), P = aturanPos_(coa), so = bacaSo_(fileLuar_('Sales Order')), hari = hariIni_(so.tz), ss = fileLuar_('Warehouse');
    if (!/^P\d{6}-[A-Z0-9]{5}$/.test(struk)) throw new Error('Nomor struk belum benar.');
    if (METODE_POS.indexOf(u.bayar) < 0) throw new Error('Metode pembayaran belum benar.');
    var x = so.l.filter(function (y) { var s = strukPos_(y); return s && s.struk === struk; })[0], mat = petaMaterial_(); POS_ = true;
    if (x && x.status === 'Batal') throw new Error('Struk ' + struk + ' sudah dibatalkan.');
    var L = lotUrut_(lotPos_(ss, bacaKeluar_(ss).l, pakaiGd_())), kas = bacaKas_(fileLuar_('Buku Kas & Bank')).l;
    if (!P.kas[u.bayar]) throw new Error('Belum ada akun Kas & Bank di COA.');
    if (!x) {
      var t = teks_(u.tanggal), batas = Utilities.formatDate(new Date(Date.now() - 3 * 864e5), so.tz, 'yyyy-MM-dd'), cs = null, produk = {}, dua = {}, total = 0; if (!/^\d{4}-\d{2}-\d{2}$/.test(t) || t > hari || t < batas || terkunciP_(t)) t = hari;
      semuaProduk_().produk.forEach(function (p) { produk[p.kode] = p; });
      if (teks_(u.ck)) { cs = bacaKontak_('customer', sheetKontak_('customer')).daftar.filter(function (c) { return kodeKontak_('customer', c.no) === teks_(u.ck); })[0]; if (!cs) throw new Error('Customer tidak ditemukan. Muat ulang halaman.'); }
      var barang = [].concat(u.barang || []).map(function (b) {
        var kode = teks_(b.kode), p = produk[kode], m = mat[kode], c = { kode: kode, qty: b.qty, harga: b.harga, diskon: b.diskon || 0 }, ok = function (v) { return typeof v === 'number' && isFinite(v) && v >= 0 && v <= 1e12; };
        if (!p || !m || dua[kode]) throw new Error((kode || 'Barang') + ' tidak ada di Database Produk, atau ditulis dua kali.'); dua[kode] = 1;
        if (!ok(c.qty) || !c.qty || tiga_(c.qty) !== c.qty || !ok(c.harga) || !c.harga || !ok(c.diskon) || c.diskon > c.harga) throw new Error('Qty, harga, atau diskon ' + p.nama + ' belum benar.');
        if (!SESI_.semua && !P.ubah && (c.diskon || (p.jual && c.harga !== p.jual))) throw new Error('Harga ' + p.nama + ' harus ' + p.jual + '. Muat ulang halaman POS.');
        var h = hitungPos_(c, P.ppn), butuh = tiga_(c.qty * (m.kv || 1)), sisa = 0; total += h.netto + h.ppn;
        L.forEach(function (o) { if (o.kode === kode && o.tanggal <= t) sisa = tiga_(sisa + o.sg); });
        if (sisa < butuh) throw new Error('Stok ' + p.nama + ' tinggal ' + Math.floor(tiga_(sisa / (m.kv || 1))) + '.');
        if (!m.ak) throw new Error('Akun keluar ' + p.nama + ' belum dipilih. Isi dulu di Database Produk.');
        return { kode: kode, nama: p.nama, qty: c.qty, satuan: m.satuan || 'Pcs', harga: h.bruto / c.qty, diskon: h.diskon / c.qty, ppnp: P.ppn === 'tanpa' ? 0 : 11, ppn: h.ppn };
      });
      if (total !== u.total) throw new Error('Pengaturan harga baru saja berubah. Totalnya menjadi ' + total + '. Muat ulang halaman POS.');
      simpanSo(JSON.stringify({ so: { p: { buat: true, tanggal: t, channel: cs && cs.channel || 'End Customer', ck: cs ? teks_(u.ck) : '', customer: cs ? cs.nama : '', bayar: u.bayar, catatan: 'Struk ' + struk + ', kasir ' + SESI_.u + (/^P\d{6}-[A-Z0-9]{5}$/.test(teks_(u.ganti)) ? ', pengganti ' + teks_(u.ganti) : ''), barang: barang } } }));
      x = bacaSo_(fileLuar_('Sales Order')).l.filter(function (y) { return y.nomor === BARU_.so; })[0];
    }
    if (!bacaKeluar_(ss).l.some(function (y) { return y.status === 'Keluar' && y.order === x.nomor; })) {
      var ambil = []; x.barang.forEach(function (b) {
        var q = tiga_(b.qty * (mat[b.kode] && mat[b.kode].kv || 1)); L.forEach(function (o) { if (o.kode === b.kode && o.tanggal <= x.tanggal && q > 0) { var n = Math.min(q, o.sg); ambil.push({ kode: b.kode, por: o.por, qty: n }); q = tiga_(q - n); } });
        if (q > 0) throw new Error('Stok ' + b.nama + ' kurang ' + q + '.');
      });
      simpanKeluar(JSON.stringify({ keluar: { p: { buat: true, tanggal: x.tanggal, jenis: 'Terjual', order: x.nomor, tujuan: x.customer || 'Umum', catatan: 'POS ' + struk, barang: ambil } } }));
    }
    var bayar = x.barang.reduce(function (a, b) { var h = hitungSo_(b); return a + h.netto + h.ppn; }, 0), cf = coa.cf.filter(function (c) { return c.kode === 'A1.001'; })[0];
    if (bayar > 0 && !kas.some(function (y) { return y.status === 'Aktif' && y.ref === struk; }))
      simpanKas(JSON.stringify({ kas: { p: { buat: true, tanggal: x.tanggal, ref: struk, ket: 'Penjualan POS ' + x.nomor, jenis: 'Kas masuk', akun: P.kas[x.bayar], nominal: bayar, lawan: akunPt_('piutang'), cf: cf ? cf.kode + ' | ' + cf.nama : '', nama: x.customer } } }));
    return JSON.stringify({ struk: struk, nomor: x.nomor });
  });
}
function batalPos(struk, alasan) { jaga_();
  return terkunci_(function () {
    var so = bacaSo_(fileLuar_('Sales Order')), x = so.l.filter(function (y) { var s = strukPos_(y); return s && s.struk === teks_(struk); })[0], ss = fileLuar_('Warehouse'), ubah = function (n, dari) { return { p: { nomor: n, status: 'Batal', cek: dari } }; }; POS_ = true;
    if (!x) throw new Error('Struk ' + teks_(struk) + ' tidak ditemukan.');
    if (!SESI_.semua && (!aturanPos_(bacaCoa_(sheet_())).batal || x.tanggal !== hariIni_(so.tz))) throw new Error('Pembatalan harus dilakukan Superadmin.');
    alasan = teks_(alasan).slice(0, 150); if (!alasan && x.status !== 'Batal') throw new Error('Isi alasan pembatalannya.');
    bacaKeluar_(ss).l.forEach(function (y) { if (y.status === 'Keluar' && y.jenis === 'Terjual' && y.order === x.nomor) simpanKeluar(JSON.stringify({ keluar: ubah(y.nomor, 'Keluar') })); });
    bacaKas_(fileLuar_('Buku Kas & Bank')).l.forEach(function (y) { if (y.status === 'Aktif' && y.ref === teks_(struk)) simpanKas(JSON.stringify({ kas: { p: { nomor: y.nomor, status: 'Batal' } } })); });
    if (x.status !== 'Batal') { var so1 = ubah(x.nomor, x.status); so1.p.catat = x.catatan + ', dibatalkan ' + SESI_.u + ': ' + alasan; simpanSo(JSON.stringify({ so: so1 })); }
    return JSON.stringify({ struk: teks_(struk) });
  });
}
function aturPos(isi) { jaga_();
  if (!SESI_.semua) throw new Error('Pengaturan POS hanya bisa diubah Superadmin.');
  return terkunci_(function () {
    var u = JSON.parse(isi), ada = {}, P = { toko: teks_(u.toko).slice(0, 60), alamat: teks_(u.alamat).slice(0, 200), kaki: teks_(u.kaki).slice(0, 200), kertas: u.kertas === 80 ? 80 : 58, ppn: u.ppn, ubah: u.ubah === true, batal: u.batal === true, kas: {} }, coa = bacaCoa_(sheet_());
    if (['termasuk', 'tambah', 'tanpa'].indexOf(P.ppn) < 0) throw new Error('Pilihan PPN belum benar.');
    coa.akun.forEach(function (a) { if (a.account === 'Sub' && a.kasbank) ada[a.kode] = 1; });
    METODE_POS.forEach(function (m) { if (!ada[u.kas && u.kas[m]]) throw new Error('Pilih kas atau bank untuk ' + m + '.'); P.kas[m] = u.kas[m]; });
    props_().setProperty('POS', JSON.stringify(P)); catat_('POS', ['Pengaturan POS diubah']); return JSON.stringify(aturanPos_(coa));
  });
}

// ========== Username, password, dan akses menu ==========
// Data akun disimpan di Script Properties, bukan di sheet. Password tidak pernah dikirim: browser mengolahnya dulu (PBKDF2, 600.000 putaran),
// lalu di sini hasilnya diacak lagi dengan garam. Setiap permintaan data lewat panggil(), yang memeriksa sesi dan menunya.
var SESI_ = null, SUPER = 'superadmin', UMUR_SESI = 12 * 3600 * 1000, STOK_ = ['masuk', 'keluar', 'retur', 'opname', 'po', 'material', 'rekap', 'gudang', 'pindah', 'produksi', 'kirim'];
// data yang diperlukan setiap menu
var BUTUH = {
  cair: ['cair', 'coa', 'vendor'], 'dash-jual': STOK_.concat('so'), 'dash-keu': STOK_.concat('kas', 'settle', 'coa', 'manual', 'aset'), 'dash-gudang': STOK_, coa: ['coa', 'material'], proses: ['proses', 'produk', 'sub'], produk: ['produk', 'proses', 'sub', 'coa', 'material'],
  customer: ['customer', 'kodepos'], vendor: ['vendor', 'kodepos'], material: ['material', 'coa', 'produk', 'proses', 'sub', 'masuk'], pr: ['pr', 'po', 'material'], po: ['po', 'pr', 'vendor', 'material', 'masuk', 'retur'],
  marketplace: STOK_.concat('so', 'coa', 'produk', 'proses', 'sub'), siapkan: ['material'], packing: STOK_.concat('so', 'coa', 'produk', 'proses', 'sub'), so: STOK_.concat('so', 'customer', 'produk', 'proses', 'sub'), masuk: STOK_.concat('coa', 'so', 'produk', 'proses', 'sub'), keluar: STOK_.concat('so', 'coa', 'customer', 'produk', 'proses', 'sub'),
  rekap: STOK_.concat('produk'), 'keluar-produksi': STOK_.concat('proses', 'coa'), retur: STOK_.concat('so', 'coa'), 'batal-retur': STOK_.concat('coa', 'produk', 'proses', 'sub'), stok: STOK_, kas: ['kas', 'settle', 'coa', 'customer', 'vendor'], settle: STOK_.concat('so', 'kas', 'settle', 'coa', 'manual', 'aset'), jurnal: STOK_.concat('kas', 'settle', 'coa', 'manual', 'aset'),
  struktur: STOK_.concat('struktur', 'so', 'produk', 'proses', 'sub'), kebutuhan: STOK_.concat('struktur', 'so', 'produk', 'proses', 'sub', 'coa', 'pr'), produksi: STOK_.concat('struktur', 'produksi', 'so', 'produk', 'proses', 'sub', 'vendor', 'karyawan'), karyawan: ['karyawan', 'sdm'], absensi: ['karyawan', 'sdm', 'absen'], 'hapus-absen': [], 'data-gaji': ['karyawan', 'sdm', 'pokok', 'gaji', 'coa'], kasbon: ['karyawan', 'kasbon', 'coa'], penggajian: ['karyawan', 'sdm', 'absen', 'kasbon', 'pokok', 'gaji', 'upah', 'coa'], 'atur-sdm': ['karyawan', 'sdm', 'coa'],
  'so-produksi': STOK_.concat('struktur', 'so', 'customer', 'produk', 'proses', 'sub'), kirim: STOK_.concat('struktur', 'so', 'produk', 'proses', 'sub'), pantau: STOK_.concat('struktur', 'so', 'produk', 'proses', 'sub'),
  'buku-besar': STOK_.concat('kas', 'settle', 'coa', 'manual', 'aset'), manual: ['manual', 'coa', 'aset'], aset: ['aset', 'manual', 'coa', 'vendor'], pos: ['pos'], gudang: STOK_, pindah: STOK_, opname: STOK_.concat('coa', 'produk', 'proses', 'sub'), 'laba-rugi': STOK_.concat('kas', 'settle', 'coa', 'manual', 'aset'), neraca: STOK_.concat('kas', 'settle', 'coa', 'manual', 'aset'), 'uang-muka': STOK_.concat('so', 'kas', 'settle', 'coa', 'manual', 'aset', 'customer', 'vendor'), piutang: STOK_.concat('so', 'kas', 'settle', 'coa', 'manual', 'aset', 'customer'), hutang: STOK_.concat('kas', 'settle', 'coa', 'manual', 'aset', 'vendor'), 'analisa-keu': STOK_.concat('kas', 'settle', 'coa', 'manual', 'aset'), 'arus-kas': ['kas', 'settle', 'coa']
};
Object.keys(BUTUH).forEach(function (m) { if (BUTUH[m].indexOf('kas') >= 0 && BUTUH[m].indexOf('manual') >= 0) BUTUH[m] = BUTUH[m].concat('upah'); }); // jurnal gaji, tanpa nama orangnya
// menu yang boleh menjalankan setiap perintah selain memuat data
var PERINTAH = {
  simpanCair: ['cair'], muatSurat: ['cair'], muatBukti: ['kas'], mintaUnggah: ['kas'], simpanBukti: ['kas'], muatTiketBukti: ['kas'], hapusBukti: ['kas'], simpanCoa: ['coa'], simpanProses: ['proses'], simpanSub: ['produk'], simpanProduk: ['produk'], simpanCustomer: ['customer'], simpanVendor: ['vendor'], simpanMaterial: ['material'], simpanPr: ['pr'], simpanPo: ['po'], simpanMasuk: ['masuk'],
  simpanKeluar: ['keluar', 'keluar-produksi', 'marketplace', 'packing'], muatAlur: ['marketplace', 'so', 'siapkan', 'packing'], simpanAlur: ['marketplace', 'so', 'siapkan', 'packing'], simpanRetur: ['retur', 'batal-retur'], muatBatalPasar: ['batal-retur', 'marketplace', 'retur'], muatPesananRetur: ['retur', 'batal-retur'], simpanBatalPasar: ['batal-retur'], simpanReturBatal: ['batal-retur', 'retur'], simpanSo: ['so', 'piutang', 'so-produksi'], muatPasar: ['marketplace', 'settle'], muatTungguPasar: ['marketplace', 'keluar', 'packing'], muatTitipResi: ['marketplace', 'keluar', 'packing'], simpanTitipResi: ['marketplace', 'keluar', 'packing'], simpanPasar: ['marketplace'], simpanPetaSku: ['marketplace'], simpanKas: ['kas', 'uang-muka'], muatSettleRinci: ['settle'], simpanSettle: ['settle'], alihkanSettle: ['settle'], simpanStruktur: ['struktur'], simpanProduksi: ['produksi'], simpanKirim: ['kirim'], simpanKaryawan: ['karyawan', 'produksi'], simpanSdm: ['atur-sdm'], simpanAbsen: ['absensi'], hubungkanHp: ['karyawan', 'absensi'], lengkapiAlamat: ['absensi'], putusHp: ['karyawan', 'absensi'], simpanKasbon: ['kasbon'], simpanPokok: ['data-gaji'], muatRekening: ['data-gaji', 'penggajian'], muatUpahProduksi: ['penggajian'], simpanGaji: ['penggajian'], simpanManual: ['manual'], simpanAset: ['aset'], simpanGudang: ['gudang'], simpanPindah: ['pindah'], simpanOpname: ['opname'], muatAkunOpname: ['opname'], muatWilayah: ['dash-jual'], pindaiKomputer: ['keluar', 'marketplace', 'packing', 'pos', 'so', 'pindah', 'opname', 'produksi', 'kirim', 'so-produksi', 'masuk', 'keluar-produksi', 'retur', 'batal-retur', 'rekap', 'stok', 'gudang', 'produk', 'material', 'pr', 'po', 'struktur', 'kebutuhan', 'siapkan', 'settle', 'jurnal', 'aset', 'piutang', 'hutang', 'uang-muka', 'dash-jual'], simpanPos: ['pos'], batalPos: ['pos'], aturPos: ['pos']
};
function perintah_() {
  return { muatCoa: muatCoa, muatProses: muatProses, muatSub: muatSub, muatProduk: muatProduk, muatCustomer: muatCustomer, muatVendor: muatVendor, muatMaterial: muatMaterial, muatPr: muatPr, muatPo: muatPo, muatMasuk: muatMasuk, muatKeluar: muatKeluar, muatRetur: muatRetur, muatSo: muatSo, muatKas: muatKas, muatRekap: muatRekap, muatSettle: muatSettle, muatSettleRinci: muatSettleRinci, simpanSettle: simpanSettle, alihkanSettle: alihkanSettle, muatManual: muatManual, simpanManual: simpanManual, muatAset: muatAset, simpanAset: simpanAset, muatGudang: muatGudang, simpanGudang: simpanGudang, muatPindah: muatPindah, simpanPindah: simpanPindah, muatOpname: muatOpname, muatAkunOpname: muatAkunOpname, simpanOpname: simpanOpname, muatStruktur: muatStruktur, simpanStruktur: simpanStruktur, muatProduksi: muatProduksi, simpanProduksi: simpanProduksi, muatKirim: muatKirim, simpanKirim: simpanKirim, muatKaryawan: muatKaryawan, simpanKaryawan: simpanKaryawan, muatSdm: muatSdm, simpanSdm: simpanSdm, muatAbsen: muatAbsen, simpanAbsen: simpanAbsen, hubungkanHp: hubungkanHp, lengkapiAlamat: lengkapiAlamat, putusHp: putusHp, muatKasbon: muatKasbon, simpanKasbon: simpanKasbon, muatPokok: muatPokok, simpanPokok: simpanPokok, muatRekening: muatRekening, muatUpahProduksi: muatUpahProduksi, muatGaji: muatGaji, simpanGaji: simpanGaji, muatUpah: muatUpah, muatKodepos: muatKodepos,
    muatPasar: muatPasar, muatTungguPasar: muatTungguPasar, muatTitipResi: muatTitipResi, simpanTitipResi: simpanTitipResi, muatBatalPasar: muatBatalPasar, muatPesananRetur: muatPesananRetur, simpanBatalPasar: simpanBatalPasar, simpanReturBatal: simpanReturBatal, muatWilayah: muatWilayah, muatAlur: muatAlur, simpanAlur: simpanAlur, simpanCoa: simpanCoa, simpanProses: simpanProses, simpanSub: simpanSub, simpanProduk: simpanProduk, simpanCustomer: simpanCustomer, simpanVendor: simpanVendor, simpanMaterial: simpanMaterial, simpanPr: simpanPr, simpanPo: simpanPo, simpanMasuk: simpanMasuk, simpanKeluar: simpanKeluar, simpanRetur: simpanRetur, simpanSo: simpanSo, simpanPasar: simpanPasar, simpanPetaSku: simpanPetaSku, simpanKas: simpanKas, pindaiKomputer: pindaiKomputer, muatPos: muatPos, simpanPos: simpanPos, batalPos: batalPos, aturPos: aturPos, muatCair: muatCair, simpanCair: simpanCair, muatSurat: muatSurat, muatBukti: muatBukti, mintaUnggah: mintaUnggah, simpanBukti: simpanBukti, muatTiketBukti: muatTiketBukti, hapusBukti: hapusBukti };
}
function jaga_() { if (!DIKUNCI_) NILAI_ = {}; if (!SESI_) throw new Error('Muat ulang halaman, lalu masuk dengan username dan password.'); }
function props_() { return PropertiesService.getScriptProperties(); }
function heks_(b) { return b.map(function (x) { return ('0' + ((x + 256) % 256).toString(16)).slice(-2); }).join(''); }
function acakan_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); }
function sidik_(garam, kunci) { return heks_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, garam + ':' + kunci)); }
function ambilAkun_(u) { var s = props_().getProperty('AKUN_' + u); return s ? JSON.parse(s) : null; }
function rahasia_() { var p = props_(), r = p.getProperty('RAHASIA'); if (!r) { r = acakan_(); p.setProperty('RAHASIA', r); } return r; }
function tanda_(u, habis, v) { return heks_(Utilities.computeHmacSha256Signature(u + '|' + habis + '|' + v, rahasia_())); }
function profil_(a) {
  var data = {}, semua = a.u === SUPER; if (!semua) a.menu.forEach(function (m) { (BUTUH[m] || []).forEach(function (d) { data[d] = 1; }); });
  return { u: a.u, nama: a.nama, kunci: heks_(Utilities.computeHmacSha256Signature('simpanan|' + a.u + '|' + a.v, rahasia_())), semua: semua, menu: semua ? null : a.menu.filter(function (m) { return BUTUH[m]; }), data: semua ? null : Object.keys(data), akses: semua ? null : a.akses || null, gd: semua || !a.gd || !a.gd.length ? null : a.gd };
}
function buatSesi_(a) { var habis = Date.now() + UMUR_SESI; return JSON.stringify({ token: a.u + '|' + habis + '|' + tanda_(a.u, habis, a.v), akun: profil_(a), perangkat: perangkat_(a) }); }
function bacaSesi_(token) {
  var t = String(token || '').split('|'), a = t.length === 3 && Number(t[1]) > Date.now() ? ambilAkun_(t[0]) : null;
  if (!a || !a.aktif || tanda_(a.u, t[1], a.v) !== t[2]) throw new Error('SESI: Masuk lagi dengan username dan password.');
  return profil_(a);
}
function izinKeluar_(x) { if (!POS_ && SESI_.menu && !(x.jenis === 'Produksi' ? ['keluar-produksi'] : ['keluar', 'marketplace', 'packing']).some(function (m) { return SESI_.menu.indexOf(m) >= 0; })) throw new Error('Akun ini tidak punya akses ke barang keluar ' + x.jenis.toLowerCase() + '.'); }
/**
 * Data yang barisnya banyak dikirim per potongan 1.000 transaksi, masing-masing dengan sidiknya. Browser menyebut sidik potongan yang sudah dipunyai,
 * jadi yang dikirim hanya potongan yang berubah. Data lain dianggap satu potongan. Hasil: {potong: {k, h: [sidik], isi: [potongan, atau null kalau sudah dipunyai]}}
 */
var POTONG = { kas: 1, manual: 1, masuk: 1, keluar: 1, retur: 1, so: 1, po: 1, pr: 1, rekap: 1, settle: 1, aset: 1, pindah: 1, produksi: 1, opname: 1, absen: 1, gaji: 1, cair: 1 }, ISI_POTONG = 1000, MAKS_KIRIM = 8e6; // Google menolak jawaban di atas 50 MB, jadi sisanya diminta lagi oleh browser (ditandai 0)
// Kiriman padat: 1.000 transaksi ditulis per kolom, dan tulisan yang berulang hanya dikirim sekali di kamus. Besarnya kira-kira seperlima. Dibuka lagi oleh web (bukaPadat di src/js/gsheet.js).
// Web lama yang belum dimuat ulang tidak menyebut "_" di punya, jadi tetap menerima bentuk biasa.
var PADAT_ = false;
function padat_(l) {
  var kamus = [], no = new Map(), adalah = function (x) { return x !== null && typeof x === 'object'; }, tabel = function (l) {
    var larik = l.length > 0 && Array.isArray(l[0]), nama = [], ada = {}; l.forEach(function (o) { if (larik) { for (var i = nama.length; i < o.length; i++) nama.push(i); } else for (var k in o) if (!ada[k]) { ada[k] = 1; nama.push(k); } });
    return { n: l.length, a: larik ? 1 : 0, k: nama, v: nama.map(function (k) {
      var v = l.map(function (o) { return o[k]; });
      if (v.every(function (x) { return x === undefined || typeof x === 'string'; })) return { t: 1, v: v.map(function (x) { if (x === undefined) return -1; var i = no.get(x); if (i === undefined) { i = kamus.length; kamus.push(x); no.set(x, i); } return i; }) };
      if (v.every(function (x) { return Array.isArray(x) && x.every(function (y) { return adalah(y) && !Array.isArray(y); }); })) return { t: 2, n: v.map(function (x) { return x.length; }), v: tabel([].concat.apply([], v)) };
      var u = []; v.forEach(function (x, i) { if (x === undefined) u.push(i); }); return { t: 0, v: v.map(function (x) { return x === undefined ? 0 : x; }), u: u };
    }) };
  };
  var t = tabel(l); return JSON.stringify({ padat: 1, s: kamus, t: t });
}
function potong_(k, s, punya) {
  var siap = k === 'produk' ? SIAP_ : null, l = siap || [s], h = [], isi = [], ada = {}, kirim = 0; [].concat(punya || []).forEach(function (x) { ada[x] = 1; });
  if (POTONG[k]) { var a = JSON.parse(s)[k]; l = []; for (var i = 0; i < a.length; i += ISI_POTONG) l.push(PADAT_ ? padat_(a.slice(i, i + ISI_POTONG)) : JSON.stringify(a.slice(i, i + ISI_POTONG))); }
  l.forEach(function (t) { var d = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, t, Utilities.Charset.UTF_8)).slice(0, 22); h.push(d); if (ada[d]) isi.push('null'); else if (kirim && kirim + t.length > MAKS_KIRIM) isi.push('0'); else { isi.push(t); kirim += t.length; } });
  if (siap) SIAP_ = null;
  return '{"potong":{"k":' + JSON.stringify(POTONG[k] || siap ? k : '') + ',"h":' + JSON.stringify(h) + ',"isi":[' + isi.join(',') + ']}}';
}
function dataDari_(nama) { return String(nama).replace(/^(muat|simpan)/, '').toLowerCase(); }
/** Satu-satunya pintu ke data. args: daftar isian dalam JSON. punya: {data: [sidik]} yang sudah ada di browser; kosong berarti minta data utuh. */
function panggil(token, nama, args, punya) {
  KP_ = null; SESI_ = bacaSesi_(token); args = JSON.parse(args || '[]'); PADAT_ = !!(punya && punya._);
  if (nama === 'saya') return JSON.stringify(SESI_);
  if (nama === 'gantiPassword') return gantiPassword_(args[0], args[1], args[2]);
  if (nama === 'muatPengguna' || nama === 'simpanPengguna' || nama === 'hapusPengguna') { if (!SESI_.semua) throw new Error('Hanya Superadmin yang bisa mengatur pengguna.'); return nama === 'muatPengguna' ? muatPengguna_() : nama === 'simpanPengguna' ? simpanPengguna_(args[0]) : hapusPengguna_(args[0]); }
  if (nama === 'muatUmum') return JSON.stringify(umum_());
  if (nama === 'simpanUmum') { if (!SESI_.semua) throw new Error('Aturan perusahaan hanya bisa diubah Superadmin.'); return simpanUmum_(args[0]); }
  if (nama === 'muatRiwayat' || nama === 'muatLayanan' || nama === 'simpanEmail' || nama === 'ujiEmail' || nama === 'mintaSalin') { if (!SESI_.semua) throw new Error('Hanya untuk Superadmin.'); return nama === 'muatRiwayat' ? muatRiwayat_(args[0], args[1]) : nama === 'muatLayanan' ? muatLayanan_() : nama === 'simpanEmail' ? simpanEmail_(args[0], args[1]) : nama === 'ujiEmail' ? ujiEmail_() : JSON.stringify(tiketLy_({ f: 'salin' })); }
  if (nama === 'simpanSurat') { if (!SESI_.semua) throw new Error('Format surat hanya bisa diubah Superadmin.'); return simpanSurat_(args[0]); }
  if (nama === 'muatCap') return muatCap(args[0], args[1]);
  if (nama === 'muatKunci') return JSON.stringify(SESI_.semua ? bacaKunci_() : { t: bacaKunci_().t || '' });
  if (nama === 'simpanKunci') { if (!SESI_.semua) throw new Error('Kunci periode hanya bisa diatur Superadmin.'); return simpanKunci_(args[0]); }
  if (nama === 'muatKop') return muatKop(); // nama dan alamat perusahaan untuk cetakan, boleh dibaca semua akun
  if (nama === 'muatDokumen' || nama === 'simpanDokumen') { if (!SESI_.semua) throw new Error('Hanya Superadmin yang bisa mengatur persetujuan dan cetakan.'); return nama === 'muatDokumen' ? muatDokumen_() : simpanDokumen_(args[0]); }
  if (nama === 'muatBanyak') { // beberapa data sekaligus supaya jumlah permintaan yang berjalan bersamaan sedikit
    var h = {}; [].concat(args[0]).slice(0, 20).forEach(function (n) { try { var s = jalankan_('muat' + String(n).charAt(0).toUpperCase() + String(n).slice(1), []); h[n] = { ok: punya ? potong_(n, s, punya[n]) : s }; } catch (e) { h[n] = { err: String(e.message || e) }; } });
    return JSON.stringify(h);
  }
  var s = jalankan_(nama, args), k = dataDari_(nama); return punya && Object.prototype.hasOwnProperty.call(punya, k) ? potong_(k, s, punya[k]) : s;
}
function jalankan_(nama, args) {
  var F = perintah_(), f = Object.prototype.hasOwnProperty.call(F, nama) ? F[nama] : null; if (!f) throw new Error('Perintah tidak dikenal. Muat ulang halaman.');
  if (!SESI_.semua && !(PERINTAH[nama] ? PERINTAH[nama].some(function (m) { return SESI_.menu.indexOf(m) >= 0; }) : SESI_.data.indexOf(nama.replace(/^muat/, '').toLowerCase()) >= 0)) throw new Error('Akun ini tidak punya akses untuk itu. Minta Superadmin menambahkan menunya.');
  if (!SESI_.semua && SESI_.akses && PERINTAH[nama] && !/^(muat|pindai)/.test(nama)) { // menu yang hanya boleh dilihat tidak dihitung untuk menyimpan
    var A = SESI_.akses, boleh = SESI_.menu.filter(function (m) { return A[m] !== 'lihat'; }), pas = PERINTAH[nama].filter(function (m) { return boleh.indexOf(m) >= 0; }); if (!pas.length) throw new Error('Akun ini hanya boleh melihat menu ini.');
    if (pas.every(function (m) { return A[m] === 'catat'; }) && !baruSaja_(nama, args)) throw new Error('Akun ini hanya boleh mencatat data baru, tidak boleh mengubah atau membatalkan.');
    SESI_.menu = boleh;
  }
  return f.apply(null, args);
}
/** Untuk akun yang hanya boleh mencatat: benar kalau isinya data baru semua, bukan perubahan atau pembatalan. */
function baruSaja_(nama, args) {
  if (['simpanTitipResi', 'simpanSettle', 'simpanPos', 'simpanPetaSku', 'lengkapiAlamat', 'mintaUnggah', 'simpanBukti'].indexOf(nama) >= 0) return true; var u; try { u = JSON.parse(args[0]); } catch (e) { return false; }
  if (nama === 'simpanPasar') return !u.ubah; if (nama === 'simpanAlur') return ['batal', 'kembali'].indexOf(u.aksi) < 0; if (nama === 'simpanReturBatal') return u.aksi === 'terima' || u.aksi === 'susul';
  var ada = false; return Object.keys(u).every(function (g) { var o = u[g]; return o && typeof o === 'object' && Object.keys(o).every(function (k) { var x = o[k]; ada = true; return !!x && (!!x.buat && !x.hapus || nama === 'simpanOpname' && !x.status && !x.selesai && !x.grup || nama === 'simpanPindah' && !!x.diterima); }); }) && ada;
}
function cekKunci_(k) { if (!/^[0-9a-f]{64}$/.test(String(k))) throw new Error('Password belum benar.'); return k; }
/** Salah 5 kali dalam 15 menit: username itu ditahan 15 menit. */
function perangkat_(a) { return a.u + '|' + heks_(Utilities.computeHmacSha256Signature('perangkat|' + a.u + '|' + a.v, rahasia_())); }
function cobaPassword_(u, kunci, dev) { // perangkat yang pernah berhasil masuk punya hitungan sendiri, jadi orang lain tidak bisa membuat pemiliknya ikut tertahan
  var c = CacheService.getScriptCache(), p = /^[a-z0-9._-]{3,30}$/.test(u) ? ambilAkun_(u) : null, k = 'gagal_' + sidik_('', p && dev && dev === perangkat_(p) ? dev : u), n = Number(c.get(k)) || 0; if (n >= 5) throw new Error('Terlalu banyak percobaan. Coba lagi 15 menit lagi.');
  var a = /^[a-z0-9._-]{3,30}$/.test(u) ? ambilAkun_(u) : null; if (a && a.aktif && sidik_(a.g, cekKunci_(kunci)) === a.h) { c.remove(k); return a; }
  c.put(k, String(n + 1), 900); return null;
}
function masukAkun(username, kunci, dev) {
  var u = teks_(username).toLowerCase(), a = cobaPassword_(u, kunci, dev); if (a) return buatSesi_(a);
  if (!ambilAkun_(SUPER)) throw new Error('Superadmin belum dibuat. Pemilik membuatnya lewat alamat halaman masuk berakhiran ?pemilik.');
  throw new Error('Username atau password salah.');
}
function pasang_(a, kunci) { a.g = acakan_(); a.h = sidik_(a.g, cekKunci_(kunci)); a.v = acakan_().slice(0, 12); }
/** Berhenti kalau yang membuka bukan akun Google pemilik file 01. */
function pastikanPemilik_() {
  if (ANONIM) throw new Error('Password Superadmin hanya bisa diatur dengan akun Google pemilik.');
  var saya = ''; try { saya = Session.getActiveUser().getEmail(); if (saya !== Session.getEffectiveUser().getEmail()) saya = ''; } catch (e) {} var milik = induk_().getOwner(); milik = milik ? milik.getEmail() : '';
  if (!saya || saya.toLowerCase() !== milik.toLowerCase()) throw new Error('Password Superadmin hanya bisa diatur dengan akun Google pemilik file database' + (saya ? '. Sekarang masuk sebagai ' + saya : '') + '.');
}
/** Dipanggil halaman masuk sebelum menampilkan isian password baru Superadmin. Tidak mengubah apa pun. */
function cekPemilik() { pastikanPemilik_(); return true; }
/** Membuat Superadmin, atau mengganti passwordnya kalau lupa. Hanya untuk akun Google pemilik file 01. */
function aturSuper(kunci) {
  return terkunci_(function () {
    pastikanPemilik_();
    var a = ambilAkun_(SUPER) || { u: SUPER, nama: 'Superadmin', menu: [], aktif: true }; pasang_(a, kunci); props_().setProperty('AKUN_' + SUPER, JSON.stringify(a)); CacheService.getScriptCache().remove('gagal_' + sidik_('', SUPER));
    SESI_ = profil_(a); catat_('Pengguna', ['Password superadmin diatur']); return buatSesi_(a);
  });
}
function gantiPassword_(lama, baru, dev) {
  return terkunci_(function () { var a = cobaPassword_(SESI_.u, lama, dev); if (!a) throw new Error('Password lama salah.'); pasang_(a, baru); props_().setProperty('AKUN_' + a.u, JSON.stringify(a)); catat_('Pengguna', ['Ganti password ' + a.u]); return buatSesi_(a); });
}
function muatPengguna_() {
  var p = props_().getProperties(), l = Object.keys(p).filter(function (k) { return k.indexOf('AKUN_') === 0; }).map(function (k) { var a = JSON.parse(p[k]); return { u: a.u, nama: a.nama, menu: a.menu, akses: a.akses || {}, email: a.email || '', gd: a.gd || [], aktif: a.aktif, semua: a.u === SUPER }; });
  return JSON.stringify({ pengguna: l.sort(function (a, b) { return a.semua ? -1 : b.semua ? 1 : a.u < b.u ? -1 : 1; }) });
}
function simpanPengguna_(x) {
  return terkunci_(function () {
    var u = teks_(x.u).toLowerCase(), a = ambilAkun_(u), menu = (x.menu || []).filter(function (m) { return BUTUH[m]; }), nama = teks_(x.nama).slice(0, 80);
    if (!/^[a-z0-9._-]{3,30}$/.test(u)) throw new Error('Username 3 sampai 30 huruf kecil atau angka, tanpa spasi.'); if (u === SUPER) throw new Error('Superadmin tidak diubah dari sini.');
    if (x.buat && a) throw new Error('Username ' + u + ' sudah dipakai.'); if (!x.buat && !a) throw new Error('Pengguna tidak ditemukan. Muat ulang halaman.'); if (!nama) throw new Error('Isi nama atau departemen.'); if (!menu.length) throw new Error('Pilih minimal satu menu.'); if (x.buat && !x.kunci) throw new Error('Isi password.');
    var baru = a || { u: u }; baru.nama = nama; baru.menu = menu; if (x.email !== undefined) baru.email = emailSah_(x.email); if (x.akses) { baru.akses = {}; menu.forEach(function (m) { if (['lihat', 'catat'].indexOf(x.akses[m]) >= 0) baru.akses[m] = x.akses[m]; }); if (!Object.keys(baru.akses).length) delete baru.akses; } if (x.gd) baru.gd = [].concat(x.gd).map(kodeGd_).filter(satuGd_); if (baru.aktif && !x.aktif) baru.v = acakan_().slice(0, 12); baru.aktif = !!x.aktif; if (x.kunci) pasang_(baru, x.kunci); if (!baru.h) throw new Error('Isi password.');
    props_().setProperty('AKUN_' + u, JSON.stringify(baru)); if (x.kunci) CacheService.getScriptCache().remove('gagal_' + sidik_('', u)); catat_('Pengguna', [(x.buat ? 'Tambah ' : 'Ubah ') + u + ' (' + nama + '), menu: ' + menu.map(function (m) { var k = (baru.akses || {})[m]; return m + (k ? ' (' + k + ')' : ''); }).join(', ') + (x.aktif ? '' : ', nonaktif') + (x.kunci && !x.buat ? ', password diganti' : '')]);
    return muatPengguna_();
  });
}
function hapusPengguna_(u) { return terkunci_(function () { u = teks_(u).toLowerCase(); if (u === SUPER) throw new Error('Superadmin tidak bisa dihapus.'); props_().deleteProperty('AKUN_' + u); catat_('Pengguna', ['Hapus ' + u]); return muatPengguna_(); }); }
