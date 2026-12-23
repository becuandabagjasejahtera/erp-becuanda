/**
 * ERP BECUANDA: penghubung web ERP dengan Google Sheets.
 * Dipasang di spreadsheet lewat Extensions > Apps Script.
 * Sheet COA: akun di kolom A sampai Q, akun arus kas di kolom R sampai U, data mulai baris 4.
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
    if (ubah.cf) { tulisCf_(sh, d.cf); SpreadsheetApp.flush(); }
    if (ubah.akun) tulisAkun_(sh, d.akun);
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
function bacaCoa_(sh) {
  var n = Math.max(1, sh.getLastRow() - AWAL + 1), v = sh.getRange(AWAL, 1, n, 33).getValues(), akun = [], cf = [], type2 = [], analisis = [];
  v.forEach(function (r) {
    if (teks_(r[2])) akun.push({ kode: teks_(r[2]).replace(/\s/g, ''), nama: teks_(r[3]), account: /^sub/i.test(r[5]) ? 'Sub' : 'Head', tipe: teks_(r[6]), type2: teks_(r[7]), pos: teks_(r[8]).toUpperCase(), saldo: teks_(r[9]).toUpperCase(), kasbank: !!teks_(r[10]), awal: Number(r[11]) || 0, cfd: cf_(r[13]), cfk: cf_(r[14]), analisis: teks_(r[15]), nonaktif: /^nonaktif$/i.test(teks_(r[16])) });
    if (teks_(r[17])) cf.push({ id: kunci_(teks_(r[17])) + '~' + teks_(r[18]), kode: teks_(r[17]), nama: teks_(r[18]), kelompok: teks_(r[20]) });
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
    peta[k] = baru; ringkas.push((lama ? 'Ubah ' : 'Tambah ') + baru.kode + ' ' + baru.nama);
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
function urutKode_(k) { return (k.match(/\d+|[.\-]/g) || []).map(function (x) { return /\d/.test(x) ? ('00000' + x).slice(-5) : x === '.' ? '!' : '#'; }).join(''); }
function siapkan_(sh, n) { var kurang = AWAL + n - 1 - sh.getMaxRows(); if (kurang > 0) sh.insertRowsAfter(sh.getMaxRows(), kurang + 50); }
function barisLama_(sh, kolom) { var v = sh.getRange(AWAL, kolom, Math.max(1, sh.getLastRow() - AWAL + 1), 1).getValues(), n = 0; v.forEach(function (r, i) { if (teks_(r[0])) n = i + 1; }); return n; }
function tulisAkun_(sh, l) {
  l.sort(function (a, b) { var x = urutKode_(a.kode), y = urutKode_(b.kode); return x < y ? -1 : x > y ? 1 : 0; });
  var n = l.length, lama = barisLama_(sh, 3); siapkan_(sh, n);
  if (!teks_(sh.getRange(3, 17).getValue())) sh.getRange(3, 17).setValue('Status');
  if (n) {
    sh.getRange(AWAL, 3, n, 2).setValues(l.map(function (a) { return [aman_(a.kode), aman_(a.nama)]; }));
    sh.getRange(AWAL, 6, n, 7).setValues(l.map(function (a) { return [a.account + ' Account', aman_(a.tipe), aman_(a.type2), a.pos, a.saldo, a.kasbank ? 'Kas & Bank' : '', a.awal || '']; }));
    sh.getRange(AWAL, 14, n, 4).setValues(l.map(function (a) { return [aman_(a.cfd), aman_(a.cfk), aman_(a.analisis), a.nonaktif ? 'Nonaktif' : '']; }));
    sh.getRange(AWAL, 1, n, 2).setFormulas(l.map(function (a, i) { var b = AWAL + i; return ['=ROW(B' + b + ')', '=LEFT(C' + b + ',' + (a.kode.length === 1 ? 1 : 3) + ')&"-"']; }));
    sh.getRange(AWAL, 5, n, 1).setFormulas(l.map(function (a, i) { var b = AWAL + i; return ['=C' + b + '&" | "&D' + b]; }));
    sh.getRange(AWAL, 1, n, 17).setFontWeights(l.map(function (a) { var w = []; for (var i = 0; i < 17; i++) w.push(a.account === 'Head' ? 'bold' : 'normal'); return w; }));
  }
  if (lama > n) { sh.getRange(AWAL + n, 1, lama - n, 12).clearContent(); sh.getRange(AWAL + n, 14, lama - n, 4).clearContent(); }
}
function tulisCf_(sh, l) {
  l.sort(function (a, b) { return a.kode < b.kode ? -1 : a.kode > b.kode ? 1 : 0; });
  var n = l.length, lama = barisLama_(sh, 18); siapkan_(sh, n);
  if (n) {
    sh.getRange(AWAL, 18, n, 2).setValues(l.map(function (c) { return [aman_(c.kode), aman_(c.nama)]; }));
    sh.getRange(AWAL, 20, n, 1).setFormulas(l.map(function (c, i) { var b = AWAL + i; return ['=R' + b + '&" | "&S' + b]; }));
    sh.getRange(AWAL, 21, n, 1).setValues(l.map(function (c) { return [aman_(c.kelompok)]; }));
  }
  if (lama > n) sh.getRange(AWAL + n, 18, lama - n, 4).clearContent();
}
function catat_(ringkas) {
  if (!ringkas.length) return;
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(LOG);
  if (!sh) { sh = ss.insertSheet(LOG, ss.getNumSheets()); sh.appendRow(['Waktu', 'Pengguna', 'Menu', 'Perubahan']); sh.setFrozenRows(1); }
  var siapa = ''; try { siapa = Session.getActiveUser().getEmail(); } catch (e) { }
  sh.appendRow([new Date(), siapa || 'Tidak diketahui', 'COA', aman_(ringkas.slice(0, 20).join('; ') + (ringkas.length > 20 ? '; dan ' + (ringkas.length - 20) + ' lainnya' : ''))]);
}
