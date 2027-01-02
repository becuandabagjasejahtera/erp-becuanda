// Lanjutan Code.gs: pencatat user dan waktu di setiap baris, riwayat perubahan, pengajuan pencairan, bukti transaksi kas, email persetujuan, dan pesanan yang dipisah per bulan.
// Proyek ini hanya punya izin Google Sheets. Yang butuh izin Drive dan email dikerjakan proyek terpisah "BECUANDA Layanan" (folder layanan/), supaya ERP tidak ikut berhenti kalau izin itu belum diberikan.

// ========== User dan waktu input di setiap baris ==========
// Empat kolom di kanan tabel setiap sheet. Dicari dari judulnya, jadi boleh digeser asal judulnya tetap.
var CAP_ = ['User Input', 'Waktu Input', 'User Ubah', 'Waktu Ubah'], TANPA_CAP = ['Persetujuan', 'Bukti Transaksi'], KUNCI_CAP = { Absensi: [1, 2], 'Data Gaji': [1, 2], 'Peta SKU': [1, 2, 3], 'Struktur Produk': [1] };
function kolomCap_(sh, lebar) {
  var n = Math.min(sh.getMaxColumns(), 120), j = sh.getRange(3, 1, 1, n).getValues()[0].map(teks_), c = j.indexOf(CAP_[0]), a = lebar; if (c >= 0) return c + 1;
  c = Math.max(a, sh.getLastColumn()) + 2; // satu kolom dikosongkan, untuk kolom ERP yang mungkin bertambah
  if (sh.getMaxColumns() < c + 3) sh.insertColumnsAfter(sh.getMaxColumns(), c + 3 - sh.getMaxColumns());
  sh.getRange(3, c, 1, 4).setValues([CAP_]); try { sh.getRange(3, lebar).copyTo(sh.getRange(3, c, 1, 4), { formatOnly: true }); [c + 1, c + 3].forEach(function (k) { sh.getRange(AWAL, k, sh.getMaxRows() - AWAL + 1, 1).setNumberFormat('dd/MM/yyyy HH:mm'); }); } catch (e) {}
  return c;
}
/** Dipanggil sebelum barisnya ditulis. baru: {nomor baris: kunci barisnya, kosong kalau dihapus}. kk: kolom kunci. hanya: kunci yang berubah, kalau baris lain ikut ditulis ulang hanya karena bergeser. */
function capBaris_(sh, lebar, kk, baru, hanya) {
  try {
    var no = Object.keys(baru).map(Number).sort(function (a, b) { return a - b; }); if (!no.length || TANPA_CAP.indexOf(sh.getName()) >= 0) return;
    var c = kolomCap_(sh, lebar), U = SESI_ && SESI_.u || 'sistem', W = new Date(), blok = [], lama = {}, ada = {}, pakai = {}, K = Math.max.apply(null, kk), m = sh.getMaxRows() - AWAL + 1;
    for (var i = 0; i < no.length;) { var z = i; while (z + 1 < no.length && no[z + 1] - no[z] < 200) z++; blok.push({ a: no[i], z: no[z] }); i = z + 1; }
    var kunci = function (r) { return kk.map(function (k) { return r[k - 1] instanceof Date ? +r[k - 1] : teks_(r[k - 1]); }).join('|').replace(/^\|+$/, ''); }, jadi = function (k) { return Array.isArray(k) ? kunci(k) : String(k || '').replace(/^'/, ''); };
    no.forEach(function (i) { var k = baru[i] = jadi(baru[i]); if (k) pakai[k] = 1; });
    blok.forEach(function (b) { var n = Math.min(b.z, m) - b.a + 1; b.s = []; b.k = []; if (n > 0) { b.s = sh.getRange(AWAL + b.a - 1, c, n, 4).getValues(); sh.getRange(AWAL + b.a - 1, 1, n, K).getValues().forEach(function (r, i) { var k = b.k[i] = kunci(r); if (!k) return; ada[k] = 1; if (!lama[k] || !lama[k][0]) lama[k] = b.s[i]; }); } while (b.s.length < b.z - b.a + 1) b.s.push(['', '', '', '']); });
    if (no[no.length - 1] > m) siapkan_(sh, no[no.length - 1]);
    blok.forEach(function (b) {
      for (var i = b.a; i <= b.z; i++) { if (baru[i] === undefined) continue; var k = baru[i], q = b.k[i - b.a];
        if (!k) { b.s[i - b.a] = ['', '', '', '']; continue; } if (!ada[k] && q && !pakai[q]) { lama[k] = b.s[i - b.a]; ada[k] = 1; } // namanya diganti
        var l = lama[k] || ['', '', '', '']; b.s[i - b.a] = !ada[k] ? [U, W, '', ''] : hanya && !hanya[k] ? l : [l[0], l[1], U, W]; }
      sh.getRange(AWAL + b.a - 1, c, b.s.length, 4).setValues(b.s);
    });
  } catch (e) { console.warn('cap ' + e); } // pencatatnya tidak boleh menggagalkan penyimpanan
}
function capPeta_(sh, peta, lebar) { var b = {}, kk = KUNCI_CAP[sh.getName()] || [1]; Object.keys(peta).forEach(function (n) { b[n] = peta[n] ? peta[n].slice(0, 3).map(function (x) { return typeof x === 'string' ? x.replace(/^'/, '') : x; }) : ''; }); capBaris_(sh, lebar, kk, b); }

function capPasar_(sh, mulai, l) { var b = {}; l.forEach(function (r, i) { b[mulai + i] = r[0]; }); capBaris_(sh, JUDUL_MP.length, [1], b); }

// Siapa dan kapan satu transaksi dicatat, untuk ditampilkan di rinciannya
var LETAK_CAP = { kas: ['Buku Kas & Bank', 'Konsol'], manual: ['Buku Kas & Bank', 'Jurnal Manual'], aset: ['Buku Kas & Bank', 'Aset'], cair: ['Buku Kas & Bank', 'Pengajuan Pencairan'], pr: ['Purchase Order', 'PR'], po: ['Purchase Order', 'PO'], so: ['Sales Order', 'SO Non Marketplace'], masuk: ['Warehouse', 'IN'], keluar: ['Warehouse', 'OUT'], retur: ['Warehouse', 'RETUR'], pindah: ['Warehouse', 'Pindah Gudang'], opname: ['Warehouse', 'Stock Opname'], produksi: ['Warehouse', 'Laporan Produksi'], kirim: ['Warehouse', 'Kirim ke Gudang'] };
function muatCap(data, nomor) { jaga_();
  var l = LETAK_CAP[data], no = teks_(nomor); if (!l || !no || !SESI_.semua && SESI_.data.indexOf(data) < 0) throw new Error('Akun ini tidak punya akses untuk itu.');
  var ss = fileLuar_(l[0]), sh = ss.getSheetByName(l[1]); if (!sh) return '{}'; var j = sh.getRange(3, 1, 1, Math.min(sh.getMaxColumns(), 120)).getValues()[0].map(teks_), c = j.indexOf(CAP_[0]) + 1; if (!c) return '{}';
  var n = akhirKolom_(sh, 1) - AWAL + 1, f = n > 0 ? sh.getRange(AWAL, 1, n, 1).createTextFinder(no).matchEntireCell(true).findAll()[0] : null; if (!f) return '{}';
  var r = sh.getRange(f.getRow(), c, 1, 4).getValues()[0], tz = ss.getSpreadsheetTimeZone(), w = function (x) { return x instanceof Date ? Utilities.formatDate(x, tz, 'dd/MM/yyyy HH:mm') : teks_(x); }, N = function (u) { u = teks_(u); var a = u && ambilAkun_(u); return a ? a.nama + ' (' + u + ')' : u; };
  return JSON.stringify({ u: N(r[0]), w: w(r[1]), u2: N(r[2]), w2: w(r[3]) });
}
/** Menu Riwayat Perubahan: isi sheet Log ERP antara dua tanggal, paling banyak 3.000 baris terbaru. */
function muatRiwayat_(dari, sampai) {
  var ss = induk_(), sh = ss.getSheetByName(LOG), tz = ss.getSpreadsheetTimeZone(), n = sh ? sh.getLastRow() - 1 : 0, l = [], lebih = false, B = 2000; if (!/^\d{4}-\d{2}-\d{2}$/.test(dari) || !/^\d{4}-\d{2}-\d{2}$/.test(sampai)) throw new Error('Tanggal belum benar.');
  for (var z = n; z > 0 && !lebih; z -= B) { var a = Math.max(1, z - B + 1), v = sh.getRange(a + 1, 1, z - a + 1, 4).getValues(), tua = false;
    for (var i = v.length - 1; i >= 0; i--) { var r = v[i], t = r[0] instanceof Date ? Utilities.formatDate(r[0], tz, 'yyyy-MM-dd') + ' ' + Utilities.formatDate(r[0], tz, 'HH:mm') : ''; if (!t || t.slice(0, 10) > sampai) continue; if (t.slice(0, 10) < dari) { tua = true; continue; } if (l.length >= 3000) { lebih = true; break; } l.push([t, teks_(r[1]), teks_(r[2]), teks_(r[3])]); }
    if (tua) break; }
  return JSON.stringify({ l: l, lebih: lebih });
}

// ========== Penghubung ke proyek BECUANDA Layanan ==========
// Sheet tersembunyi Layanan di file 01 menyimpan kunci bersama. Browser membawa tiket yang ditandatangani kunci itu, berlaku 10 menit, dan hanya untuk satu keperluan.
var LY_ = 'Layanan', ANTRE_ = 'Antrean Email', JUDUL_EM = ['Waktu', 'Kepada', 'Judul', 'Isi', 'Status', 'Terkirim'];
function sheetLy_() {
  var ss = induk_(), sh = ss.getSheetByName(LY_); if (sh) return sh; sh = ss.insertSheet(LY_, ss.getNumSheets());
  sh.getRange(1, 1, 5, 2).setValues([['Penghubung ERP, jangan diubah', ''], ['Kunci', acakan_()], ['Salinan', ''], ['Email', ''], ['Dirapikan', '']]); try { sh.hideSheet(); } catch (e) {} return sh;
}
function kunciLy_() { var p = props_(), k = p.getProperty('KUNCI_LY'); if (k) return k; k = teks_(sheetLy_().getRange(2, 2).getValue()); p.setProperty('KUNCI_LY', k); return k; }
function tandaLy_(t) { return heks_(Utilities.computeHmacSha256Signature(t, kunciLy_())); }
function tiketLy_(o) { o.h = Date.now() + 600000; var t = JSON.stringify(o); return { t: t, s: tandaLy_(t) }; }
function bacaTiket_(x, f) { var t = String(x && x.t || ''), o; if (!t || tandaLy_(t) !== String(x.s)) throw new Error('Tiketnya tidak sah. Muat ulang halaman.'); o = JSON.parse(t); if (o.f !== f || !(o.h > Date.now())) throw new Error('Tiketnya sudah habis. Coba lagi.'); return o; }
function muatLayanan_() {
  var sh = sheetLy_(), v = sh.getRange(2, 2, 4, 1).getValues(), q = induk_().getSheetByName(ANTRE_), n = q ? Math.max(0, akhirKolom_(q, 1) - AWAL + 1) : 0, tunggu = 0, a = Math.max(1, n - 300 + 1), g = '', J = function (i) { try { return JSON.parse(teks_(v[i][0]) || 'null'); } catch (e) { return null; } }; kunciLy_();
  (n ? q.getRange(AWAL + a - 1, 5, n - a + 1, 1).getValues() : []).forEach(function (r) { var s = teks_(r[0]); if (s === 'Menunggu') tunggu++; if (s.indexOf('Gagal') === 0) g = s; }); return JSON.stringify({ salin: J(1), email: J(2), tunggu: tunggu, gagal: g });
}
/** Selama pesanan dipindah ke file bulanan (malam hari, beberapa menit), pesanan marketplace tidak boleh ditulis. */
function jagaRapi_() { var sh = induk_().getSheetByName(LY_), t = sh && Number(sh.getRange(5, 2).getValue()) || 0; if (t && Date.now() - t < 420000) throw new Error('Data pesanan sedang dirapikan per bulan. Coba lagi sekitar 5 menit lagi.'); }

// ========== Email persetujuan ==========
function suratKe_(us) { var e = {}; us.forEach(function (u) { var a = u && ambilAkun_(u); if (a && a.aktif !== false && a.email && u !== (SESI_ && SESI_.u)) e[a.email] = 1; }); return Object.keys(e); }
function antreEmail_(ke, judul, isi) {
  if (!ke.length) return; var ss = induk_(), sh = ss.getSheetByName(ANTRE_); if (!sh) { sh = ss.insertSheet(ANTRE_, ss.getNumSheets()); sh.getRange(1, 1).setValue('Antrean Email'); sh.getRange(2, 1).setValue('Diisi dari ERP dan dikirim otomatis. Jangan diubah.'); sh.getRange(3, 1, 1, JUDUL_EM.length).setValues([JUDUL_EM]); sh.setFrozenRows(3); }
  var n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1); siapkan_(sh, n + 1); sh.getRange(AWAL + n, 1, 1, 6).setValues([[new Date(), ke.join(','), aman_(judul), JSON.stringify(isi), 'Menunggu', '']]);
}
function alamatWeb_() { return 'https://becuandabagjasejahtera.github.io/erp-becuanda/' + (KODE_PT ? KODE_PT + '/' : ''); }
/** Setelah persetujuan dicatat: kabari yang mendapat giliran, atau pembuatnya kalau sudah disetujui semua atau ditolak. o: {nama, buka, info(x): [[label, nilai]], total(x)} */
function kabari_(jenis, ss, catatan, l, o) {
  try {
    if (!catatan.length) return; var S = petaSetuju_(jenis, ss), perusahaan = JSON.parse(props_().getProperty('KOP') || '{}').nama || NAMA_PT || 'BECUANDA';
    catatan.forEach(function (c) {
      var x = l.filter(function (y) { return y.nomor === c[0]; })[0]; if (!x) return; var s = S(x, o.total ? o.total(x) : 0), info = o.info(x), b = s.tahap.filter(function (t) { return !t.oleh; })[0], aju = s.riwayat.filter(function (e) { return e.hasil === 'Diajukan'; }).pop(), t = alamatWeb_() + '?buka=' + o.buka + '.' + encodeURIComponent(x.nomor);
      if (x.status === 'Menunggu') {
        var ke = b ? b.u : semuaAkun_().filter(function (a) { return a.u === SUPER || a.menu.indexOf(o.menu || jenis) >= 0 && !(a.akses && a.akses[o.menu || jenis]); }).map(function (a) { return a.u; });
        antreEmail_(suratKe_(ke), 'Perlu persetujuan: ' + o.nama + ' ' + x.nomor, { pt: perusahaan, judul: o.nama + ' menunggu persetujuan' + (b ? ' ' + b.nama : ''), info: [['Nomor', x.nomor]].concat(info, aju ? [['Diajukan oleh', aju.nama]] : []), tombol: 'Buka dan setujui', tautan: t });
      } else if ((x.status === 'Disetujui' || x.status === 'Ditolak') && c[1] === x.status && aju) antreEmail_(suratKe_([aju.u]), o.nama + ' ' + x.nomor + ' ' + x.status.toLowerCase(), { pt: perusahaan, judul: o.nama + ' ' + x.status.toLowerCase(), info: [['Nomor', x.nomor]].concat(info, [[x.status + ' oleh', SESI_.nama || SESI_.u]], c[2] ? [['Alasan', c[2]]] : []), tombol: 'Lihat di ERP', tautan: t });
    });
  } catch (e) { console.warn('email ' + e); } // email yang gagal tidak membatalkan persetujuan
}
function semuaAkun_() { var p = props_().getProperties(); return Object.keys(p).filter(function (k) { return k.indexOf('AKUN_') === 0; }).map(function (k) { return JSON.parse(p[k]); }).filter(function (a) { return a.aktif; }); }
function rpTeks_(n) { return 'Rp' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function emailSah_(s) { s = teks_(s).toLowerCase(); if (s && !/^[^\s@,;<>"]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(s)) throw new Error('Alamat email belum benar.'); return s; }
function simpanEmail_(u, email) { return terkunci_(function () { var a = ambilAkun_(teks_(u)); if (!a) throw new Error('Akun tidak ditemukan.'); a.email = emailSah_(email); props_().setProperty('AKUN_' + a.u, JSON.stringify(a)); catat_('Pengguna', ['Email ' + a.u + (a.email ? ' diisi' : ' dikosongkan')]); return muatPengguna_(); }); }
function ujiEmail_() { var a = ambilAkun_(SESI_.u); if (!a || !a.email) throw new Error('Isi dulu email akun Anda di Pengguna & Akses.'); antreEmail_([a.email], 'Percobaan email dari ERP', { pt: NAMA_PT || 'BECUANDA', judul: 'Email dari ERP sudah jalan', info: [['Akun', a.u]], tombol: 'Buka ERP', tautan: alamatWeb_() }); return '{}'; }

// ========== Bukti transaksi kas ==========
// File fotonya di Google Drive (folder Lampiran ERP), di sini hanya daftarnya.
var BUKTI = 'Bukti Transaksi', JUDUL_BK = ['Kode', 'Nomor Transaksi', 'Nama File', 'Tipe', 'Ukuran (KB)', 'ID File', 'Tautan', 'Diunggah Oleh', 'Waktu', 'Status'];
function bacaBukti_(buat) {
  var ss = fileLuar_('Buku Kas & Bank'), sh = sheetProd_(ss, BUKTI, JUDUL_BK, 'Diisi dari ERP. Filenya di Google Drive, folder Lampiran ERP.', buat), tz = ss.getSpreadsheetTimeZone(), n = sh ? Math.max(0, akhirKolom_(sh, 1) - AWAL + 1) : 0;
  return { sh: sh, akhir: n, tz: tz, l: (n ? sh.getRange(AWAL, 1, n, JUDUL_BK.length).getValues() : []).map(function (r, i) { return { k: teks_(r[0]), n: teks_(r[1]), nama: teks_(r[2]), tipe: teks_(r[3]), kb: Number(r[4]) || 0, id: teks_(r[5]), oleh: teks_(r[7]), w: r[8] instanceof Date ? Utilities.formatDate(r[8], tz, 'dd/MM/yyyy HH:mm') : teks_(r[8]), st: teks_(r[9]), no: i + 1 }; }) };
}
function kirimBukti_(l) { return JSON.stringify({ bukti: l.filter(function (x) { return x.st === 'Aktif'; }).map(function (x) { return [x.k, x.n, x.nama, x.tipe, x.kb, x.oleh, x.w]; }) }); }
function muatBukti() { jaga_(); return kirimBukti_(bacaBukti_().l); }
function kasAda_(no) { var x = bacaKas_(fileLuar_('Buku Kas & Bank')).l.filter(function (y) { return y.nomor === no; })[0]; if (!x) throw new Error(no + ' tidak ditemukan. Muat ulang halaman.'); return x; }
function mintaUnggah(nomor) { jaga_(); var no = teks_(nomor), x = kasAda_(no); if (bacaBukti_().l.filter(function (b) { return b.n === no && b.st === 'Aktif'; }).length >= 10) throw new Error('Paling banyak 10 bukti untuk satu transaksi.'); return JSON.stringify(tiketLy_({ f: 'unggah', n: no, b: x.tanggal.slice(0, 7), u: SESI_.u })); }
function simpanBukti(isi) { jaga_();
  return terkunci_(function () {
    var o = bacaTiket_(JSON.parse(isi), 'bukti'); kasAda_(o.n); var d = bacaBukti_(1); if (d.l.some(function (b) { return b.id === o.id; })) return kirimBukti_(d.l); var akhir = 0; d.l.forEach(function (b) { akhir = Math.max(akhir, Number(b.k.slice(2)) || 0); });
    var x = { k: 'BK' + ('0000000' + (akhir + 1)).slice(-7), n: o.n, nama: teks_(o.nama).slice(0, 120), tipe: teks_(o.tipe), kb: Math.ceil((Number(o.besar) || 0) / 1024), id: teks_(o.id), oleh: SESI_.nama || SESI_.u, st: 'Aktif' }, W = new Date(), p = {}; x.w = Utilities.formatDate(W, d.tz, 'dd/MM/yyyy HH:mm');
    p[d.akhir + 1] = [x.k, aman_(x.n), aman_(x.nama), x.tipe, x.kb, x.id, 'https://drive.google.com/file/d/' + x.id + '/view', aman_(x.oleh), W, 'Aktif']; tulisPeta_(d.sh, p, JUDUL_BK.length); try { d.sh.getRange(AWAL + d.akhir, 9).setNumberFormat('dd/MM/yyyy HH:mm'); } catch (e) {} d.l.push(x);
    catat_('Bukti Transaksi', ['Tambah bukti ' + x.n + ' (' + x.nama + ')']); SpreadsheetApp.flush(); return kirimBukti_(d.l);
  });
}
function muatTiketBukti(k) { jaga_(); var x = bacaBukti_().l.filter(function (b) { return b.k === teks_(k) && b.st === 'Aktif'; })[0]; if (!x) throw new Error('Buktinya sudah dihapus. Muat ulang halaman.'); return JSON.stringify(tiketLy_({ f: 'lihat', id: x.id })); }
function hapusBukti(k) { jaga_();
  return terkunci_(function () { var d = bacaBukti_(), x = d.l.filter(function (b) { return b.k === teks_(k) && b.st === 'Aktif'; })[0]; if (!x) throw new Error('Buktinya sudah dihapus. Muat ulang halaman.'); kunciP_(kasAda_(x.n).tanggal, x.n); d.sh.getRange(AWAL + x.no - 1, 10).setValue('Dihapus'); x.st = 'Dihapus'; catat_('Bukti Transaksi', ['Hapus bukti ' + x.n + ' (' + x.nama + ')']); SpreadsheetApp.flush(); return JSON.stringify({ daftar: JSON.parse(kirimBukti_(d.l)), tiket: tiketLy_({ f: 'buang', id: x.id }) }); });
}

// ========== Pengajuan pencairan ==========
// Susunannya mengikuti format pengajuan di Excel: nomor surat 010/FAM-XXX/12.26 (urut per bulan), bank asal, tujuan, dan empat peruntukan.
// Alur: Menunggu, Disetujui (berjenjang), lalu Dicairkan: setiap barisnya menjadi satu Kas keluar di Buku Kas & Bank.
var CAIR = 'Pengajuan Pencairan', JUDUL_PJ = ['Nomor Pengajuan', 'Peruntukan', 'Tanggal', 'Perihal', 'Pemohon', 'Kas / Bank Asal', 'No Rekening Asal', 'Tujuan', 'Bank Tujuan', 'No Rekening Tujuan', 'Penerima', 'Keterangan', 'Nominal', 'Jatuh Tempo', 'Akun', 'Catatan', 'Status', 'Tanggal Cair', 'Nomor Kas'], UNTUK_PJ = ['IB', 'Cek & Gabor', 'Giro', 'Pajak'], POLA_PJ = /^\d{3,}\/[A-Z0-9-]{2,20}\/\d{1,2}\.\d{2}$/, STATUS_PJ = ['Menunggu', 'Disetujui', 'Ditolak', 'Batal', 'Dicairkan'];
function bacaCair_(buat) {
  var ss = fileLuar_('Buku Kas & Bank'); if (!sheetProd_(ss, CAIR, JUDUL_PJ, 'Diisi dari ERP, satu baris satu tujuan transfer.', buat)) return { l: [], sh: null, akhir: 0, tz: ss.getSpreadsheetTimeZone() };
  return bacaBaris_(ss, CAIR, JUDUL_PJ, function (r, tz) { return { x: { untuk: UNTUK_PJ.indexOf(teks_(r[1])) < 0 ? 'IB' : teks_(r[1]), tanggal: tanggal_(r[2], tz), perihal: teks_(r[3]), oleh: teks_(r[4]), catatan: teks_(r[15]), status: STATUS_PJ.indexOf(teks_(r[16])) < 0 ? 'Menunggu' : teks_(r[16]), tc: r[17] ? tanggal_(r[17], tz) : '' }, b: { kas: teks_(r[5]), ra: teks_(r[6]), nama: teks_(r[7]), bank: teks_(r[8]), rek: teks_(r[9]), pen: teks_(r[10]), ket: teks_(r[11]), nominal: Number(r[12]) || 0, jt: r[13] ? tanggal_(r[13], tz) : '', akun: teks_(r[14]), no: teks_(r[18]) } }; }, 'Buku Kas & Bank');
}
function jmlCair_(x) { return dua_(x.barang.reduce(function (a, b) { return a + b.nominal; }, 0)); }
function kirimCair_(l) { var S = l.length ? petaSetuju_('cair', fileLuar_('Purchase Order')) : null; return JSON.stringify({ cair: l.map(function (x) { var s = x.status === 'Dicairkan' ? 'Disetujui' : x.status; return { nomor: x.nomor, untuk: x.untuk, tanggal: x.tanggal, perihal: x.perihal, oleh: x.oleh, catatan: x.catatan, status: x.status, tc: x.tc, barang: x.barang, setuju: S({ nomor: x.nomor, status: s }, jmlCair_(x)) }; }) }); }
function muatCair() { jaga_(); return kirimCair_(bacaCair_().l); }
/** Isian surat: kode nomor, tujuan surat, penanda tangan, dan nomor rekening setiap bank. Dibaca yang punya menu ini, diubah Superadmin. */
var SURAT_ = { kode: 30, kota: 40, kepada: 80, jabatan: 80, tempat: 40, perlu: 120, lampiran: 40, tahu: 80, setuju: 80 }, KODE_PJ = { '': 'FAM-RSW', '354-part-shop': 'FAM-354', 'charshaf-hijab': 'FAM-CH', prtbl: 'FAM-PRTBL', 'south-legend-garment': 'FAM-SL' };
function surat_() { var x = JSON.parse(props_().getProperty('SURAT_PJ') || '{}'), a = { kode: KODE_PJ[KODE_PT] || 'FAM', kota: 'Bandung', tempat: 'Bandung', perlu: 'pembayaran kebutuhan operasional', lampiran: '1 (satu) Lembar' }, o = { rek: x.rek || {} }; Object.keys(SURAT_).forEach(function (k) { o[k] = x[k] === undefined ? a[k] || '' : x[k]; }); return o; }
function muatSurat() { jaga_(); return JSON.stringify(surat_()); }
function simpanSurat_(isi) {
  return terkunci_(function () { var u = JSON.parse(isi), o = { rek: {} }; Object.keys(SURAT_).forEach(function (k) { o[k] = teks_(u[k]).slice(0, SURAT_[k]); }); o.kode = o.kode.toUpperCase(); if (!/^[A-Z0-9-]{2,20}$/.test(o.kode)) throw new Error('Kode nomor hanya boleh huruf, angka, dan tanda hubung, 2 sampai 20 huruf.'); Object.keys(u.rek || {}).forEach(function (k) { var v = teks_(u.rek[k]).slice(0, 40); if (v && /^[\w.-]{3,20}$/.test(k)) o.rek[k] = v; }); var t = JSON.stringify(o); if (t.length > 8500) throw new Error('Isiannya terlalu panjang.'); props_().setProperty('SURAT_PJ', t); catat_(CAIR, ['Format surat diubah']); return JSON.stringify(surat_()); });
}
/** 010/FAM-XXX/12.26: nomor urut dimulai lagi setiap bulan. */
function nomorPj_(tanggal, nomor, l) { var s = '/' + surat_().kode + '/' + Number(tanggal.slice(5, 7)) + '.' + tanggal.slice(2, 4), n = 0, q = s.slice(s.lastIndexOf('/')); if (POLA_PJ.test(nomor) && nomor.slice(nomor.indexOf('/')) === s && !l.some(function (y) { return y.nomor === nomor; })) return nomor; l.forEach(function (y) { if (y.nomor.slice(y.nomor.lastIndexOf('/')) === q) n = Math.max(n, parseInt(y.nomor, 10) || 0); }); return ('00' + (n + 1)).slice(-Math.max(3, String(n + 1).length)) + s; }
function periksaCair_(u, coa) {
  var REK = surat_().rek, c = { untuk: UNTUK_PJ.indexOf(u.untuk) < 0 ? 'IB' : u.untuk, tanggal: teks_(u.tanggal), perihal: teks_(u.perihal), oleh: teks_(u.oleh), catatan: teks_(u.catatan), tc: '' }, akun = function (s, kas, di) { if (!teks_(s)) return ''; var a = coa.akun.filter(function (a) { return a.account === 'Sub' && a.kode === kodeAkun_(s); })[0]; if (!a || a.kasbank !== kas) throw new Error((kas ? 'Kas atau bank asal' : 'Akun') + ' belum benar' + di); return a.kode + ' | ' + a.nama; };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(c.tanggal)) throw new Error('Tanggal belum benar.'); if (!c.perihal || c.perihal.length > 120) throw new Error('Isi perihalnya, paling panjang 120 huruf.'); if (!c.oleh || c.oleh.length > 80) throw new Error('Isi nama pemohon.'); if (c.catatan.length > 300) throw new Error('Catatannya terlalu panjang.');
  if (!u.barang || !u.barang.length || u.barang.length > 100) throw new Error('Isi 1 sampai 100 baris tujuan.');
  c.barang = u.barang.map(function (b, i) { var di = ' di baris ' + (i + 1) + '.', o = { kas: akun(b.kas, true, di), nama: teks_(b.nama), bank: teks_(b.bank).slice(0, 60), rek: teks_(b.rek).slice(0, 40), pen: teks_(b.pen).slice(0, 120), ket: teks_(b.ket), nominal: b.nominal, jt: teks_(b.jt), akun: akun(b.akun, false, di), no: '' }; if (o.jt && !/^\d{4}-\d{2}-\d{2}$/.test(o.jt)) throw new Error('Jatuh tempo belum benar' + di); o.ra = REK[kodeAkun_(o.kas)] || ''; if (!o.kas) throw new Error('Pilih kas atau bank asal' + di); if (!o.nama || o.nama.length > 120) throw new Error('Isi nama tujuan' + di); if (!o.ket || o.ket.length > 300) throw new Error('Isi keterangan' + di); if (!angkaOk_(o.nominal, 1e12) || !(o.nominal > 0)) throw new Error('Nominal belum benar' + di); o.nominal = dua_(o.nominal); return o; }); return c;
}
/** isi: {cair: {k: {...}}}. buat atau isi: menulis pengajuan; status: Disetujui, Ditolak, Menunggu, Batal; bayar: {tanggal, akun: [akun setiap baris]}; batalBayar. */
function simpanCair(isi) { jaga_();
  return terkunci_(function () {
    var ubah = JSON.parse(isi).cair || {}, d = bacaCair_(1), l = d.l, coa = null, tulis = {}, ringkas = [], catatan = [], pp = fileLuar_('Purchase Order');
    Object.keys(ubah).forEach(function (k) {
      var u = ubah[k], x = l.filter(function (y) { return y.nomor === teks_(u.nomor); })[0]; if (!u.buat && !x) throw new Error(teks_(u.nomor) + ' tidak ditemukan. Muat ulang halaman.'); if (!u.buat && u.cek && u.cek !== x.status) throw new Error('Status ' + x.nomor + ' baru saja berubah menjadi ' + x.status + '. Muat ulang halaman.');
      if (u.buat || u.isi) {
        if (!u.buat && ['Menunggu', 'Ditolak'].indexOf(x.status) < 0) throw new Error(x.nomor + ' sudah ' + x.status.toLowerCase() + ', jadi tidak bisa diubah.'); coa = coa || bacaCoa_(sheet_()); var c = periksaCair_(u, coa);
        if (u.buat) { x = { nomor: nomorPj_(c.tanggal, teks_(u.nomor), l), baris: [] }; l.push(x); } Object.keys(c).forEach(function (f) { x[f] = c[f]; }); x.status = 'Menunggu'; while (x.baris.length > x.barang.length) tulis[x.baris.pop()] = null; while (x.baris.length < x.barang.length) x.baris.push(++d.akhir);
        catatan.push([x.nomor, u.buat ? 'Diajukan' : 'Diubah', '']); ringkas.push((u.buat ? 'Tambah ' : 'Ubah ') + x.nomor + ' (' + x.perihal + ', ' + jmlCair_(x) + ')');
      } else if (u.bayar) {
        if (!punyaMenu_(['kas'])) throw new Error('Yang mencairkan harus punya menu Kas & Bank.'); if (x.status !== 'Disetujui') throw new Error(x.nomor + ' belum disetujui.'); coa = coa || bacaCoa_(sheet_()); var K = {}, C = coa.cf.map(function (c) { return c.kode + ' | ' + c.nama; }), t = teks_(u.bayar.tanggal);
        x.barang.forEach(function (b, i) { var a = coa.akun.filter(function (y) { return y.account === 'Sub' && y.kode === kodeAkun_((u.bayar.akun || [])[i] || b.akun); })[0], pb = a && a.kasbank; if (!a) throw new Error('Pilih akun di baris ' + (i + 1) + '.'); b.akun = a.kode + ' | ' + a.nama; K['p' + i] = { buat: true, tanggal: t, ref: x.nomor, ket: b.ket.slice(0, 300), jenis: pb ? 'Pindah buku' : 'Kas keluar', akun: b.kas, nominal: b.nominal, lawan: b.akun, nama: pb ? '' : b.pen || b.nama, cf: pb ? '' : [a.cfk, a.cfd].filter(function (c) { return C.indexOf(c) >= 0; })[0] || C.filter(function (c) { return /^A2\.020/.test(c); })[0] || C.filter(function (c) { return /\.\d/.test(c); })[0] }; });
        POS_ = SDM_ = true; try { simpanKas(JSON.stringify({ kas: K })); } finally { POS_ = SDM_ = false; }
        var N = bacaKas_(fileLuar_('Buku Kas & Bank')).l.filter(function (y) { return y.ref === x.nomor && y.status === 'Aktif'; }); if (N.length !== x.barang.length) throw new Error('Jumlah transaksi kasnya tidak cocok. Periksa Kas & Bank.'); x.barang.forEach(function (b, i) { b.no = N[i].nomor; }); x.status = 'Dicairkan'; x.tc = t; ringkas.push(x.nomor + ' dicairkan ' + jmlCair_(x));
      } else if (u.batalBayar) {
        if (!punyaMenu_(['kas'])) throw new Error('Yang membatalkan pencairan harus punya menu Kas & Bank.'); if (x.status !== 'Dicairkan') throw new Error(x.nomor + ' belum dicairkan.'); var B = {}; x.barang.forEach(function (b, i) { if (b.no) B['p' + i] = { nomor: b.no, status: 'Batal' }; b.no = ''; }); POS_ = SDM_ = true; try { simpanKas(JSON.stringify({ kas: B })); } finally { POS_ = SDM_ = false; } x.status = 'Disetujui'; x.tc = ''; ringkas.push('Pencairan ' + x.nomor + ' dibatalkan');
      } else {
        if (['Menunggu', 'Disetujui', 'Ditolak', 'Batal'].indexOf(u.status) < 0) throw new Error('Status belum benar.'); if (x.status === 'Dicairkan') throw new Error(x.nomor + ' sudah dicairkan. Batalkan pencairannya dulu.'); x.status = putuskan_('cair', x, u, jmlCair_(x), catatan); ringkas.push(x.nomor + ' ' + teksPutusan_(u, x));
      }
      var h = function (s) { return s ? Utilities.parseDate(s, d.tz, 'yyyy-MM-dd') : ''; };
      x.barang.forEach(function (b, i) { tulis[x.baris[i]] = [aman_(x.nomor), x.untuk, h(x.tanggal), aman_(x.perihal), aman_(x.oleh), b.kas, aman_(b.ra), aman_(b.nama), aman_(b.bank), aman_(b.rek), aman_(b.pen), aman_(b.ket), b.nominal, h(b.jt), b.akun, aman_(x.catatan), x.status, h(x.tc), b.no]; });
    });
    tulisPeta_(d.sh, tulis, JUDUL_PJ.length); tulisSetuju_(pp, catatan); kabari_('cair', pp, catatan, l, { nama: 'Pengajuan pencairan', buka: 'cair', total: jmlCair_, info: function (x) { return [['Perihal', x.perihal], ['Total', rpTeks_(jmlCair_(x))], ['Jumlah tujuan', String(x.barang.length)]]; } });
    catat_(CAIR, ringkas); SpreadsheetApp.flush(); return kirimCair_(l);
  });
}

// ========== Pesanan marketplace per bulan ==========
// Baris "Arsip Marketplace 2026-09" di Link Data: satu file satu bulan, dibuat otomatis oleh BECUANDA Layanan kalau pesanannya sudah banyak. Kolom C "tanpa wilayah": wilayahnya sudah ada di ringkasan arsip lama.
function arsipBulan_(dari, sampai) {
  var v = induk_().getSheetByName('Link Data').getRange(1, 1, 300, 3).getValues(), l = []; v.forEach(function (r) { var m = /^Arsip Marketplace (\d{4}-\d{2})b?$/i.exec(teks_(r[0])), id = m && /[-\w]{25,}/.exec(teks_(r[1])); if (id && (!dari || m[1] >= dari.slice(0, 7)) && (!sampai || m[1] <= sampai.slice(0, 7))) l.push({ nama: teks_(r[0]), id: id[0], bulan: m[1], tw: /tanpa wilayah/i.test(teks_(r[2])) }); });
  return l.sort(function (a, b) { return a.nama < b.nama ? -1 : 1; });
}
/** Barang keluar yang dibatalkan: tandanya di file bulanan ikut dilepas. */
function lepasArsip_(nomor, tanggal, ganti) {
  var t = new Date(tanggal + 'T00:00:00Z'); t.setUTCMonth(t.getUTCMonth() - 3); arsipBulan_(t.toISOString().slice(0, 10), tanggal).forEach(function (a) { var sh = sheetMp_(fileLuar_(a.nama)), n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1); if (!n || !sh.getRange(AWAL, JUDUL_MP.length, n, 1).createTextFinder(nomor).matchEntireCell(true).findAll().length) return; tandaiPasar_(sh, function (v) { return v === nomor ? ganti || '' : v; }); });
}
/** Ringkasan wilayah setiap file bulanan, satu kolom satu file di sheet Wilayah Padat (mulai kolom C). Yang belum ada dihitung, selama waktunya cukup. */
function padatBulan_(ss, satu) {
  var l = arsipBulan_().filter(function (a) { return !a.tw; }), sh = ss.getSheetByName(PADAT), kol = {}, j, o = { t: [], kurang: 0 }, T = Date.now(), akhir = 2; if (!l.length) return o;
  j = sh ? sh.getRange(1, 1, 1, Math.min(sh.getMaxColumns(), 200)).getValues()[0] : []; j.forEach(function (x, i) { x = teks_(x); if (i > 1 && x) { kol[x.split('|')[0]] = i + 1; akhir = Math.max(akhir, i + 1); } });
  l.forEach(function (a) { var p = kol[a.id] && bacaPadat_(ss, kol[a.id]); if (!p) { if (Date.now() - T > 60000) { o.kurang++; return; } var k = kol[a.id] || ++akhir; sh = ss.getSheetByName(PADAT); if (sh && sh.getMaxColumns() < k) sh.insertColumnsAfter(sh.getMaxColumns(), k - sh.getMaxColumns()); p = tulisPadat_(ss, k, a.id, padatUtama_(satu, sheetMp_(fileLuar_(a.nama)))); } o.t.push(p.t); }); return o;
}
