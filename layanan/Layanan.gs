// BECUANDA Layanan: satu proyek untuk semua PT, mengerjakan yang butuh izin Google Drive dan email, yaitu
// 1. mengirim email dari sheet Antrean Email, 2. menyimpan dan membuka lampiran, 3. salinan harian semua file ERP, 4. memisah pesanan marketplace yang sudah banyak menjadi satu file per bulan.
// Dijalankan atas nama pemilik. Permintaan dari browser hanya dilayani kalau membawa tiket yang ditandatangani ERP (kunci bersamanya di sheet tersembunyi Layanan, file 01 setiap PT).
// Daftar PT (PT_) ada di Daftar.gs, dibuat build.py dari pt.json.
var LAMPIRAN_ = 'Lampiran ERP', SALINAN_ = 'Salinan ERP', AWAL_ = 4, BATAS_ = 240000, BANYAK_ = 100000;
function P_() { return PropertiesService.getScriptProperties(); }
function teks_(x) { return String(x === null || x === undefined ? '' : x).trim(); }
function pt_(kode) { var p = PT_.filter(function (p) { return p.kode === kode; })[0]; if (!p) throw new Error('PT tidak dikenal.'); return p; }
function zona_() { return 'Asia/Jakarta'; }
function hari_(t) { return Utilities.formatDate(t || new Date(), zona_(), 'yyyy-MM-dd'); }
function jam_(t) { return Utilities.formatDate(t || new Date(), zona_(), 'HH:mm'); }
function heks_(b) { return b.map(function (x) { return ('0' + ((x + 256) % 256).toString(16)).slice(-2); }).join(''); }

/** Dibuka pemilik dengan akun Google-nya: memberi izin dan memasang jadwal. Aman dibuka berkali-kali. */
function doGet() {
  var t = 'BECUANDA System. Layanan '; try { pasang_(); t += 'sudah aktif: email persetujuan, lampiran bukti, dan salinan harian berjalan otomatis. Halaman ini boleh ditutup.'; } catch (e) { t += 'belum aktif: ' + (e.message || e); }
  return ContentService.createTextOutput(t);
}
function pasang_() { if (!ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'tugas'; })) ScriptApp.newTrigger('tugas').timeBased().everyMinutes(30).create(); MailApp.getRemainingDailyQuota(); DriveApp.getRootFolder(); P_().setProperty('AKTIF', '1'); }
function doPost(e) {
  var x; try { x = { ok: layani_(JSON.parse(e.postData.contents)) }; } catch (err) { x = { err: String(err && err.message || err) }; }
  return ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON);
}
function kunci_(p, baru) { var c = CacheService.getScriptCache(), k = baru ? null : c.get('k_' + p.kode); if (k) return k; var sh = SpreadsheetApp.openById(p.file).getSheetByName('Layanan'); k = sh ? teks_(sh.getRange(2, 2).getValue()) : ''; if (k.length < 32) throw new Error('ERP PT ini belum siap memakai layanan.'); c.put('k_' + p.kode, k, 21600); return k; }
function tanda_(p, t, baru) { return heks_(Utilities.computeHmacSha256Signature(t, kunci_(p, baru))); }
function tiket_(p, x, f) { var t = String(x && x.t || ''), s = String(x && x.s || ''); if (!t || tanda_(p, t) !== s && tanda_(p, t, true) !== s) throw new Error('Tiketnya tidak sah. Muat ulang halaman.'); var o = JSON.parse(t); if (o.f !== f || !(o.h > Date.now())) throw new Error('Tiketnya sudah habis. Coba lagi.'); return o; }
function layani_(q) {
  var p = pt_(teks_(q.pt)), o; if (!P_().getProperty('AKTIF')) pasang_();
  if (q.f === 'ping') return kirimEmail_(p);
  if (q.f === 'unggah') return unggah_(p, tiket_(p, q.tiket, 'unggah'), q);
  if (q.f === 'lihat') { o = tiket_(p, q.tiket, 'lihat'); var b = DriveApp.getFileById(o.id).getBlob(); return { tipe: b.getContentType(), isi: Utilities.base64Encode(b.getBytes()) }; }
  if (q.f === 'buang') { o = tiket_(p, q.tiket, 'buang'); DriveApp.getFileById(o.id).setTrashed(true); return 1; }
  if (q.f === 'salin') { tiket_(p, q.tiket, 'salin'); return { selesai: salin_(p, Date.now() + BATAS_, true) }; }
  throw new Error('Perintah tidak dikenal.');
}
function folder_(jalur) { // [nama, nama, ...] mulai dari My Drive; dibuat kalau belum ada
  var k = 'F_' + jalur.join('/'), id = P_().getProperty(k); if (id) try { var g = DriveApp.getFolderById(id); if (!g.isTrashed()) return g; } catch (e) {}
  var f = DriveApp.getRootFolder(); jalur.forEach(function (n) { var it = f.getFoldersByName(n); f = it.hasNext() ? it.next() : f.createFolder(n); }); P_().setProperty(k, f.getId()); return f;
}

