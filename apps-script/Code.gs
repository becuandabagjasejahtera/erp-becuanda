/**
 * ERP BECUANDA: penghubung web ERP dengan Google Sheets.
 * Dipasang di spreadsheet lewat Extensions > Apps Script.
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
  var kunciTulis = LockService.getDocumentLock();
  if (!kunciTulis.tryLock(20000)) throw new Error('Sedang ada yang menyimpan. Coba lagi sebentar.');
  try {
    var ubah = JSON.parse(isi), sh = sheet_(), d = bacaCoa_(sh), ringkas = [];
    if (ubah.cf) { d.cf = terapkan_(d.cf, ubah.cf, function (c) { return c.id; }, ringkas, periksaCf_); }
    if (ubah.akun) { d.akun = terapkan_(d.akun, ubah.akun, function (a) { return kunci_(a.kode); }, ringkas, function (a) { periksaAkun_(a, d); }); periksaKode_(d.akun); }
    if (ubah.cf) { tulisCf_(sh, ubah.cf, d.cf); SpreadsheetApp.flush(); }
    if (ubah.akun) tulisAkun_(sh, ubah.akun, d.akun);
    catat_(ringkas);
    SpreadsheetApp.flush();
    return JSON.stringify(bacaCoa_(sh));
  } finally { kunciTulis.releaseLock(); }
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
    var baru = {}; [lama || {}, u].forEach(function (o) { Object.keys(o).forEach(function (f) { baru[f] = o[f]; }); });
    delete baru.hapus; periksa(baru);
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
function catat_(ringkas) {
  if (!ringkas.length) return;
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(LOG);
  if (!sh) { sh = ss.insertSheet(LOG, ss.getNumSheets()); sh.appendRow(['Waktu', 'Pengguna', 'Menu', 'Perubahan']); sh.setFrozenRows(1); }
  var siapa = ''; try { siapa = Session.getActiveUser().getEmail(); } catch (e) { }
  sh.appendRow([new Date(), siapa || 'Tidak diketahui', 'COA', aman_(ringkas.slice(0, 20).join('; ') + (ringkas.length > 20 ? '; dan ' + (ringkas.length - 20) + ' lainnya' : ''))]);
}