// ---------- lampiran ----------
var TIPE_ = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' };
function unggah_(p, o, q) {
  var tipe = teks_(q.tipe); if (!TIPE_[tipe]) throw new Error('Yang bisa dilampirkan hanya foto atau PDF.'); var isi = Utilities.base64Decode(String(q.isi || '')); if (!isi.length || isi.length > 6e6) throw new Error('Filenya kosong atau lebih dari 6 MB.');
  var awal = isi.slice(0, 4).map(function (x) { return (x + 256) % 256; }), cocok = { 'image/jpeg': [255, 216], 'image/png': [137, 80], 'image/webp': [82, 73], 'application/pdf': [37, 80] }[tipe]; if (awal[0] !== cocok[0] || awal[1] !== cocok[1]) throw new Error('Isi filenya tidak cocok dengan jenisnya.');
  var nama = teks_(q.nama).replace(/[\\\/:*?"<>|\x00-\x1f]/g, ' ').slice(0, 80) || 'bukti'; if (!/\.[a-z]{3,4}$/i.test(nama)) nama += '.' + TIPE_[tipe];
  var f = folder_([LAMPIRAN_, p.nama, 'Kas & Bank', o.b]).createFile(Utilities.newBlob(isi, tipe, o.n + ' - ' + nama)), t = JSON.stringify({ f: 'bukti', n: o.n, id: f.getId(), nama: nama, tipe: tipe, besar: isi.length, h: Date.now() + 600000 }); return { t: t, s: tanda_(p, t) };
}

// ---------- email ----------
function aman_(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function surat_(o) {
  return '<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#15171c"><p style="font-size:13px;color:#5d6470;margin:0 0 4px">' + aman_(o.pt) + '</p><h2 style="font-size:19px;margin:0 0 14px">' + aman_(o.judul) + '</h2><table style="border-collapse:collapse;width:100%;font-size:14px">' +
    o.info.map(function (r) { return '<tr><td style="padding:7px 12px 7px 0;color:#5d6470;border-top:1px solid #e4e8ef;white-space:nowrap;vertical-align:top">' + aman_(r[0]) + '</td><td style="padding:7px 0;border-top:1px solid #e4e8ef"><b>' + aman_(r[1]) + '</b></td></tr>'; }).join('') +
    '</table><p style="margin:20px 0"><a href="' + aman_(o.tautan) + '" style="background:#2a4fe0;color:#fff;text-decoration:none;padding:11px 20px;border-radius:8px;font-size:14px;display:inline-block">' + aman_(o.tombol) + '</a></p><p style="font-size:12px;color:#5d6470">Tombolnya membuka ERP. Masuk dengan username Anda. Email ini dikirim otomatis.</p></div>';
}
function kirimEmail_(p) {
  var L = LockService.getScriptLock(); if (!L.tryLock(25000)) return 0;
  try {
    var ss = SpreadsheetApp.openById(p.file), sh = ss.getSheetByName('Antrean Email'), n = sh ? sh.getLastRow() - AWAL_ + 1 : 0, jml = 0; if (n < 1) return 0;
    var a = Math.max(1, n - 300 + 1), v = sh.getRange(AWAL_ + a - 1, 1, n - a + 1, 6).getValues();
    for (var i = 0; i < v.length; i++) {
      if (teks_(v[i][4]) !== 'Menunggu') continue; var b = AWAL_ + a - 1 + i, ke = teks_(v[i][1]); if (MailApp.getRemainingDailyQuota() < ke.split(',').length) { ly_(ss, 4, { kuota: 0, w: hari_() + ' ' + jam_() }); break; }
      if (new Date() - v[i][0] > 3 * 864e5) { sh.getRange(b, 5).setValue('Lewat 3 hari'); continue; }
      sh.getRange(b, 5).setValue('Dikirim'); SpreadsheetApp.flush(); // ditandai dulu, supaya tidak terkirim dua kali
      try { var o = JSON.parse(v[i][3]); MailApp.sendEmail({ to: ke, subject: teks_(v[i][2]), body: o.judul + '\n\n' + o.info.map(function (r) { return r[0] + ': ' + r[1]; }).join('\n') + '\n\n' + o.tautan, htmlBody: surat_(o), name: o.pt + ' - ERP' }); sh.getRange(b, 5, 1, 2).setValues([['Terkirim', new Date()]]); jml++; }
      catch (e) { sh.getRange(b, 5).setValue('Gagal: ' + String(e.message || e).slice(0, 150)); }
    }
    if (jml) ly_(ss, 4, { kuota: MailApp.getRemainingDailyQuota(), w: hari_() + ' ' + jam_() }); return jml;
  } finally { L.releaseLock(); }
}
function ly_(ss, baris, isi) { var sh = ss.getSheetByName('Layanan'); if (sh) sh.getRange(baris, 2).setValue(typeof isi === 'object' ? JSON.stringify(isi) : isi); }

// ---------- salinan harian ----------
// Satu salinan untuk setiap file, diganti setiap hari. Salinan baru dibuat dulu, baru yang lama dihapus. File yang tidak berubah sejak salinan terakhir dilewati.
function linkData_(ss) { var sh = ss.getSheetByName('Link Data'); return sh.getRange(1, 1, Math.min(300, sh.getMaxRows()), 3).getValues().map(function (r, i) { var m = /[-\w]{25,}/.exec(teks_(r[1])); return { nama: teks_(r[0]), id: m ? m[0] : '', ket: teks_(r[2]), baris: i + 1 }; }).filter(function (x) { return x.nama; }); }
function hapusSalinan_(id) { try { var f = DriveApp.getFileById(id); if (!/^Salinan - /.test(f.getName())) return; try { Drive.Files.remove(id); } catch (e) { f.setTrashed(true); } } catch (e) {} } // hanya file yang dibuat di sini; dihapus permanen supaya tidak memenuhi Sampah
function salin_(p, batas, paksa) { // true kalau semua file PT ini sudah disalin hari ini
  var k = 'SALIN_' + p.kode, s = JSON.parse(P_().getProperty(k) || '{}'), H = hari_(), ss; s.f = s.f || {}; if (s.hari === H && !paksa) return true; if (paksa && s.hari === H) s.ulang = 1;
  var L = LockService.getScriptLock(); if (!L.tryLock(5000)) return false;
  try {
    ss = SpreadsheetApp.openById(p.file); var ada = {}, l = [{ id: p.file }].concat(linkData_(ss)).filter(function (x) { if (!x.id || ada[x.id]) return false; ada[x.id] = 1; return true; }), F = folder_([SALINAN_, p.nama]), gagal = [];
    for (var i = 0; i < l.length; i++) {
      if (Date.now() > batas) { P_().setProperty(k, JSON.stringify(s)); return false; } var id = l[i].id, y = s.f[id];
      try { var asli = DriveApp.getFileById(id), mod = +asli.getLastUpdated(); if (y && (y.m === mod || y.h === H && !s.ulang)) continue;
        var baru = asli.makeCopy('Salinan - ' + asli.getName(), F); s.f[id] = { i: baru.getId(), m: mod, h: H }; P_().setProperty(k, JSON.stringify(s)); if (y) hapusSalinan_(y.i); }
      catch (e) { gagal.push((l[i].nama || 'File 01') + ': ' + String(e.message || e).slice(0, 80)); }
    }
    s.hari = H; delete s.ulang; P_().setProperty(k, JSON.stringify(s)); ly_(ss, 3, { w: H + ' ' + jam_(), n: l.length - gagal.length, url: F.getUrl(), gagal: gagal }); return true;
  } finally { L.releaseLock(); }
}

// ---------- pesanan marketplace per bulan ----------
// Berlaku untuk PT yang pesanannya sudah lebih dari 100.000 baris. Bulan ini dan bulan lalu tetap di file Penjualan; bulan sebelumnya pindah ke satu file per bulan, dan ERP membacanya dari baris "Arsip Marketplace yyyy-mm" di Link Data.
// Yang dipindah hanya pesanan yang sudah selesai. Urutannya: salin, cocokkan jumlah baris dan nilainya, baru dihapus dari file asal. Salinan hariannya dibuat lebih dulu.
var JB_ = 21;
function bulan_(x) { return x instanceof Date ? Utilities.formatDate(x, zona_(), 'yyyy-MM') : /^\d{2}\/\d{2}\/\d{4}/.test(teks_(x)) ? teks_(x).slice(6, 10) + '-' + teks_(x).slice(3, 5) : /^\d{4}-\d{2}-\d{2}/.test(teks_(x)) ? teks_(x).slice(0, 7) : ''; }
function mundur_(b, n) { var y = Number(b.slice(0, 4)), m = Number(b.slice(5)) - 1 - n; y += Math.floor(m / 12); m = (m % 12 + 12) % 12; return y + '-' + ('0' + (m + 1)).slice(-2); }
function isiBaris_(sh) { var m = sh.getMaxRows(), c = sh.getRange(m, 1), r = teks_(c.getValue()) ? m : c.getNextDataCell(SpreadsheetApp.Direction.UP).getRow(); return Math.max(0, r - AWAL_ + 1); }
function sel_(x) { return typeof x === 'string' && x ? "'" + x : x; } // teks tetap teks: nomor pesanan yang panjang tidak berubah menjadi angka
function kelompok_(no) { var l = []; for (var i = 0; i < no.length;) { var z = i; while (z + 1 < no.length && no[z + 1] - no[z] < 400 && no[z + 1] - no[i] < 15000) z++; l.push([no[i], no[z], i, z]); i = z + 1; } return l; } // baris berdekatan dibaca sekaligus
function fileBulan_(ss1, asal, sh, nama, judul, ket, perlu) { // file bulanan yang sudah ada, atau dibuat baru di folder yang sama
  var x = linkData_(ss1).filter(function (x) { return x.nama === nama; })[0]; if (x && x.id) return SpreadsheetApp.openById(x.id);
  var b = SpreadsheetApp.create(judul), W = sh.getLastColumn(), t = b.getSheets()[0]; b.setSpreadsheetTimeZone(asal.getSpreadsheetTimeZone()); t.setName('SO Marketplace');
  if (t.getMaxColumns() < W) t.insertColumnsAfter(t.getMaxColumns(), W - t.getMaxColumns()); t.getRange(1, 1, 3, W).setValues(sh.getRange(1, 1, 3, W).getValues()); t.getRange(3, 1, 1, W).setFontWeight('bold'); t.setFrozenRows(3);
  t.getRange(1, 1, t.getMaxRows(), W).setNumberFormat('@'); t.getRange(AWAL_, 10, t.getMaxRows() - AWAL_ + 1, 6).setNumberFormat('#,##0'); t.getRange(AWAL_, 2, t.getMaxRows() - AWAL_ + 1, 1).setNumberFormat('dd/MM/yyyy'); if (W > JB_) t.getRange(AWAL_, JB_ + 1, t.getMaxRows() - AWAL_ + 1, W - JB_).setNumberFormat('dd/MM/yyyy');
  var f = DriveApp.getFileById(b.getId()), ind = DriveApp.getFileById(asal.getId()).getParents(); if (ind.hasNext()) f.moveTo(ind.next());
  var L = ss1.getSheetByName('Link Data'), v = L.getRange(1, 1, Math.min(300, L.getMaxRows()), 1).getValues(), n = 0; v.forEach(function (r, i) { if (teks_(r[0])) n = i + 1; }); if (n + 1 > L.getMaxRows()) L.insertRowsAfter(L.getMaxRows(), 20);
  L.getRange(n + 1, 1, 1, 3).setValues([[nama, 'https://docs.google.com/spreadsheets/d/' + b.getId() + '/edit', ket]]); SpreadsheetApp.flush(); return b;
}
function pindahkan_(sh, no, t, mulai) { // menyalin baris no (urut) dari sh ke bawah t; mengembalikan {n, rp}
  var W = Math.min(sh.getLastColumn(), t.getMaxColumns()), ke = mulai, rp = 0, kurang = AWAL_ + mulai + no.length - 1 - t.getMaxRows(); if (kurang > 0) t.insertRowsAfter(t.getMaxRows(), kurang);
  kelompok_(no).forEach(function (g) { var v = sh.getRange(AWAL_ + g[0] - 1, 1, g[1] - g[0] + 1, W).getValues(), o = []; for (var i = g[2]; i <= g[3]; i++) { var r = v[no[i] - g[0]]; rp += Number(r[12]) || 0; o.push(r.map(sel_)); } t.getRange(AWAL_ + ke, 1, o.length, W).setValues(o); ke += o.length; });
  SpreadsheetApp.flush(); return { n: no.length, rp: rp };
}
function cocok_(t, mulai, h) { var v = t.getRange(AWAL_ + mulai, 1, h.n, 13).getValues(), rp = 0, n = 0; v.forEach(function (r) { if (teks_(r[0])) n++; rp += Number(r[12]) || 0; }); return n === h.n && Math.abs(rp - h.rp) < 1; }
function buangBaris_(sh, no) { // dari bawah, supaya nomor baris di atasnya tidak bergeser
  kelompok_(no).reverse().forEach(function (g) { var n = g[1] - g[0] + 1, h = g[3] - g[2] + 1; if (h < n) { var W = sh.getLastColumn(), buang = {}; for (var i = g[2]; i <= g[3]; i++) buang[no[i] - g[0]] = 1; var v = sh.getRange(AWAL_ + g[0] - 1, 1, n, W).getValues().filter(function (r, i) { return !buang[i]; }).map(function (r) { return r.map(sel_); }); sh.getRange(AWAL_ + g[0] - 1, 1, v.length, W).setValues(v); } sh.deleteRows(AWAL_ + g[0] - 1 + n - h, h); }); SpreadsheetApp.flush();
}
/** Satu bulan setiap kali dijalankan. true kalau tidak ada lagi yang perlu dipindah. */
function rapikan_(p) {
  var ss1 = SpreadsheetApp.openById(p.file), LD = linkData_(ss1), so = LD.filter(function (x) { return x.nama === 'Sales Order' && x.id; })[0]; if (!so) return true;
  var asal = SpreadsheetApp.openById(so.id), sh = asal.getSheetByName('SO Marketplace'), n = sh ? isiBaris_(sh) : 0, sudah = LD.some(function (x) { return /^Arsip Marketplace \d{4}-\d{2}/i.test(x.nama); }); if (!n || !sudah && n < BANYAK_) return true;
  var kini = hari_().slice(0, 7), batas = mundur_(kini, 1), tua = mundur_(kini, 3), v = sh.getRange(AWAL_, 1, n, 4).getValues(), kl = sh.getRange(AWAL_, JB_, n, 1).getValues(), O = {}, bln = {};
  v.forEach(function (r, i) { var no = teks_(r[0]); if (!no) return; var b = bulan_(r[1]), st = teks_(r[3]), k = teks_(kl[i][0]), boleh = b && b < batas && (st === 'Batal' ? !k || k.indexOf('SP-') === 0 : !!k && (st === 'Selesai' || b < tua)), o = O[no] = O[no] || { b: b, boleh: true, no: [] }; if (!boleh || o.b !== b) o.boleh = false; o.no.push(i + 1); });
  Object.keys(O).forEach(function (k) { var o = O[k]; if (o.boleh) bln[o.b] = (bln[o.b] || 0) + o.no.length; }); var B = Object.keys(bln).filter(function (b) { return bln[b] >= 200 || sudah && b === mundur_(kini, 2) && bln[b]; }).sort()[0];
  if (!B) return arsipLama_(p, ss1, LD);
  var pilih = []; Object.keys(O).forEach(function (k) { if (O[k].boleh && O[k].b === B) pilih.push.apply(pilih, O[k].no); }); pilih.sort(function (a, b) { return a - b; });
  ly_(ss1, 5, Date.now()); SpreadsheetApp.flush(); Utilities.sleep(30000); // ERP menolak menulis pesanan selama ini
  try {
    if (isiBaris_(sh) !== n) return false; // ada yang baru menyimpan, diulang setengah jam lagi
    var t = fileBulan_(ss1, asal, sh, 'Arsip Marketplace ' + B, '06. Pesanan Marketplace ' + p.nama + ' ' + B, '', pilih.length).getSheetByName('SO Marketplace'), m = isiBaris_(t);
    if (m) { var ada = {}, ulang = false; t.getRange(AWAL_, 1, m, 1).getValues().forEach(function (r) { ada[teks_(r[0])] = 1; }); ulang = pilih.some(function (i) { return ada[teks_(v[i - 1][0])]; }); if (ulang) { // percobaan sebelumnya terputus setelah menyalin: barisnya dibuang dari file bulanan, lalu disalin lagi
      var mau = {}, br = []; pilih.forEach(function (i) { mau[teks_(v[i - 1][0])] = 1; }); t.getRange(AWAL_, 1, m, 1).getValues().forEach(function (r, i) { if (mau[teks_(r[0])]) br.push(i + 1); }); if (br.length === m) { t.getRange(AWAL_, 1, m, t.getMaxColumns()).clearContent(); } else buangBaris_(t, br); SpreadsheetApp.flush(); m = isiBaris_(t); } }
    var h = pindahkan_(sh, pilih, t, m); if (!cocok_(t, m, h)) throw new Error('Jumlah pesanan ' + B + ' tidak cocok setelah disalin. Tidak ada yang dihapus.');
    buangBaris_(sh, pilih); catat_(ss1, 'Pesanan ' + B + ' dipindah ke file bulanan: ' + h.n + ' baris, nilai ' + Math.round(h.rp)); return false;
  } finally { ly_(ss1, 5, ''); SpreadsheetApp.flush(); }
}
/** Arsip lama yang berisi banyak bulan dipecah juga. File arsipnya tetap ada, hanya namanya di Link Data yang diganti. */
function arsipLama_(p, ss1, LD) {
  var x = LD.filter(function (x) { return x.nama === 'Arsip Marketplace' && x.id; })[0]; if (!x) return true;
  var asal = SpreadsheetApp.openById(x.id), sh = asal.getSheetByName('SO Marketplace'), n = isiBaris_(sh), k = 'ARSIP_' + p.kode, s = JSON.parse(P_().getProperty(k) || '{}'), bln = {}; s.b = s.b || {};
  (n ? sh.getRange(AWAL_, 2, n, 1).getValues() : []).forEach(function (r, i) { var b = bulan_(r[0]) || 'kosong'; (bln[b] = bln[b] || []).push(i + 1); }); if (bln.kosong) throw new Error('Arsip lama punya ' + bln.kosong.length + ' baris tanpa tanggal.');
  var B = Object.keys(bln).sort().filter(function (b) { return !s.b[b]; })[0];
  if (B) { var t = fileBulan_(ss1, asal, sh, 'Arsip Marketplace baru ' + B + 'b', '06. Pesanan Marketplace ' + p.nama + ' ' + B + ' (arsip)', 'tanpa wilayah', bln[B].length).getSheetByName('SO Marketplace'), m = isiBaris_(t); if (m) t.getRange(AWAL_, 1, m, t.getMaxColumns()).clearContent(); var h = pindahkan_(sh, bln[B], t, 0); if (!cocok_(t, 0, h)) throw new Error('Arsip ' + B + ' tidak cocok setelah disalin.'); s.b[B] = h.n; P_().setProperty(k, JSON.stringify(s)); return false; }
  var total = Object.keys(s.b).reduce(function (a, b) { return a + s.b[b]; }, 0); if (total !== n) throw new Error('Jumlah arsip per bulan ' + total + ', seharusnya ' + n + '.');
  // semua bulan sudah cocok: ERP dialihkan sekaligus dari arsip lama ke file per bulan
  var L = ss1.getSheetByName('Link Data'), v = L.getRange(1, 1, Math.min(300, L.getMaxRows()), 1).getValues(); v.forEach(function (r) { var q = teks_(r[0]); if (q === 'Arsip Marketplace') r[0] = 'Arsip Wilayah'; else if (/^Arsip Marketplace baru /.test(q)) r[0] = q.replace(' baru ', ' '); }); L.getRange(1, 1, v.length, 1).setValues(v); SpreadsheetApp.flush();
  catat_(ss1, 'Arsip lama dipecah menjadi ' + Object.keys(s.b).length + ' file bulanan, ' + n + ' baris'); return true;
}
function catat_(ss1, t) { var sh = ss1.getSheetByName('Log ERP'); if (sh) sh.appendRow([new Date(), 'otomatis', 'Pesanan per Bulan', t]); }

// ---------- jadwal, setiap 30 menit ----------
function tugas() {
  var mulai = Date.now(), batas = mulai + BATAS_, J = Number(Utilities.formatDate(new Date(), zona_(), 'H')), semua = true;
  PT_.forEach(function (p) { try { kirimEmail_(p); } catch (e) { console.warn(p.kode + ' email ' + e); } });
  if (J < 1) return; PT_.forEach(function (p) { if (Date.now() > batas) { semua = false; return; } try { if (!salin_(p, batas)) semua = false; } catch (e) { semua = false; console.warn(p.kode + ' salin ' + e); } });
  if (!semua || J >= 5 || Date.now() - mulai > 90000) return; // pesanan dirapikan jam 01.00 sampai 05.00, setelah salinannya selesai
  for (var i = 0; i < PT_.length; i++) try { if (!rapikan_(PT_[i])) return; } catch (e) { console.warn(PT_[i].kode + ' rapi ' + e); P_().setProperty('GALAT_' + PT_[i].kode, hari_() + ' ' + String(e.message || e)); }
}
