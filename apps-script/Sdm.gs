// ========== HRIS: absensi, kasbon, dan penggajian ==========
// Semua sheetnya di file 01, dibuat sendiri saat pertama dipakai: Absensi, Kasbon Karyawan, Penggajian. Pengaturan karyawan ada di kolom tambahan sheet Database Karyawan.
// Lokasi, jadwal, hari libur, dan aturan gaji disimpan di Script Properties (SDM).
// Absen lewat HP tidak memakai username: HP karyawan dihubungkan sekali dengan link dari admin, lalu memegang kunci acak yang di sini hanya disimpan sidiknya.
var ABSEN = 'Absensi', JUDUL_AB = ['Tanggal', 'Nama Karyawan', 'Status', 'Jam Masuk', 'Jam Pulang', 'Telat (menit)', 'Jam Kerja', 'Lebih Jam (menit)', 'Lembur Disetujui (jam)', 'Hari', 'Lokasi Masuk', 'Jarak Masuk (m)', 'Titik Masuk', 'Lokasi Pulang', 'Jarak Pulang (m)', 'Titik Pulang', 'Dicatat Lewat', 'Persetujuan', 'Catatan', 'Diubah Oleh', 'Alamat Masuk', 'Alamat Pulang', 'Izin Jam Kerja (menit)'];
var IZINJ = 'Izin Jam', JUDUL_IZ = ['Nomor', 'Tanggal', 'Nama Karyawan', 'Dari Jam', 'Sampai Jam', 'Alasan', 'Persetujuan', 'Dicatat Lewat', 'Diubah Oleh'];
var KASBON = 'Kasbon Karyawan', JUDUL_KB = ['Nomor', 'Tanggal', 'Nama Karyawan', 'Jenis', 'Jumlah', 'Potongan per Gajian', 'Keterangan', 'Nomor Kas', 'Status', 'Dibuat Oleh'];
var GAJI = 'Penggajian', JUDUL_GJ = ['Nomor', 'Tanggal Gajian', 'Dari', 'Sampai', 'Dibayar', 'Bulan Pajak', 'Nama Karyawan', 'Divisi', 'Dasar Gaji', 'Tarif', 'Penghasilan', 'Potongan Absen dan Lainnya', 'Gaji Bruto', 'Potong Kasbon', 'BPJS Karyawan', 'PPh 21', 'Gaji Bersih', 'Sudah Dicatat di Produksi', 'BPJS Perusahaan', 'Akun Beban', 'Akun Tunjangan', 'Rincian', 'Status', 'Nomor Kas', 'Dibuat Oleh', 'Disetujui Oleh'];
var STATUS_AB = ['Hadir', 'Izin', 'Sakit', 'Cuti', 'Alpa'], STATUS_GJ = ['Draf', 'Disetujui', 'Dibayar', 'Batal'], JENIS_KB = ['Kasbon', 'Saldo Awal', 'Bayar Tunai'], DASAR_ = ['bulan', 'hari', 'jam', 'pcs'], PTKP_ = ['TK/0', 'TK/1', 'TK/2', 'TK/3', 'K/0', 'K/1', 'K/2', 'K/3'];
var KR_ABSEN = ['Tanggal Masuk', 'Tanggal Keluar', 'Wajib Absen', 'Jadwal Kerja', 'Lokasi Absen', 'HP Absen'], KR_GAJI = ['Dasar Gaji', 'Tarif Gaji', 'Dibayar', 'Tunjangan', 'BPJS Kesehatan', 'BPJS Ketenagakerjaan', 'Dasar BPJS', 'PPh 21', 'PTKP', 'Akun Beban Gaji'];
var DGAJI = 'Data Gaji', JUDUL_DG = ['Nama Karyawan', 'Berlaku Mulai'].concat(KR_GAJI, ['Catatan', 'Dicatat Oleh']);
var SDM_ = false; // penyimpanan kas ini berasal dari HRIS

// ---------- pengaturan ----------
var SDM_AWAL = {
  mulai: '', jadwal: [{ id: 'J1', nama: 'Reguler', h: { 1: ['08:00', '17:00'], 2: ['08:00', '17:00'], 3: ['08:00', '17:00'], 4: ['08:00', '17:00'], 5: ['08:00', '17:00'] }, ist: 60, tol: 10 }], lokasi: [], libur: [], skb: { on: 1, cuti: 1, masuk: [] },
  bayar: { izin: 0, sakit: 1, cuti: 1, jam: 1 }, lembur: { cara: 'aturan', tarif: 0, min: 30 }, telat: { cara: 'tidak', n: 0 },
  bpjs: { kesP: 4, kesK: 1, kesMaks: 12000000, jhtP: 3.7, jhtK: 2, jpP: 2, jpK: 1, jpMaks: 11086300, jkk: 0.24, jkm: 0.3 }, akun: { beban: '', gaji: '', piutang: '', bpjs: '', pph: '' }
};
// Libur nasional dan cuti bersama menurut SKB 3 Menteri (sumber: setneg.go.id). Tahun baru ditambah di sini setelah SKB-nya terbit. Huruf c di depan nama: cuti bersama.
var SKB_ = {
  2026: '01-01 Tahun Baru 2026 Masehi|01-16 Isra Mikraj Nabi Muhammad SAW|02-16 cTahun Baru Imlek 2577|02-17 Tahun Baru Imlek 2577|03-18 cHari Suci Nyepi|03-19 Hari Suci Nyepi, Tahun Baru Saka 1948|03-20 cIdulfitri 1447 H|03-21 Idulfitri 1447 H|03-22 Idulfitri 1447 H|03-23 cIdulfitri 1447 H|03-24 cIdulfitri 1447 H|04-03 Wafat Yesus Kristus|04-05 Kebangkitan Yesus Kristus (Paskah)|05-01 Hari Buruh Internasional|05-14 Kenaikan Yesus Kristus|05-15 cKenaikan Yesus Kristus|05-27 Iduladha 1447 H|05-28 cIduladha 1447 H|05-31 Hari Raya Waisak 2570 BE|06-01 Hari Lahir Pancasila|06-16 Tahun Baru Islam 1448 H|08-17 Proklamasi Kemerdekaan RI|08-25 Maulid Nabi Muhammad SAW|12-24 cNatal|12-25 Natal',
  2027: '01-01 Tahun Baru 2027 Masehi|01-05 Isra Mikraj Nabi Muhammad SAW|02-05 cTahun Baru Imlek 2578|02-06 Tahun Baru Imlek 2578|03-08 Hari Suci Nyepi, Tahun Baru Saka 1949|03-09 cIdulfitri 1448 H|03-10 Idulfitri 1448 H|03-11 Idulfitri 1448 H|03-12 cIdulfitri 1448 H|03-15 cIdulfitri 1448 H|03-25 cWafat Yesus Kristus|03-26 Wafat Yesus Kristus|03-28 Kebangkitan Yesus Kristus (Paskah)|05-01 Hari Buruh Internasional|05-06 Kenaikan Yesus Kristus|05-17 Iduladha 1448 H|05-18 cIduladha 1448 H|05-19 cHari Raya Waisak 2571 BE|05-20 Hari Raya Waisak 2571 BE|06-01 Hari Lahir Pancasila|06-06 Tahun Baru Islam 1449 H|08-15 Maulid Nabi Muhammad SAW|08-17 Proklamasi Kemerdekaan RI|12-24 cNatal|12-25 Natal|12-26 Isra Mikraj Nabi Muhammad SAW'
}, SKBL_ = null;
function skb_() { if (!SKBL_) { SKBL_ = []; Object.keys(SKB_).forEach(function (y) { SKB_[y].split('|').forEach(function (s) { var c = s.charAt(6) === 'c' ? 1 : 0; SKBL_.push({ t: y + '-' + s.slice(0, 5), n: s.slice(6 + c), c: c }); }); }); } return SKBL_; }
/** Hari libur di tanggal itu: yang diisi sendiri, lalu SKB 3 Menteri kecuali yang dijadikan hari kerja. Sama dengan liburan di web. */
function liburDi_(A, t) { var x = A.libur.filter(function (y) { return y.t === t; })[0]; if (x || !A.skb.on || A.skb.masuk.indexOf(t) >= 0) return x; x = skb_().filter(function (y) { return y.t === t; })[0]; return x && (!x.c || A.skb.cuti) ? x : undefined; }
/** Bawaan: Reguler libur Sabtu dan Minggu, Shift libur Minggu saja. Dipakai selama pengaturannya belum pernah disimpan dengan versi ini. */
function jadwalAwal_(l, v) { if (v) return l; l = l.map(function (j) { var b = /^reguler$/i.test(j.nama) ? ['0', '6'] : /^(shift|sif)$/i.test(j.nama) ? ['0'] : [], h = {}; Object.keys(j.h).forEach(function (k) { if (b.indexOf(k) < 0) h[k] = j.h[k]; }); return Object.keys(h).length ? { id: j.id, nama: j.nama, h: h, ist: j.ist, tol: j.tol } : j; }); if (l.length > 14 || l.some(function (j) { return /shift|sif/i.test(j.nama); })) return l; var h = {}; for (var i = 1; i < 7; i++) h[i] = ['08:00', '16:00']; return l.concat([{ id: 'J' + (Math.max.apply(null, l.map(function (j) { return Number(j.id.slice(1)) || 0; })) + 1), nama: 'Shift', h: h, ist: 60, tol: 10 }]); }
function aturSdm_() { var o = JSON.parse(props_().getProperty('SDM') || '{}'), h = {}; Object.keys(SDM_AWAL).forEach(function (k) { var a = SDM_AWAL[k], v = o[k]; if (Array.isArray(a) || typeof a !== 'object') h[k] = v === undefined ? a : v; else { h[k] = {}; Object.keys(a).forEach(function (q) { h[k][q] = v && v[q] !== undefined ? v[q] : a[q]; }); } }); h.belum = !props_().getProperty('SDM'); h.jadwal = jadwalAwal_(h.jadwal, o.v); return h; }
function kirimSdm_() { var a = aturSdm_(); a.hariSkb = skb_(); return JSON.stringify({ sdm: a }); }
function muatSdm() { jaga_(); return kirimSdm_(); }
var JAM_ = /^([01]\d|2[0-3]):[0-5]\d$/, TGLP_ = /^\d{4}-\d{2}-\d{2}$/;
/** isi: {atur: {a: pengaturan lengkap}} */
function simpanSdm(isi) { jaga_();
  return terkunci_(function () {
    var u = (JSON.parse(isi).atur || {}).a || {}, o = {}, id = function (x, l) { if (!/^[A-Z]\d{1,4}$/.test(x) || l[x]) throw new Error('Pengaturan rusak. Muat ulang halaman.'); l[x] = 1; return x; }, A = {}, B = {}, C = {}, angka = function (n, maks, apa) { if (!angkaOk_(n, maks)) throw new Error(apa + ' belum benar.'); return n; }, nama = function (s, apa) { s = teks_(s); if (!s || s.length > 60) throw new Error('Isi nama ' + apa + ', paling panjang 60 huruf.'); return s; };
    if (!(u.jadwal || []).length || u.jadwal.length > 15) throw new Error('Isi minimal satu jadwal kerja.'); if ((u.lokasi || []).length > 30) throw new Error('Titik lokasi paling banyak 30.'); if ((u.libur || []).length > 120) throw new Error('Hari libur paling banyak 120.');
    o.jadwal = u.jadwal.map(function (j) { var h = {}; Object.keys(j.h || {}).forEach(function (k) { var x = j.h[k]; if (!/^[0-6]$/.test(k) || !JAM_.test(x[0]) || !JAM_.test(x[1]) || x[0] === x[1]) throw new Error('Jam kerja di jadwal ' + teks_(j.nama) + ' belum benar.'); h[k] = [x[0], x[1]]; }); if (!Object.keys(h).length) throw new Error('Pilih hari kerja di jadwal ' + teks_(j.nama) + '.'); return { id: id(j.id, A), nama: nama(j.nama, 'jadwal'), h: h, ist: angka(j.ist, 240, 'Istirahat'), tol: angka(j.tol, 240, 'Toleransi telat') }; });
    o.lokasi = (u.lokasi || []).map(function (x) { if (typeof x.lat !== 'number' || typeof x.lng !== 'number' || Math.abs(x.lat) > 90 || Math.abs(x.lng) > 180 || !x.lat && !x.lng) throw new Error('Pilih titik di peta untuk ' + teks_(x.nama) + '.'); if (!angkaOk_(x.r, 5000) || x.r < 20) throw new Error('Jarak dari titik antara 20 dan 5.000 meter.'); return { id: id(x.id, B), nama: nama(x.nama, 'lokasi'), lat: Math.round(x.lat * 1e6) / 1e6, lng: Math.round(x.lng * 1e6) / 1e6, r: Math.round(x.r) }; });
    o.libur = (u.libur || []).map(function (x) { if (!TGLP_.test(x.t) || C[x.t]) throw new Error('Tanggal libur belum benar atau ditulis dua kali.'); C[x.t] = 1; return { t: x.t, n: nama(x.n, 'hari libur') }; }).sort(function (a, b) { return a.t < b.t ? -1 : 1; });
    var q = u.skb || SDM_AWAL.skb; o.v = 2; o.skb = { on: q.on ? 1 : 0, cuti: q.cuti ? 1 : 0, masuk: (q.masuk || []).filter(function (t) { return TGLP_.test(t) && skb_().some(function (x) { return x.t === t; }); }).sort() };
    var y = u.bayar || {}; o.bayar = { izin: y.izin ? 1 : 0, sakit: y.sakit ? 1 : 0, cuti: y.cuti ? 1 : 0, jam: y.jam === 0 ? 0 : 1 }; y = u.lembur || {}; if (['aturan', 'tetap', 'tidak'].indexOf(y.cara) < 0) throw new Error('Pilih cara menghitung lembur.'); o.lembur = { cara: y.cara, tarif: angka(y.tarif || 0, 1e7, 'Upah lembur per jam'), min: angka(y.min || 0, 240, 'Menit lembur') };
    y = u.telat || {}; if (['tidak', 'menit', 'kali'].indexOf(y.cara) < 0) throw new Error('Pilih potongan telat.'); o.telat = { cara: y.cara, n: angka(y.n || 0, 1e7, 'Potongan telat') }; if (y.cara !== 'tidak' && !o.telat.n) throw new Error('Isi jumlah potongan telat.');
    o.bpjs = {}; Object.keys(SDM_AWAL.bpjs).forEach(function (k) { o.bpjs[k] = angka((u.bpjs || {})[k], /Maks$/.test(k) ? 1e9 : 20, 'Angka BPJS'); });
    var sub = bacaCoa_(sheet_()).akun; o.akun = {}; Object.keys(SDM_AWAL.akun).forEach(function (k) { var s = teks_((u.akun || {})[k]); if (s && !sub.some(function (a) { return a.account === 'Sub' && !a.kasbank && a.kode === kodeAkun_(s); })) throw new Error('Akun ' + s + ' tidak ada di COA.'); o.akun[k] = s; });
    o.mulai = teks_(u.mulai) || hariIni_(zona_()); if (!TGLP_.test(o.mulai)) throw new Error('Tanggal mulai absensi belum benar.');
    var s = JSON.stringify(o); if (s.length > 8800) throw new Error('Pengaturannya terlalu banyak. Hapus hari libur tahun lama.'); props_().setProperty('SDM', s); catat_('Aturan HRIS', ['Pengaturan disimpan: ' + o.lokasi.length + ' lokasi, ' + o.jadwal.length + ' jadwal, ' + o.libur.length + ' hari libur']); return kirimSdm_();
  });
}
function zona_() { return induk_().getSpreadsheetTimeZone(); }
function mnt_(t) { t = t.split(':'); return Number(t[0]) * 60 + Number(t[1]); }
/** Jam kerja karyawan di tanggal itu dalam menit, atau null kalau bukan hari kerjanya. Sama dengan jadwalHari di web (src/js/sdm.js). */
function jadwalHari_(A, k, t) {
  var J = A.jadwal.filter(function (j) { return k && j.id === k.jadwal; })[0] || A.jadwal[0]; if (!J || liburDi_(A, t)) return null;
  var h = J.h[new Date(t + 'T00:00:00Z').getUTCDay()]; if (!h) return null; var a = mnt_(h[0]), z = mnt_(h[1]); return { a: a, z: z <= a ? z + 1440 : z, ist: J.ist, tol: J.tol };
}
/** Telat, jam kerja, dan lebih jam satu hari. Datang lebih awal tidak menambah jam. Kerja di hari libur semuanya lebih jam. */
/** Rentang izin dalam menit, dihitung dari awal hari kerjanya. Untuk giliran malam, jam lewat tengah malam masuk hari berikutnya. */
function rentangIzin_(p, j) { var a = mnt_(p.a), z = mnt_(p.z); if (j.z > 1440) { if (z <= a) z += 1440; if (z <= j.a) { a += 1440; z += 1440; } } return [a, z]; }
/** Z: semua izin jam. Izin yang disetujui di awal jadwal menggeser batas telat; izin di tengah atau akhir mengurangi jam kerja, dan menitnya dicatat di iz. */
function hitungAbsen_(x, k, A, Z) {
  var j = jadwalHari_(A, k, x.t); x.h = j ? 'Kerja' : 'Libur'; x.tl = x.j = x.l = x.iz = 0; if (x.s !== 'Hadir') { x.m = x.p = ''; x.lb = 0; return x; } if (!x.m) return x;
  var a = mnt_(x.m), z = x.p ? mnt_(x.p) : null; if (z !== null && z <= a) z += 1440;
  if (!j) { if (z !== null) { var n = z - a; x.l = Math.max(0, n > 300 ? n - 60 : n); } return x; }
  var P = (Z || []).filter(function (p) { return p.st === 'Disetujui' && p.t === x.t && p.n.toLowerCase() === x.n.toLowerCase(); }).map(function (p) { return rentangIzin_(p, j); }).sort(function (p, q) { return p[0] - q[0]; }), mulai = j.a, potong = 0, penuh = j.z - j.a; if (penuh > 240 + j.ist) penuh -= j.ist;
  P.forEach(function (p) { if (p[0] <= mulai + j.tol) mulai = Math.max(mulai, p[1]); x.iz += Math.max(0, Math.min(p[1], j.z) - Math.max(p[0], j.a)); if (z !== null) potong += Math.max(0, Math.min(p[1], j.z, z) - Math.max(p[0], j.a, a)); }); x.iz = Math.min(x.iz, penuh);
  if (a - mulai > j.tol) x.tl = a - mulai; if (z !== null) { var m = Math.min(z, j.z) - Math.max(a, j.a); x.j = dua_(Math.max(0, (m > 240 + j.ist ? m - j.ist : m) - potong) / 60); x.l = Math.max(0, z - Math.max(j.z, a)); } return x;
}

// ---------- karyawan ----------
function sdmKaryawan_(tambah) { var d = bacaKaryawan_(tambah ? 1 : 0, tambah), tz = zona_(); d.l.forEach(function (x) {
  var g = function (n) { return d.k[n] === undefined ? '' : x.r[d.k[n]]; }, h = teks_(g('HP Absen')), m = /hp:(\w+) sejak:([\d\/ :]+?)(?= kode:|$)/.exec(h);
  x.masuk = tanggal_(g('Tanggal Masuk'), tz); x.keluar = tanggal_(g('Tanggal Keluar'), tz); x.wajib = !/^tidak$/i.test(teks_(g('Wajib Absen'))); x.jadwal = teks_(g('Jadwal Kerja')); x.lokasi = teks_(g('Lokasi Absen')); x.hp = m ? m[2].trim() : ''; x.hpH = m ? m[1] : ''; x.hpK = kodeHp_(g('HP Absen')); x.g = g;
}); return d; }
/** Bagian absensi dari isian karyawan, dipanggil simpanKaryawan. Kosong kalau isiannya tidak memuatnya. */
function isiSdm_(u, tz) {
  if (!u.sdm) return {}; var s = u.sdm, t = function (v, apa) { v = teks_(v); if (v && !TGLP_.test(v)) throw new Error('Tanggal ' + apa + ' belum benar.'); return v ? Utilities.parseDate(v, tz, 'yyyy-MM-dd') : ''; }; if (s.masuk && s.keluar && s.keluar < s.masuk) throw new Error('Tanggal keluar tidak boleh sebelum tanggal masuk.');
  return { 'Tanggal Masuk': t(s.masuk, 'masuk'), 'Tanggal Keluar': t(s.keluar, 'keluar'), 'Wajib Absen': s.wajib === false ? 'Tidak' : 'Ya', 'Jadwal Kerja': aman_(s.jadwal), 'Lokasi Absen': aman_(s.lokasi) };
}
function dipakaiSdm_(n) { n = n.toLowerCase(); return bacaDg_().l.some(function (x) { return x.nama.toLowerCase() === n; }) || bacaAbsen_().l.some(function (x) { return x.n.toLowerCase() === n; }) || bacaKasbon_().l.some(function (x) { return x.nama.toLowerCase() === n; }) || bacaGaji_().l.some(function (x) { return x.barang.some(function (b) { return b.nama.toLowerCase() === n; }); }); }
function satuKr_(d, nama) { var n = teks_(nama).toLowerCase(), x = d.l.filter(function (y) { return y.nama.toLowerCase() === n; })[0]; if (!x) throw new Error(teks_(nama) + ' tidak ada di Database Karyawan.'); return x; }
function tulisKr_(d, x, isi) { Object.keys(isi).forEach(function (c) { d.sh.getRange(AWAL + x.baris - 1, d.k[c] + 1).setValue(isi[c]); }); }
var UMUR_KODE = 3 * 864e5;
/** Kode link yang belum dipakai: [[sidik, berlaku sampai]]. Membuat link baru tidak mematikan link sebelumnya; semuanya hangus begitu salah satunya terhubung. */
function kodeHp_(t) { return (teks_(t).match(/kode:[0-9a-f]+ sampai:\d+/g) || []).map(function (k) { var m = /kode:(\w+) sampai:(\d+)/.exec(k); return [m[1], Number(m[2])]; }); }
/** Kode sekali pakai untuk menghubungkan HP, berlaku 3 hari, disimpan 6 yang terakhir. HP lama tetap jalan sampai HP baru terhubung. */
function hubungkanHp(nama) { jaga_();
  return terkunci_(function () { var d = sdmKaryawan_(KR_ABSEN), x = satuKr_(d, nama), kode = acakan_().slice(0, 24), h = teks_(x.g('HP Absen')).replace(/\s*kode:.*$/, ''); if (!x.aktif) throw new Error(x.nama + ' nonaktif. Aktifkan dulu.');
    var L = x.hpK.filter(function (k) { return k[1] > Date.now() - UMUR_KODE; }).slice(-5).concat([[sidik_('absen', kode).slice(0, 40), Date.now() + UMUR_KODE]]); tulisKr_(d, x, { 'HP Absen': [h].concat(L.map(function (k) { return 'kode:' + k[0] + ' sampai:' + k[1]; })).filter(Boolean).join(' ') }); catat_('Karyawan', ['Link absen dibuat untuk ' + x.nama]); SpreadsheetApp.flush(); return JSON.stringify({ kode: kode }); });
}
function putusHp(nama) { jaga_(); return terkunci_(function () { var d = sdmKaryawan_(KR_ABSEN), x = satuKr_(d, nama); tulisKr_(d, x, { 'HP Absen': '' }); catat_('Karyawan', ['HP absen ' + x.nama + ' diputus']); SpreadsheetApp.flush(); return '{}'; }); }

// ---------- absensi ----------
function bacaAbsen_(buat, terakhir) {
  var ss = induk_(), sh = sheetProd_(ss, ABSEN, JUDUL_AB, 'Diisi dari ERP dan dari HP karyawan, satu baris satu orang satu hari.', buat), tz = zona_(), l = []; if (!sh) return { l: l, sh: null, akhir: 0, tz: tz };
  var n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1), a = terakhir ? Math.max(0, n - terakhir) : 0;
  if (n) sh.getRange(AWAL + a, 1, n - a, JUDUL_AB.length).getValues().forEach(function (r, i) { var t = tanggal_(r[0], tz), nama = teks_(r[1]); if (!t || !nama) return; var no = function (q) { return Number(r[q]) || 0; }, jam = function (v) { return v instanceof Date ? Utilities.formatDate(v, tz, 'HH:mm') : teks_(v); };
    l.push({ t: t, n: nama, s: STATUS_AB.indexOf(teks_(r[2])) < 0 ? 'Hadir' : teks_(r[2]), m: jam(r[3]), p: jam(r[4]), tl: no(5), j: no(6), l: no(7), lb: no(8), h: teks_(r[9]) === 'Libur' ? 'Libur' : 'Kerja', lm: teks_(r[10]), jm: no(11), xm: teks_(r[12]), lp: teks_(r[13]), jp: no(14), xp: teks_(r[15]), d: teks_(r[16]), st: teks_(r[17]) || 'Disetujui', c: teks_(r[18]), o: teks_(r[19]), am: teks_(r[20]), ap: teks_(r[21]), iz: no(22), baris: a + i + 1 }); });
  return { l: l, sh: sh, akhir: n, tz: tz };
}
function barisAbsen_(x, tz) { return [Utilities.parseDate(x.t, tz, 'yyyy-MM-dd'), aman_(x.n), x.s, aman_(x.m), aman_(x.p), x.tl || '', x.j || '', x.l || '', x.lb || '', x.h, aman_(x.lm), x.lm ? x.jm : '', aman_(x.xm), aman_(x.lp), x.lp ? x.jp : '', aman_(x.xp), x.d, x.st, aman_(x.c), aman_(x.o), aman_(x.am), aman_(x.ap), x.iz || '']; }
function absenBaru_(t, n) { return { t: t, n: n, s: 'Hadir', m: '', p: '', tl: 0, j: 0, l: 0, lb: 0, h: 'Kerja', lm: '', jm: 0, xm: '', lp: '', jp: 0, xp: '', d: '', st: 'Disetujui', c: '', o: '', am: '', ap: '', iz: 0 }; }
/** Izin beberapa jam di hari kerja: satu baris satu izin, dan satu hari bisa lebih dari satu. */
function bacaIzin_(buat) {
  var sh = sheetProd_(induk_(), IZINJ, JUDUL_IZ, 'Diisi dari ERP dan dari HP karyawan: izin beberapa jam di hari kerja.', buat), tz = zona_(), l = []; if (!sh) return { l: l, sh: null, akhir: 0, tz: tz }; var n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1), jam = function (v) { return v instanceof Date ? Utilities.formatDate(v, tz, 'HH:mm') : teks_(v); };
  if (n) sh.getRange(AWAL, 1, n, JUDUL_IZ.length).getValues().forEach(function (r, i) { var t = tanggal_(r[1], tz); if (!t || !teks_(r[0]) || !JAM_.test(jam(r[3])) || !JAM_.test(jam(r[4]))) return; l.push({ nomor: teks_(r[0]), t: t, n: teks_(r[2]), a: jam(r[3]), z: jam(r[4]), c: teks_(r[5]), st: teks_(r[6]) || 'Menunggu', d: teks_(r[7]), o: teks_(r[8]), baris: i + 1 }); });
  return { l: l, sh: sh, akhir: n, tz: tz };
}
function barisIzin_(x, tz) { return [aman_(x.nomor), Utilities.parseDate(x.t, tz, 'yyyy-MM-dd'), aman_(x.n), aman_(x.a), aman_(x.z), aman_(x.c), x.st, x.d, aman_(x.o)]; }
/** Memeriksa lalu menambah satu izin jam ke Z. u: {t, a, z, c}. l: catatan absen. */
function tambahIzin_(u, k, A, l, Z, st, lewat, oleh) {
  var t = teks_(u.t), a = teks_(u.a), z = teks_(u.z), c = teks_(u.c).slice(0, 300), n = k.nama.toLowerCase(), hari = hariIni_(Z.tz), geser = function (q) { return new Date(new Date(hari + 'T00:00:00Z').getTime() + q * 864e5).toISOString().slice(0, 10); }, j;
  if (!TGLP_.test(t)) throw new Error('Isi tanggal izinnya.'); if (!JAM_.test(a) || !JAM_.test(z)) throw new Error('Isi jamnya dalam format 24 jam, misalnya 13:00.'); if (!c) throw new Error('Isi alasannya.'); if (lewat === 'HP' && t < geser(-7) || t > geser(180)) throw new Error('Tanggalnya terlalu jauh. Hubungi admin.');
  j = jadwalHari_(A, k, t); if (!j) throw new Error(balikTgl_(t) + ' bukan hari kerja.'); if (z === a || z < a && j.z <= 1440) throw new Error('Jam selesainya harus setelah jam mulainya.'); var p = rentangIzin_({ a: a, z: z }, j); if (Math.min(p[1], j.z) <= Math.max(p[0], j.a)) throw new Error('Jamnya di luar jadwal kerja hari itu.');
  if (l.some(function (y) { return y.t === t && y.n.toLowerCase() === n && y.s !== 'Hadir' && y.st !== 'Ditolak'; })) throw new Error(balikTgl_(t) + ' sudah tercatat tidak masuk seharian.');
  if (Z.l.some(function (y) { if (y.t !== t || y.st === 'Ditolak' || y.n.toLowerCase() !== n) return false; var q = rentangIzin_(y, j); return q[0] < p[1] && q[1] > p[0]; })) throw new Error('Sudah ada izin lain di jam itu.');
  var x = { nomor: nomorUrut_('IJ', t, '', Z.l), t: t, n: k.nama, a: a, z: z, c: c, st: st, d: lewat, o: oleh, baris: ++Z.akhir }; Z.l.push(x); return x;
}
function kirimAbsen_(l) { l = sesuaiLibur_(l); var batas = Number(hariIni_(zona_()).slice(0, 4)) - 1 + '-01-01'; return JSON.stringify({ absen: polos_(l.filter(function (x) { return x.t >= batas; }), ['t', 'n', 's', 'm', 'p', 'tl', 'j', 'l', 'lb', 'h', 'lm', 'jm', 'lp', 'jp', 'xm', 'xp', 'am', 'ap', 'iz', 'd', 'st', 'c', 'o']).concat(bacaIzin_().l.filter(function (x) { return x.t >= batas; }).map(function (x) { return { ij: 1, nomor: x.nomor, t: x.t, n: x.n, a: x.a, z: x.z, c: x.c, st: x.st, d: x.d, o: x.o }; })) }); } // izin jam ikut di daftar yang sama, bertanda ij
function muatAbsen() { jaga_(); return kirimAbsen_(bacaAbsen_().l); }
/** Absen yang tercatat sebelum hari liburnya diatur, atau sebaliknya, dihitung ulang saat dibaca. Isi sheetnya tidak diubah. */
function sesuaiLibur_(l) { var A = aturSdm_(), K = null, Z = null; l.forEach(function (x) { if (x.s !== 'Hadir' || !x.t) return; if (!K) { K = {}; sdmKaryawan_().l.forEach(function (k) { K[k.nama.toLowerCase()] = k; }); } var k = K[x.n.toLowerCase()]; if (!k || !jadwalHari_(A, k, x.t) === (x.h === 'Libur')) return; Z = Z || bacaIzin_().l; hitungAbsen_(x, k, A, Z); }); return l; }
function capAbsen_(x) { return [x.s, x.m, x.p, x.lb, x.st, x.c].join('~'); } // sama dengan cap di web (src/js/sdm.js)
/** Tanggal yang gajinya sudah disetujui tidak boleh berubah absennya. */
function kunciGaji_() { var L = bacaGaji_().l.filter(function (x) { return x.status === 'Disetujui' || x.status === 'Dibayar'; }); return function (n, t) { n = n.toLowerCase(); L.forEach(function (x) { if (t >= x.dari && t <= x.sampai && x.barang.some(function (b) { return b.nama.toLowerCase() === n; })) throw new Error('Absen ' + balikTgl_(t) + ' sudah masuk gaji ' + x.nomor + '. Buka lagi gajinya dulu di Penggajian.'); }); }; }
/** isi: {absen: {k: {t, n, s, m, p, lb, st, c, cek, hapus}}, izin: {k: {buat, n, t, a, z, c} atau {nomor, st, cek}}}. Satu orang satu baris per hari. */
function simpanAbsen(isi) { jaga_();
  return terkunci_(function () {
    var P0 = JSON.parse(isi), ubah = P0.absen || {}, uz = P0.izin || {}, KZ = Object.keys(uz), Z = bacaIzin_(KZ.length ? 1 : 0), K = Object.keys(ubah), d = bacaAbsen_(1), A = aturSdm_(), kr = sdmKaryawan_(), ada = {}, orang = {}, kunci = kunciGaji_(), tulis = {}, ringkas = [], oleh = SESI_.nama || SESI_.u, hari = hariIni_(d.tz); if (!K.length && !KZ.length || K.length + KZ.length > 5000) throw new Error('Tidak ada absen yang disimpan.');
    d.l.forEach(function (x) { ada[x.t + '|' + x.n.toLowerCase()] = x; }); kr.l.forEach(function (x) { orang[x.nama.toLowerCase()] = x; });
    var tulisZ = {}; KZ.forEach(function (key) {
      var u = uz[key], x, k, b; if (u.buat) { k = orang[teks_(u.n).toLowerCase()]; if (!k) throw new Error(teks_(u.n) + ' tidak ada di Database Karyawan.'); kunci(k.nama, teks_(u.t)); x = tambahIzin_(u, k, A, d.l, Z, 'Disetujui', 'Admin', oleh); }
      else { x = Z.l.filter(function (y) { return y.nomor === teks_(u.nomor); })[0]; if (!x) throw new Error('Izin ' + teks_(u.nomor) + ' tidak ditemukan. Muat ulang halaman.'); if (u.cek && u.cek !== x.st) throw new Error('Izin ini baru saja berubah. Muat ulang halaman.'); if (['Disetujui', 'Ditolak', 'Menunggu'].indexOf(u.st) < 0) throw new Error('Persetujuan belum benar.'); kunci(x.n, x.t); x.st = u.st; x.o = oleh; k = orang[x.n.toLowerCase()]; }
      tulisZ[x.baris] = barisIzin_(x, Z.tz); b = ada[x.t + '|' + x.n.toLowerCase()]; if (b && k) { hitungAbsen_(b, k, A, Z.l); tulis[b.baris] = barisAbsen_(b, d.tz); } ringkas.push('Izin ' + x.n + ' ' + balikTgl_(x.t) + ' ' + x.a + ' sampai ' + x.z + ': ' + x.st);
    }); if (KZ.length) tulisPeta_(Z.sh, tulisZ, JUDUL_IZ.length);
    K.forEach(function (key) {
      var u = ubah[key], n = teks_(u.n), t = teks_(u.t), k = t + '|' + n.toLowerCase(), x = ada[k], o = orang[n.toLowerCase()]; if (!TGLP_.test(t)) throw new Error('Tanggal absen belum benar.'); if (!o) throw new Error(n + ' tidak ada di Database Karyawan.'); kunci(n, t);
      if (u.cek !== undefined && (x ? capAbsen_(x) : '') !== u.cek) throw new Error('Absen ' + n + ' ' + balikTgl_(t) + ' baru saja berubah. Muat ulang halaman.');
      if (u.hapus) { if (!SESI_.semua && (SESI_.menu || []).indexOf('hapus-absen') < 0) throw new Error('Akun ini tidak boleh menghapus data absen. Superadmin bisa mengizinkannya di Pengguna & Akses.'); if (x) { tulis[x.baris] = null; d.l.splice(d.l.indexOf(x), 1); delete ada[k]; ringkas.push('Hapus absen ' + n + ' ' + balikTgl_(t) + (x.m ? ', ' + x.m + (x.p ? ' sampai ' + x.p : '') : ', ' + x.s)); } return; }
      if (STATUS_AB.indexOf(u.s) < 0) throw new Error('Status absen belum benar.'); if (u.s === 'Hadir') { cekHari_(t, d.tz, 'absen'); if (!JAM_.test(teks_(u.m))) throw new Error('Isi jam masuk ' + n + ' ' + balikTgl_(t) + ', misalnya 08:00.'); if (teks_(u.p) && !JAM_.test(teks_(u.p))) throw new Error('Jam pulang ' + n + ' ' + balikTgl_(t) + ' belum benar.'); } if (!angkaOk_(u.lb || 0, 24)) throw new Error('Jam lembur belum benar.');
      if (!x) { x = absenBaru_(t, o.nama); x.d = 'Admin'; x.baris = ++d.akhir; d.l.push(x); ada[k] = x; } x.s = u.s; x.m = teks_(u.m); x.p = teks_(u.p); x.lb = dua_(u.lb || 0); x.c = teks_(u.c).slice(0, 300); x.st = ['Menunggu', 'Ditolak'].indexOf(u.st) < 0 ? 'Disetujui' : u.st; x.o = oleh; hitungAbsen_(x, o, A, Z.l); tulis[x.baris] = barisAbsen_(x, d.tz); ringkas.push('Absen ' + n + ' ' + balikTgl_(t) + ': ' + x.s + (x.m ? ' ' + x.m + (x.p ? '-' + x.p : '') : '') + (x.lb ? ', lembur ' + x.lb + ' jam' : '') + (x.st === 'Disetujui' ? '' : ', ' + x.st));
    });
    tulisPeta_(d.sh, tulis, JUDUL_AB.length); catat_('Absensi', ringkas); SpreadsheetApp.flush(); return kirimAbsen_(d.l);
  });
}

// ---------- absen dari HP karyawan ----------
function jarak_(a, b, c, d) { var r = Math.PI / 180, x = Math.sin((c - a) * r / 2), y = Math.sin((d - b) * r / 2); return Math.round(12742000 * Math.asin(Math.sqrt(x * x + Math.cos(a * r) * Math.cos(c * r) * y * y))); }
function dariHp_(token) { var h = /^[0-9a-f]{40,80}$/.test(String(token)) ? sidik_('absen', token).slice(0, 40) : '-', x = sdmKaryawan_().l.filter(function (y) { return y.hpH === h; })[0]; if (!x) throw new Error('HP: HP ini sudah tidak terhubung. Minta link absen yang baru ke admin.'); if (!x.aktif || x.jenis === KERJA_[1]) throw new Error('HP: ' + x.nama + ' sudah nonaktif. Hubungi admin.'); SESI_ = SESI_ || { u: 'hp ' + x.nama, menu: [] }; return x; }
function absenHubung(kode) {
  return terkunci_(function () {
    var h = /^[0-9a-f]{24}$/.test(String(kode)) ? sidik_('absen', kode).slice(0, 40) : '-', d = sdmKaryawan_(KR_ABSEN), s = 0, x = d.l.filter(function (y) { return y.hpK.some(function (k) { if (k[0] === h) s = k[1]; return k[0] === h; }); })[0]; if (!x) throw new Error('Link ini sudah pernah dipakai atau sudah dibatalkan. Kalau sudah dipakai di HP ini, buka lagi di browser yang sama seperti waktu itu. Kalau belum, minta link baru ke admin.'); if (s < Date.now()) throw new Error('Link ini sudah lewat 3 hari. Minta link absen yang baru ke admin.'); if (!x.aktif) throw new Error(x.nama + ' nonaktif. Hubungi admin.');
    var token = acakan_(); tulisKr_(d, x, { 'HP Absen': 'hp:' + sidik_('absen', token).slice(0, 40) + ' sejak:' + Utilities.formatDate(new Date(), zona_(), 'dd/MM/yyyy HH:mm') }); SESI_ = { u: 'hp ' + x.nama, menu: [] }; catat_('Karyawan', ['HP absen ' + x.nama + ' terhubung']); SpreadsheetApp.flush(); return JSON.stringify({ token: token, nama: x.nama });
  });
}
function lokasiKr_(A, x) { return A.lokasi.filter(function (l) { return !x.lokasi || l.id === x.lokasi; }); }
/** Baris yang masih terbuka: hari ini, atau kemarin untuk giliran yang lewat tengah malam (paling lama 18 jam sejak masuk). */
function terbukaHp_(l, n, t, jam, kemarin) { var c = function (h) { return l.filter(function (y) { return y.t === h && y.n.toLowerCase() === n; })[0]; }, x = c(t), y = c(kemarin); return !x && y && y.s === 'Hadir' && y.m && !y.p && mnt_(jam) + 1440 - mnt_(y.m) <= 1080 ? y : x; }
/** Semua hari libur mulai tanggal itu: SKB 3 Menteri yang berlaku dan libur perusahaan. Untuk HP karyawan. */
function daftarLibur_(A, dari) { var h = {}; skb_().concat(A.libur).forEach(function (x) { var y = x.t >= dari && !h[x.t] && liburDi_(A, x.t); if (y) h[x.t] = { t: y.t, n: y.n, c: y.c === undefined ? 2 : y.c }; }); return Object.keys(h).sort().map(function (t) { return h[t]; }); }
function infoHp_(x, l) {
  var A = aturSdm_(), tz = zona_(), kini = new Date(), t = hariIni_(tz), jam = Utilities.formatDate(kini, tz, 'HH:mm'), n = x.nama.toLowerCase(), j = jadwalHari_(A, x, t), kemarin = Utilities.formatDate(new Date(kini.getTime() - 864e5), tz, 'yyyy-MM-dd'), b = terbukaHp_(l, n, t, jam, kemarin), dari = Utilities.formatDate(new Date(kini.getTime() - 45 * 864e5), tz, 'yyyy-MM-dd'), J = A.jadwal.filter(function (y) { return y.id === x.jadwal; })[0] || A.jadwal[0], lb = liburDi_(A, t);
  return JSON.stringify({ nama: x.nama, divisi: x.divisi, hari: t, waktu: kini.getTime(), jadwal: j ? { a: J.h[new Date(t + 'T00:00:00Z').getUTCDay()][0], z: J.h[new Date(t + 'T00:00:00Z').getUTCDay()][1] } : null, libur: lb ? lb.n : '', jk: J ? { nama: J.nama, h: J.h } : null, lbr: daftarLibur_(A, dari.slice(0, 8) + '01'), ij: polos_(bacaIzin_().l.filter(function (y) { return y.t >= dari && y.n.toLowerCase() === n; }), ['nomor', 't', 'a', 'z', 'c', 'st']).sort(function (a, b) { return a.t + a.a < b.t + b.a ? 1 : -1; }), bebas: x.lokasi === '*', lokasi: x.lokasi === '*' ? [] : lokasiKr_(A, x), kini: b ? polos_([b], ['t', 's', 'm', 'p', 'tl', 'st', 'c'])[0] : null, l: polos_(l.filter(function (y) { return y.t >= dari && y.n.toLowerCase() === n; }), ['t', 's', 'm', 'p', 'tl', 'lb', 'st', 'c', 'd', 'h', 'lm', 'jm', 'xm', 'am', 'lp', 'jp', 'xp', 'ap']).sort(function (a, b) { return a.t < b.t ? 1 : -1; }) });
}
var BARIS_HP = 4000; // HP hanya membaca baris terakhir, supaya absen pagi yang bersamaan tetap cepat
function absenInfo(token) { var x = dariHp_(token); return infoHp_(x, bacaAbsen_(0, BARIS_HP).l); }
/** jenis: 'masuk' atau 'pulang'. Jamnya jam server, bukan jam HP. ak: ketelitian GPS dalam meter. */
function absenCatat(token, jenis, lat, lng, ak) {
  return terkunci_(function () {
    var x = dariHp_(token), A = aturSdm_(), n = x.nama.toLowerCase(), bebas = x.lokasi === '*', L = bebas ? [] : lokasiKr_(A, x), dekat = null; if (jenis !== 'masuk' && jenis !== 'pulang') throw new Error('Perintah tidak dikenal.');
    if (typeof lat !== 'number' || typeof lng !== 'number' || !isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180 || !angkaOk_(ak, 1e7)) throw new Error('Lokasi HP belum terbaca. Nyalakan lokasi, lalu coba lagi.');
    if (!bebas) { if (!L.length) throw new Error('Titik lokasi absen belum diatur. Hubungi admin.'); if (ak > 200) throw new Error('Lokasi HP kurang teliti (' + Math.round(ak) + ' m). Nyalakan GPS dengan akurasi tinggi, lalu coba lagi di dekat jendela atau di luar ruangan.');
      L.forEach(function (l) { var m = jarak_(lat, lng, l.lat, l.lng); if (!dekat || m - l.r < dekat.m - dekat.l.r) dekat = { l: l, m: m }; }); if (dekat.m - Math.min(ak, 50) > dekat.l.r) throw new Error('Anda ' + (dekat.m < 1000 ? dekat.m + ' m' : (dekat.m / 1000).toFixed(1).replace('.', ',') + ' km') + ' dari ' + dekat.l.nama + '. Absen hanya bisa dalam ' + dekat.l.r + ' m dari titiknya.'); }
    var d = bacaAbsen_(1, BARIS_HP), kini = new Date(), t = hariIni_(d.tz), jam = Utilities.formatDate(kini, d.tz, 'HH:mm'), kemarin = Utilities.formatDate(new Date(kini.getTime() - 864e5), d.tz, 'yyyy-MM-dd'), titik = Math.round(lat * 1e5) / 1e5 + ',' + Math.round(lng * 1e5) / 1e5, tempat = bebas ? 'Bebas lokasi' : dekat.l.nama, m = bebas ? 0 : dekat.m, b;
    if (jenis === 'masuk') {
      b = d.l.filter(function (y) { return y.t === t && y.n.toLowerCase() === n; })[0]; if (b && b.s === 'Hadir') { if (b.m) throw new Error('Anda sudah absen masuk hari ini pukul ' + b.m + '.'); } else if (b && b.st === 'Disetujui') throw new Error('Hari ini Anda tercatat ' + b.s.toLowerCase() + '. Hubungi admin kalau ternyata masuk.');
      if (!b) { b = absenBaru_(t, x.nama); b.baris = ++d.akhir; d.l.push(b); } b.s = 'Hadir'; b.st = 'Disetujui'; b.c = ''; b.m = jam; b.lm = tempat; b.jm = m; b.xm = titik; b.am = ''; b.d = 'HP';
    } else { b = terbukaHp_(d.l, n, t, jam, kemarin); if (!b || b.s !== 'Hadir' || !b.m) throw new Error('Anda belum absen masuk hari ini.'); b.p = jam; b.lp = tempat; b.jp = m; b.xp = titik; b.ap = ''; }
    hitungAbsen_(b, x, A, bacaIzin_().l); var w = {}; w[b.baris] = barisAbsen_(b, d.tz); tulisPeta_(d.sh, w, JUDUL_AB.length); SpreadsheetApp.flush(); return infoHp_(x, d.l);
  });
}
/** Nama alamat dari titik koordinat, dari layanan peta Google milik Apps Script. Kosong kalau belum ketemu atau jatah hariannya habis. */
function alamat_(titik) {
  try { var q = titik.split(',').map(Number), l = Maps.newGeocoder().setLanguage('id').setRegion('id').reverseGeocode(q[0], q[1]).results || [], x = l.filter(function (y) { return (y.types || []).indexOf('plus_code') < 0; })[0] || l[0];
    return x ? teks_(x.formatted_address).replace(/^[A-Z0-9]{4,8}\+[A-Z0-9]{2,3},?\s*/, '').replace(/,\s*Indonesia$/, '').slice(0, 250) : ''; } catch (e) { return ''; }
}
/** Mengisi alamat yang masih kosong, paling banyak 10 titik. Alamatnya dicari sebelum mengunci, jadi tidak menahan orang lain yang sedang absen. */
function isiAlamat_(cocok) {
  var perlu = {}, ada = {}, n = 0; bacaAbsen_(0, BARIS_HP).l.reverse().forEach(function (x) { if (x.s === 'Hadir' && cocok(x)) [[x.xm, x.am], [x.xp, x.ap]].forEach(function (y) { if (y[0] && !y[1] && !perlu[y[0]] && n < 10) { perlu[y[0]] = 1; n++; } }); });
  Object.keys(perlu).forEach(function (k) { var a = alamat_(k); if (a) ada[k] = a; }); if (!Object.keys(ada).length) return '{"alamat":{}}';
  return terkunci_(function () { var d = bacaAbsen_(0, BARIS_HP), w = {}; d.l.forEach(function (x) { if (x.s !== 'Hadir' || !cocok(x)) return; var q = 0; if (x.xm && !x.am && ada[x.xm]) { x.am = ada[x.xm]; q = 1; } if (x.xp && !x.ap && ada[x.xp]) { x.ap = ada[x.xp]; q = 1; } if (q) w[x.baris] = barisAbsen_(x, d.tz); }); tulisPeta_(d.sh, w, JUDUL_AB.length); SpreadsheetApp.flush(); return JSON.stringify({ alamat: ada }); });
}
function absenAlamat(token) { var n = dariHp_(token).nama.toLowerCase(); return isiAlamat_(function (x) { return x.n.toLowerCase() === n; }); }
function lengkapiAlamat(t, nama) { jaga_(); var n = teks_(nama).toLowerCase(); return isiAlamat_(function (x) { return x.t === t && x.n.toLowerCase() === n; }); }
/** Pengajuan izin, sakit, atau cuti. Hanya hari kerjanya yang dicatat, menunggu persetujuan di menu Absensi. */
function absenIzin(token, isi) {
  return terkunci_(function () {
    var x = dariHp_(token), u = JSON.parse(isi), A = aturSdm_(), d = bacaAbsen_(1, BARIS_HP), n = x.nama.toLowerCase(), a = teks_(u.dari), z = teks_(u.sampai) || a, c = teks_(u.catatan).slice(0, 300), w = {}, jml = 0, hari = hariIni_(d.tz), geser = function (t, q) { return new Date(new Date(t + 'T00:00:00Z').getTime() + q * 864e5).toISOString().slice(0, 10); };
    if (u.jam) { var Z = bacaIzin_(1), wz = {}, y; if (!TGLP_.test(a)) throw new Error('Isi tanggal izinnya.'); kunciGaji_()(n, a); y = tambahIzin_({ t: a, a: u.jam[0], z: u.jam[1], c: c }, x, A, d.l, Z, 'Menunggu', 'HP', ''); wz[y.baris] = barisIzin_(y, Z.tz); tulisPeta_(Z.sh, wz, JUDUL_IZ.length); SpreadsheetApp.flush(); return infoHp_(x, d.l); }
    if (['Izin', 'Sakit', 'Cuti'].indexOf(u.jenis) < 0) throw new Error('Pilih izin, sakit, atau cuti.'); if (!TGLP_.test(a) || !TGLP_.test(z) || z < a) throw new Error('Tanggalnya belum benar.'); if (z > geser(a, 30)) throw new Error('Paling lama 31 hari sekali pengajuan.'); if (a < geser(hari, -7) || z > geser(hari, 180)) throw new Error('Tanggalnya terlalu jauh. Hubungi admin.'); if (!c) throw new Error('Isi alasannya.'); var kunci = kunciGaji_();
    for (var t = a; t <= z; t = geser(t, 1)) { if (!jadwalHari_(A, x, t)) continue; var b = d.l.filter(function (y) { return y.t === t && y.n.toLowerCase() === n; })[0]; if (b && (b.s === 'Hadir' || b.st === 'Disetujui')) throw new Error(balikTgl_(t) + ' sudah tercatat ' + b.s.toLowerCase() + '.'); kunci(n, t); if (!b) { b = absenBaru_(t, x.nama); b.baris = ++d.akhir; d.l.push(b); } b.s = u.jenis; b.st = 'Menunggu'; b.c = c; b.d = 'HP'; b.o = ''; hitungAbsen_(b, x, A); w[b.baris] = barisAbsen_(b, d.tz); jml++; }
    if (!jml) throw new Error('Tidak ada hari kerja di tanggal itu.'); tulisPeta_(d.sh, w, JUDUL_AB.length); SpreadsheetApp.flush(); return infoHp_(x, d.l);
  });
}
function absenBatalIzin(token, t) {
  if (/^IJ/.test(String(t))) return terkunci_(function () { var x = dariHp_(token), Z = bacaIzin_(1), w = {}, y = Z.l.filter(function (q) { return q.nomor === t && q.n.toLowerCase() === x.nama.toLowerCase() && q.st === 'Menunggu'; })[0]; if (!y) throw new Error('Pengajuan itu sudah diproses admin.'); w[y.baris] = null; tulisPeta_(Z.sh, w, JUDUL_IZ.length); SpreadsheetApp.flush(); return infoHp_(x, bacaAbsen_(0, BARIS_HP).l); });
  return terkunci_(function () { var x = dariHp_(token), d = bacaAbsen_(1, BARIS_HP), b = d.l.filter(function (y) { return y.t === t && y.n.toLowerCase() === x.nama.toLowerCase() && y.st === 'Menunggu'; })[0], w = {}; if (!b) throw new Error('Pengajuan itu sudah diproses admin.'); w[b.baris] = null; tulisPeta_(d.sh, w, JUDUL_AB.length); d.l.splice(d.l.indexOf(b), 1); SpreadsheetApp.flush(); return infoHp_(x, d.l); });
}
/** Slip gaji milik karyawan itu sendiri, 12 terakhir yang sudah disetujui. */
function absenSlip(token) { var x = dariHp_(token), n = x.nama.toLowerCase(), l = []; bacaGaji_().l.forEach(function (y) { if (y.status === 'Disetujui' || y.status === 'Dibayar') y.barang.forEach(function (b) { if (b.nama.toLowerCase() === n) l.push({ nomor: y.nomor, tanggal: y.tanggal, dari: y.dari, sampai: y.sampai, status: y.status, tambah: b.tambah, potong: b.potong, kasbon: b.kasbon, bk: b.bk, pph: b.pph, bersih: hitungGaji_(b).bersih }); }); }); return JSON.stringify({ slip: l.sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; }).slice(0, 12) }); }

// ---------- data gaji karyawan, hanya untuk akun dengan menu Penggajian ----------
// Sheet Data Gaji: satu baris satu perubahan gaji, dengan tanggal mulai berlakunya. Gaji lama tidak ditimpa, jadi gajian mengikuti tarif di tanggalnya.
// Kolom gaji di Database Karyawan (cara lama) dibaca sebagai gaji awal tanpa tanggal.
function pokokDari_(g, tz) {
  var ds = teks_(g('Dasar Gaji')).toLowerCase().replace(/^per /, ''), tj = teks_(g('Tunjangan')).split(';').map(function (s) { var m = /^\s*(.+?):\s*([\d.]+)(\/hari)?\s*$/.exec(s); return m ? [m[1], Number(m[2]) || 0, m[3] ? 'hari' : ''] : null; }).filter(Boolean), pt = teks_(g('PTKP')).toUpperCase(), ya = function (n) { return /^ya$/i.test(teks_(g(n))); };
  return { t: tanggal_(g('Berlaku Mulai'), tz) || '', dasar: DASAR_.indexOf(ds) < 0 ? '' : ds, tarif: Number(g('Tarif Gaji')) || 0, bayar: /minggu/i.test(teks_(g('Dibayar'))) ? 'minggu' : 'bulan', tunj: tj, bk: ya('BPJS Kesehatan'), bt: ya('BPJS Ketenagakerjaan'), dbpjs: Number(g('Dasar BPJS')) || 0, pph: ya('PPh 21'), ptkp: PTKP_.indexOf(pt) < 0 ? 'TK/0' : pt, akun: teks_(g('Akun Beban Gaji')), c: teks_(g('Catatan')), o: teks_(g('Dicatat Oleh')) };
}
function bacaDg_(buat) {
  var sh = sheetProd_(induk_(), DGAJI, JUDUL_DG, 'Diisi dari ERP, satu baris satu perubahan gaji. Gaji yang dipakai adalah yang tanggal berlakunya paling akhir di tanggal gajian.', buat), tz = zona_(), l = []; if (!sh) return { l: l, sh: null, akhir: 0, tz: tz }; var n = Math.max(0, akhirKolom_(sh, 1) - AWAL + 1);
  if (n) sh.getRange(AWAL, 1, n, JUDUL_DG.length).getValues().forEach(function (r, i) { var nama = teks_(r[0]); if (!nama) return; var x = pokokDari_(function (k) { return r[JUDUL_DG.indexOf(k)]; }, tz); if (!x.dasar) return; x.nama = nama; x.baris = i + 1; l.push(x); });
  return { l: l, sh: sh, akhir: n, tz: tz };
}
/** Semua gaji satu karyawan, dari yang paling lama. */
function riwayatGaji_(x, R) { var n = x.nama.toLowerCase(), l = R.filter(function (y) { return y.nama.toLowerCase() === n; }), a = pokokDari_(function (k) { return k === 'Berlaku Mulai' || k === 'Catatan' || k === 'Dicatat Oleh' ? '' : x.g(k); }); if (a.dasar) l = [a].concat(l); return l.sort(function (p, q) { return p.t < q.t ? -1 : p.t > q.t ? 1 : 0; }); }
function gajiDi_(x, R, t) { return riwayatGaji_(x, R).filter(function (y) { return y.t <= t; }).pop(); }
function kirimPokok_(d, R) { return JSON.stringify({ pokok: d.l.filter(function (x) { return x.jenis === KERJA_[0]; }).map(function (x) { return { nama: x.nama, mg: x.minggu || 0, riwayat: polos_(riwayatGaji_(x, R), ['t', 'dasar', 'tarif', 'bayar', 'tunj', 'bk', 'bt', 'dbpjs', 'pph', 'ptkp', 'akun', 'c', 'o']) }; }) }); }
function muatPokok() { jaga_(); return kirimPokok_(sdmKaryawan_(), bacaDg_().l); }
/** isi: {pokok: {k: {nama, t, asal, hapus, dasar, tarif, bayar, tunj, bk, bt, dbpjs, pph, ptkp, akun, c, rek: [bank, nomor, atas nama]}}}. t: berlaku mulai. asal: tanggal data yang diubah atau dihapus ('' = gaji awal tanpa tanggal), tidak dikirim untuk yang baru. */
function simpanPokok(isi) { jaga_();
  return terkunci_(function () {
    var ubah = JSON.parse(isi).pokok || {}, d = sdmKaryawan_(KR_ABSEN), G = bacaDg_(1), ringkas = [], coa = null, tulis = {}, oleh = SESI_.nama || SESI_.u;
    Object.keys(ubah).forEach(function (k) {
      var u = ubah[k], x = satuKr_(d, u.nama), n = x.nama.toLowerCase(), t = teks_(u.t), a = teks_(u.akun), cariT = function (h) { return G.l.filter(function (y) { return y.t === h && y.nama.toLowerCase() === n; })[0]; }, lama = u.asal ? cariT(u.asal) : null, buangAwal = function () { var w = {}; KR_GAJI.forEach(function (c) { if (d.k[c] !== undefined) { w[c] = ''; x.r[d.k[c]] = ''; } }); tulisKr_(d, x, w); };
      if (u.asal && !lama) throw new Error('Data gaji ' + x.nama + ' baru saja berubah. Muat ulang halaman.');
      if (u.hapus) { if (lama) { tulis[lama.baris] = null; G.l.splice(G.l.indexOf(lama), 1); } else if (u.asal === '') buangAwal(); else return; ringkas.push('Hapus data gaji ' + x.nama + (u.asal ? ' yang berlaku mulai ' + balikTgl_(u.asal) : ' yang awal')); return; }
      if (!TGLP_.test(t)) throw new Error('Isi tanggal mulai berlakunya.'); var kembar = cariT(t); if (kembar && kembar !== lama) throw new Error(x.nama + ' sudah punya data gaji yang berlaku mulai ' + balikTgl_(t) + '. Ubah yang itu.');
      if (DASAR_.indexOf(u.dasar) < 0) throw new Error('Pilih dasar gaji ' + x.nama + '.'); if (!angkaOk_(u.tarif || 0, 1e10) || u.dasar !== 'pcs' && !u.tarif) throw new Error('Isi gaji ' + x.nama + '.'); if (!angkaOk_(u.dbpjs || 0, 1e10)) throw new Error('Dasar BPJS belum benar.'); if (PTKP_.indexOf(u.ptkp) < 0) throw new Error('Pilih status PTKP.');
      var tj = (u.tunj || []).map(function (h) { var m = teks_(h[0]).replace(/[;:]/g, ' ').trim(); if (!m || m.length > 40 || !angkaOk_(h[1], 1e9) || !h[1]) throw new Error('Isi nama dan jumlah setiap tunjangan.'); return [m, Math.round(h[1]), h[2] === 'hari' ? 'hari' : '']; }); if (tj.length > 8) throw new Error('Tunjangan paling banyak 8.');
      if (a) { coa = coa || bacaCoa_(sheet_()); if (!coa.akun.some(function (y) { return y.account === 'Sub' && y.kode === kodeAkun_(a); })) throw new Error('Akun ' + a + ' tidak ada di COA.'); }
      if (u.asal === '') buangAwal(); var y = lama || { baris: ++G.akhir }; if (!lama) G.l.push(y);
      y.nama = x.nama; y.t = t; y.dasar = u.dasar; y.tarif = u.dasar === 'pcs' ? 0 : dua_(u.tarif); y.bayar = u.bayar === 'minggu' && u.dasar !== 'bulan' ? 'minggu' : 'bulan'; y.tunj = tj; y.bk = !!u.bk; y.bt = !!u.bt; y.dbpjs = u.dbpjs || 0; y.pph = !!u.pph; y.ptkp = u.ptkp; y.akun = a; y.c = teks_(u.c).slice(0, 200); y.o = oleh;
      tulis[y.baris] = [aman_(y.nama), Utilities.parseDate(t, G.tz, 'yyyy-MM-dd'), 'Per ' + y.dasar, y.tarif || '', y.bayar === 'minggu' ? 'Mingguan' : 'Bulanan', aman_(tj.map(function (h) { return h[0] + ': ' + h[1] + (h[2] ? '/hari' : ''); }).join('; ')), y.bk ? 'Ya' : 'Tidak', y.bt ? 'Ya' : 'Tidak', y.dbpjs || '', y.pph ? 'Ya' : 'Tidak', y.ptkp, aman_(a), aman_(y.c), aman_(y.o)];
      if (u.rek) { var w = {}; ['Nama Bank', 'Nomor Rekening', 'Nama Rekening'].forEach(function (c, i) { if (d.k[c] !== undefined) w[c] = aman_(teks_(u.rek[i]).slice(0, 80)); }); tulisKr_(d, x, w); } ringkas.push((lama || u.asal === '' ? 'Ubah' : 'Tambah') + ' data gaji ' + x.nama + ', berlaku mulai ' + balikTgl_(t)); // jumlahnya tidak ditulis di log, supaya gaji tidak terbaca dari sana
    });
    tulisPeta_(G.sh, tulis, JUDUL_DG.length); catat_('Data Gaji', ringkas); SpreadsheetApp.flush(); return kirimPokok_(d, G.l);
  });
}
/** Rekening hanya diambil saat dibutuhkan: isian data gaji dan daftar transfer. */
function muatRekening() { jaga_(); var h = {}; sdmKaryawan_().l.forEach(function (x) { h[x.nama] = [teks_(x.g('Nama Bank')), teks_(x.g('Nomor Rekening')), teks_(x.g('Nama Rekening'))]; }); return JSON.stringify({ rek: h }); }

// ---------- akun jurnal ----------
var TEBAK_ = { gaji: [/^hutang gaji/i, /hutang gaji|utang gaji|gaji.*harus dibayar/i], piutang: [/piutang karyawan/i, /kasbon/i], bpjs: [/hutang bpjs|utang bpjs/i, /hutang lain/i], pph: [/hutang (pph|pajak)|utang (pph|pajak)|pph ?21/i, /hutang lain/i], beban: [/^(adum|adm).*gaji/i, /^(beban|biaya|by\.?) gaji/i, /gaji/i] }, NAMA_AK = { gaji: 'Hutang Gaji', piutang: 'Piutang Karyawan', bpjs: 'Hutang BPJS', pph: 'Hutang PPh 21', beban: 'Beban Gaji' };
/** Akun yang dipilih di Aturan HRIS; yang kosong dicari dari namanya di COA. */
function akunSdm_(coa) {
  var A = aturSdm_().akun, S = coa.akun.filter(function (a) { return a.account === 'Sub' && !a.kasbank && !a.nonaktif; }), tulis = function (a) { return a.kode + ' | ' + a.nama; };
  return function (k, awal) { var s = awal || A[k], a = s && S.filter(function (y) { return y.kode === kodeAkun_(s); })[0]; if (!a && k === 'tunj') { var b = S.filter(function (y) { return y.kode === kodeAkun_(awal); })[0], i = kodeAkun_(awal).replace(/-\d+$/, ''); a = S.filter(function (y) { return y.kode.replace(/-\d+$/, '') === i && /tunjangan|bpjs/i.test(y.nama); })[0] || b; }
    if (!a) (TEBAK_[k] || []).some(function (r) { a = S.filter(function (y) { return r.test(y.nama) && (k !== 'beban' || /^[56]/.test(y.kode)) && (k === 'beban' || k === 'piutang' || /^2/.test(y.kode)); })[0]; return a; }); if (!a) throw new Error('Akun ' + (NAMA_AK[k] || k) + ' belum ada di COA. Tambahkan, atau pilih akun lain di Aturan HRIS.'); return tulis(a); };
}
function tunjDari_(coa, beban) { var i = kodeAkun_(beban).replace(/-\d+$/, ''), a = coa.akun.filter(function (y) { return y.account === 'Sub' && !y.nonaktif && y.kode.replace(/-\d+$/, '') === i && /tunjangan|bpjs/i.test(y.nama); })[0]; return a ? a.kode + ' | ' + a.nama : beban; }
function kasSdm_(x, pola) {
  var coa = bacaCoa_(sheet_()), k = kodeAkun_(x.lawan), a = coa.akun.filter(function (y) { return y.kode === k; })[0], C = coa.cf.map(function (c) { return c.kode + ' | ' + c.nama; }), cf = C.filter(function (c) { return /\.\d/.test(c) && pola.test(c); })[0] || [a && a.cfk, a && a.cfd].filter(function (c) { return C.indexOf(c) >= 0; })[0] || C.filter(function (c) { return x.jenis === 'Kas masuk' ? /^A1\.099/.test(c) : /^A2\.020/.test(c); })[0] || C.filter(function (c) { return /\.\d/.test(c); })[0];
  POS_ = SDM_ = true; try { BARU_.kas = ''; simpanKas(JSON.stringify({ kas: { p: { buat: true, tanggal: x.tanggal, ref: x.ref, ket: x.ket, jenis: x.jenis, akun: x.akun, nominal: x.nominal, lawan: x.lawan, cf: cf, nama: x.nama || '' } } })); return BARU_.kas; } finally { POS_ = SDM_ = false; }
}
function batalKas_(nomor) { if (!nomor || !bacaKas_(fileLuar_('Buku Kas & Bank')).l.some(function (y) { return y.nomor === nomor && y.status === 'Aktif'; })) return; POS_ = SDM_ = true; try { simpanKas(JSON.stringify({ kas: { p: { nomor: nomor, status: 'Batal' } } })); } finally { POS_ = SDM_ = false; } }

// ---------- kasbon ----------
function bacaKasbon_(buat) {
  if (!sheetProd_(induk_(), KASBON, JUDUL_KB, 'Diisi dari ERP. Potongan lewat gaji dihitung dari sheet Penggajian.', buat)) return { l: [], sh: null, akhir: 0, tz: zona_() };
  return bacaBaris_(induk_(), KASBON, JUDUL_KB, function (r, tz) { return { x: { tanggal: tanggal_(r[1], tz), nama: teks_(r[2]), jenis: JENIS_KB.indexOf(teks_(r[3])) < 0 ? 'Kasbon' : teks_(r[3]), jumlah: Number(r[4]) || 0, cicil: Number(r[5]) || 0, ket: teks_(r[6]), kas: teks_(r[7]), status: teks_(r[8]) === 'Batal' ? 'Batal' : 'Aktif', oleh: teks_(r[9]) }, b: 0 }; }, '01');
}
function potongKb_(kecuali) { var l = []; bacaGaji_().l.forEach(function (x) { if (x.status !== 'Batal' && x.nomor !== kecuali) x.barang.forEach(function (b) { if (b.kasbon) l.push({ nomor: x.nomor, tanggal: x.tanggal, nama: b.nama, n: b.kasbon, status: x.status }); }); }); return l; }
function sisaKb_(l, P) { var m = {}, t = function (n, v) { n = n.toLowerCase(); m[n] = dua_((m[n] || 0) + v); }; l.forEach(function (x) { if (x.status === 'Aktif') t(x.nama, x.jenis === 'Bayar Tunai' ? -x.jumlah : x.jumlah); }); P.forEach(function (x) { t(x.nama, -x.n); }); return m; }
function kirimKasbon_(l) { return JSON.stringify({ kasbon: polos_(l, ['nomor', 'tanggal', 'nama', 'jenis', 'jumlah', 'cicil', 'ket', 'kas', 'status', 'oleh']), potong: potongKb_() }); }
function muatKasbon() { jaga_(); return kirimKasbon_(bacaKasbon_().l); }
/** isi: {kasbon: {k: {buat, tanggal, nama, jenis, jumlah, cicil, ket, akun} atau {nomor, cicil} atau {nomor, status: 'Batal'}}} */
function simpanKasbon(isi) { jaga_();
  return terkunci_(function () {
    var ubah = JSON.parse(isi).kasbon || {}, d = bacaKasbon_(1), l = d.l, P = potongKb_(), tulis = {}, ringkas = [], ak = akunSdm_(bacaCoa_(sheet_()));
    Object.keys(ubah).forEach(function (k) {
      var u = ubah[k], x = l.filter(function (y) { return y.nomor === teks_(u.nomor); })[0];
      if (u.buat) {
        var o = satuKr_(sdmKaryawan_(), u.nama), t = teks_(u.tanggal); if (!TGLP_.test(t)) throw new Error('Tanggal belum benar.'); cekHari_(t, d.tz, 'kasbon'); if (JENIS_KB.indexOf(u.jenis) < 0) throw new Error('Jenis belum benar.'); if (!angkaOk_(u.jumlah, 1e10) || !u.jumlah) throw new Error('Isi jumlahnya.'); if (!angkaOk_(u.cicil || 0, 1e10)) throw new Error('Potongan per gajian belum benar.');
        x = { nomor: nomorUrut_('KSB', t, '', l), tanggal: t, nama: o.nama, jenis: u.jenis, jumlah: Math.round(u.jumlah), cicil: u.jenis === 'Bayar Tunai' ? 0 : Math.round(u.cicil || 0), ket: teks_(u.ket).slice(0, 200), kas: '', status: 'Aktif', oleh: SESI_.nama || SESI_.u, baris: [++d.akhir] };
        if (x.jenis === 'Bayar Tunai' && x.jumlah > (sisaKb_(l, P)[o.nama.toLowerCase()] || 0)) throw new Error('Sisa kasbon ' + o.nama + ' lebih kecil dari yang dibayar.');
        if (x.jenis !== 'Saldo Awal') x.kas = kasSdm_({ tanggal: t, ref: x.nomor, ket: (x.jenis === 'Kasbon' ? 'Kasbon ' : 'Pembayaran kasbon ') + o.nama + (x.ket ? ', ' + x.ket : ''), jenis: x.jenis === 'Kasbon' ? 'Kas keluar' : 'Kas masuk', akun: teks_(u.akun), nominal: x.jumlah, lawan: ak('piutang'), nama: o.nama }, x.jenis === 'Kasbon' ? /untuk piutang/i : /piutang karyawan/i);
        l.push(x); ringkas.push(x.jenis + ' ' + x.nomor + ' (' + x.nama + ')');
      } else { if (!x) throw new Error(teks_(u.nomor) + ' tidak ditemukan. Muat ulang halaman.');
        if (u.status === 'Batal') { if (x.status === 'Batal') return; kunciP_(x.tanggal, x.nomor); x.status = 'Batal'; if ((sisaKb_(l, P)[x.nama.toLowerCase()] || 0) < 0) throw new Error('Kasbon ini sudah dipotong dari gaji atau dibayar, jadi tidak bisa dibatalkan.'); batalKas_(x.kas); ringkas.push(x.nomor + ' dibatalkan'); }
        else { if (!angkaOk_(u.cicil, 1e10)) throw new Error('Potongan per gajian belum benar.'); x.cicil = Math.round(u.cicil); ringkas.push('Potongan ' + x.nomor + ' diubah'); } }
      tulis[x.baris[0]] = [aman_(x.nomor), Utilities.parseDate(x.tanggal, d.tz, 'yyyy-MM-dd'), aman_(x.nama), x.jenis, x.jumlah, x.cicil || '', aman_(x.ket), aman_(x.kas), x.status, aman_(x.oleh)];
    });
    tulisPeta_(d.sh, tulis, JUDUL_KB.length); catat_('Kasbon', ringkas); SpreadsheetApp.flush(); return kirimKasbon_(l);
  });
}

// ---------- penggajian ----------
function jml_(l) { return l.reduce(function (a, x) { return a + x[1]; }, 0); }
function jmlO_(o) { return Object.keys(o || {}).reduce(function (a, k) { return a + (Number(o[k]) || 0); }, 0); }
/** Sama dengan jumlahGaji di web (src/js/gaji.js). */
function hitungGaji_(b) { var a = jml_(b.tambah), p = jml_(b.potong), br = a - p, bk = jmlO_(b.bk); return { tambah: a, potong: p, bruto: br, bk: bk, bp: jmlO_(b.bp), bersih: br - b.kasbon - bk - b.pph }; }
function bacaGaji_(buat) {
  if (!sheetProd_(induk_(), GAJI, JUDUL_GJ, 'Diisi dari ERP, satu baris satu slip. Jangan mengubah kolom Rincian.', buat)) return { l: [], sh: null, akhir: 0, tz: zona_() };
  return bacaBaris_(induk_(), GAJI, JUDUL_GJ, function (r, tz) { var q; try { q = JSON.parse(r[21] || '{}'); } catch (e) { throw new Error('Kolom Rincian di sheet Penggajian rusak, di nomor ' + teks_(r[0]) + '.'); } return {
    x: { tanggal: tanggal_(r[1], tz), dari: tanggal_(r[2], tz), sampai: tanggal_(r[3], tz), per: teks_(r[4]) === 'Mingguan' ? 'minggu' : 'bulan', masa: r[5] instanceof Date ? Utilities.formatDate(r[5], tz, 'yyyy-MM-dd').slice(0, 7) : teks_(r[5]).slice(0, 7), status: STATUS_GJ.indexOf(teks_(r[22])) < 0 ? 'Draf' : teks_(r[22]), kas: teks_(r[23]), oleh: teks_(r[24]), oleh2: teks_(r[25]) },
    b: { nama: teks_(r[6]), divisi: teks_(r[7]), dasar: teks_(r[8]).toLowerCase().replace(/^per /, ''), tarif: Number(r[9]) || 0, kasbon: Number(r[13]) || 0, pph: Number(r[15]) || 0, prod: Number(r[17]) || 0, akun: teks_(r[19]), akt: teks_(r[20]), tambah: q.tambah || [], potong: q.potong || [], bk: q.bk || {}, bp: q.bp || {}, h: q.h || {}, ov: q.ov || {}, dp: q.dp || 0 } }; }, '01');
}
function kirimGaji_(l) { return JSON.stringify({ gaji: polos_(l, ['nomor', 'tanggal', 'dari', 'sampai', 'per', 'masa', 'status', 'kas', 'oleh', 'oleh2', 'barang']) }); }
function muatGaji() { jaga_(); return kirimGaji_(bacaGaji_().l); }
/** Upah setiap karyawan di Laporan Produksi yang aktif, antara dua tanggal. Upah ini sudah dijurnal sebagai Hutang Gaji saat laporannya disimpan. */
function upahProduksi_(a, z) { var m = {}; bacaProduksi_(fileLuar_('Warehouse')).l.forEach(function (x) { if (x.status !== 'Aktif' || x.kerja !== KERJA_[0] || x.tanggal < a || x.tanggal > z) return; var o = m[x.nama] = m[x.nama] || [0, 0, 0]; x.barang.forEach(function (b) { o[0] = dua_(o[0] + b.upah); o[1] = tiga_(o[1] + b.bagus); o[2] = dua_(o[2] + b.jam); }); }); return m; }
function muatUpahProduksi(a, z) { jaga_(); if (!TGLP_.test(a) || !TGLP_.test(z)) throw new Error('Tanggal belum benar.'); return JSON.stringify({ upah: upahProduksi_(a, z) }); }
function periksaGaji_(u, x, l, tz) {
  var c = { tanggal: teks_(u.tanggal), dari: teks_(u.dari), sampai: teks_(u.sampai), per: u.per === 'minggu' ? 'minggu' : 'bulan', masa: teks_(u.masa) }; if (!TGLP_.test(c.tanggal) || !TGLP_.test(c.dari) || !TGLP_.test(c.sampai) || c.sampai < c.dari) throw new Error('Tanggal gajinya belum benar.'); if (!/^\d{4}-\d{2}$/.test(c.masa)) throw new Error('Bulan pajak belum benar.');
  if (new Date(c.sampai) - new Date(c.dari) > 45 * 864e5) throw new Error('Satu gajian paling lama 45 hari.'); if (!u.barang || !u.barang.length || u.barang.length > 1000) throw new Error('Pilih karyawan yang digaji.');
  var kr = sdmKaryawan_(), RG = bacaDg_().l, U = upahProduksi_(c.dari, c.sampai), S = sisaKb_(bacaKasbon_().l, potongKb_(x ? x.nomor : '')), ada = {}, coa = bacaCoa_(sheet_()), ak = akunSdm_(coa), rupiah = function (l, n) { if (!Array.isArray(l) || l.length > 30) throw new Error('Rincian gaji ' + n + ' belum benar.'); return l.map(function (t) { var s = teks_(t[0]).slice(0, 80); if (!s || !angkaOk_(t[1], 1e11)) throw new Error('Rincian gaji ' + n + ' belum benar.'); return [s, Math.round(t[1]), teks_(t[2]).slice(0, 80)]; }); }, kunciO = function (o, k, n) { var h = {}; k.forEach(function (q) { var v = (o || {})[q] || 0; if (!angkaOk_(v, 1e9)) throw new Error('BPJS ' + n + ' belum benar.'); if (v) h[q] = Math.round(v); }); return h; };
  c.barang = u.barang.map(function (b) {
    var o = satuKr_(kr, b.nama), n = o.nama, q = n.toLowerCase(), p = gajiDi_(o, RG, c.sampai) || { akun: '' }; if (ada[q]) throw new Error(n + ' ditulis dua kali.'); ada[q] = 1;
    l.forEach(function (y) { if (y !== x && y.status !== 'Batal' && y.dari <= c.sampai && y.sampai >= c.dari && y.barang.some(function (e) { return e.nama.toLowerCase() === q; })) throw new Error(n + ' sudah digaji untuk tanggal itu di ' + y.nomor + '.'); });
    if (DASAR_.indexOf(b.dasar) < 0) throw new Error('Dasar gaji ' + n + ' belum diisi.'); var g = { nama: n, divisi: o.divisi, dasar: b.dasar, tarif: Number(b.tarif) || 0, tambah: rupiah(b.tambah, n), potong: rupiah(b.potong, n), kasbon: Math.round(b.kasbon || 0), bk: kunciO(b.bk, ['kes', 'jht', 'jp'], n), bp: kunciO(b.bp, ['kes', 'jht', 'jp', 'jkk', 'jkm'], n), pph: Math.round(b.pph || 0), prod: dua_((U[n] || [0])[0]), akun: ak('beban', p.akun), h: b.h || {}, ov: b.ov || {}, dp: Math.round(b.dp || 0) };
    g.akt = tunjDari_(coa, g.akun); if (!angkaOk_(g.kasbon, 1e10) || g.kasbon > (S[q] || 0)) throw new Error('Potongan kasbon ' + n + ' lebih besar dari sisanya.'); if (Math.abs(g.pph) > 1e10) throw new Error('PPh 21 ' + n + ' belum benar.');
    if (b.prod !== undefined && Math.abs(b.prod - g.prod) > 1) throw new Error('Laporan Produksi ' + n + ' baru saja berubah. Buka lagi isian gajinya supaya dihitung ulang.'); var h = hitungGaji_(g); if (h.bersih < 0) throw new Error('Gaji bersih ' + n + ' minus. Kurangi potongannya.'); if (b.bersih !== undefined && Math.round(b.bersih) !== h.bersih) throw new Error('Hitungan gaji ' + n + ' tidak cocok. Muat ulang halaman.'); return g;
  }); return c;
}
/** isi: {gaji: {k: {...}}}. buat atau isi: menulis slip sebagai Draf; status: Disetujui, Draf, Batal; bayar: {akun, tanggal}; batalBayar. */
function simpanGaji(isi) { jaga_();
  return terkunci_(function () {
    var ubah = JSON.parse(isi).gaji || {}, d = bacaGaji_(1), l = d.l, tulis = {}, ringkas = [], oleh = SESI_.nama || SESI_.u;
    Object.keys(ubah).forEach(function (k) {
      var u = ubah[k], x = l.filter(function (y) { return y.nomor === teks_(u.nomor); })[0]; if (!u.buat && !x) throw new Error(teks_(u.nomor) + ' tidak ditemukan. Muat ulang halaman.'); if (!u.buat && u.cek && u.cek !== x.status) throw new Error('Status ' + x.nomor + ' baru saja berubah menjadi ' + x.status + '. Muat ulang halaman.');
      if (u.buat || u.isi) { if (x && x.status !== 'Draf') throw new Error(x.nomor + ' sudah ' + x.status.toLowerCase() + ', jadi tidak bisa diubah.'); var c = periksaGaji_(u, x, l, d.tz); if (u.buat) { x = { nomor: nomorUrut_('GJ', c.tanggal, teks_(u.nomor), l), status: 'Draf', kas: '', oleh: oleh, oleh2: '', baris: [] }; l.push(x); } Object.keys(c).forEach(function (f) { x[f] = c[f]; }); while (x.baris.length > x.barang.length) tulis[x.baris.pop()] = null; while (x.baris.length < x.barang.length) x.baris.push(++d.akhir); ringkas.push((u.buat ? 'Tambah ' : 'Ubah ') + x.nomor + ' (' + x.barang.length + ' karyawan)'); }
      else if (u.bayar) { if (x.status !== 'Disetujui') throw new Error(x.nomor + ' belum disetujui.'); var n = x.barang.reduce(function (a, b) { return a + hitungGaji_(b).bersih; }, 0), t = teks_(u.bayar.tanggal); if (!TGLP_.test(t)) throw new Error('Tanggal bayar belum benar.'); x.kas = n ? kasSdm_({ tanggal: t, ref: x.nomor, ket: 'Gaji ' + balikTgl_(x.dari) + ' sampai ' + balikTgl_(x.sampai) + ', ' + x.barang.length + ' karyawan', jenis: 'Kas keluar', akun: teks_(u.bayar.akun), nominal: n, lawan: akunSdm_(bacaCoa_(sheet_()))('gaji') }, /imbalan kerja/i) : ''; x.status = 'Dibayar'; ringkas.push(x.nomor + ' dibayar' + (x.kas ? ' lewat ' + x.kas : '')); }
      else if (u.batalBayar) { if (x.status !== 'Dibayar') throw new Error(x.nomor + ' belum dibayar.'); batalKas_(x.kas); x.kas = ''; x.status = 'Disetujui'; ringkas.push('Pembayaran ' + x.nomor + ' dibatalkan'); }
      else { var dari = { Disetujui: ['Draf'], Draf: ['Disetujui'], Batal: ['Draf', 'Disetujui'] }[u.status]; if (!dari || dari.indexOf(x.status) < 0) throw new Error(x.status === 'Dibayar' ? x.nomor + ' sudah dibayar. Batalkan pembayarannya dulu.' : 'Status ' + x.nomor + ' tidak bisa diubah menjadi ' + u.status + '.');
        if (x.status === 'Disetujui') kunciP_(x.tanggal, x.nomor); if (u.status === 'Disetujui') { cekHari_(x.tanggal, d.tz, 'gajian'); var U = upahProduksi_(x.dari, x.sampai); if (x.barang.some(function (b) { return Math.abs((U[b.nama] || [0])[0] - b.prod) > 1; })) throw new Error('Laporan Produksi berubah setelah gaji ini dihitung. Pilih Ubah, lalu Hitung ulang.'); jurnalGaji_(x, akunSdm_(bacaCoa_(sheet_()))); x.oleh2 = oleh; } else if (u.status === 'Draf') x.oleh2 = ''; x.status = u.status; ringkas.push(x.nomor + ' menjadi ' + u.status); }
      var h = function (s) { return Utilities.parseDate(s, d.tz, 'yyyy-MM-dd'); };
      x.barang.forEach(function (b, i) { var g = hitungGaji_(b), q = JSON.stringify({ tambah: b.tambah, potong: b.potong, bk: b.bk, bp: b.bp, h: b.h, ov: b.ov, dp: b.dp }); if (q.length > 45000) throw new Error('Rincian gaji ' + b.nama + ' terlalu panjang.'); tulis[x.baris[i]] = [aman_(x.nomor), h(x.tanggal), h(x.dari), h(x.sampai), x.per === 'minggu' ? 'Mingguan' : 'Bulanan', aman_(x.masa), aman_(b.nama), aman_(b.divisi), 'Per ' + b.dasar, b.tarif || '', g.tambah, g.potong || '', g.bruto, b.kasbon || '', g.bk || '', b.pph || '', g.bersih, b.prod || '', g.bp || '', aman_(b.akun), aman_(b.akt), aman_(q), x.status, aman_(x.kas), aman_(x.oleh), aman_(x.oleh2)]; });
    });
    tulisPeta_(d.sh, tulis, JUDUL_GJ.length); catat_('Penggajian', ringkas); SpreadsheetApp.flush(); return kirimGaji_(l);
  });
}
/** Jurnal satu gajian, dijumlah per akun tanpa nama orang. Upah dari Laporan Produksi sudah dijurnal di sana (debit WIP, kredit Hutang Gaji), jadi di sini hanya selisihnya. */
function jurnalGaji_(x, ak) {
  var m = {}, urut = [], t = function (a, n) { if (!n) return; if (m[a] === undefined) { m[a] = 0; urut.push(a); } m[a] = dua_(m[a] + n); };
  x.barang.forEach(function (b) { var g = hitungGaji_(b); t(b.akun, g.bruto - b.prod); t(b.akt, g.bp); if (b.kasbon) t(ak('piutang'), -b.kasbon); if (g.bk + g.bp) t(ak('bpjs'), -(g.bk + g.bp)); if (b.pph) t(ak('pph'), -b.pph); t(ak('gaji'), -(g.bersih - b.prod)); });
  return urut.filter(function (a) { return m[a]; }).map(function (a) { return [a, m[a] > 0 ? m[a] : 0, m[a] < 0 ? -m[a] : 0]; }).sort(function (a, b) { return (b[1] ? 1 : 0) - (a[1] ? 1 : 0); });
}
/** Untuk halaman Jurnal dan laporan keuangan: jurnal gaji tanpa nama dan tanpa rincian orangnya. */
function muatUpah() { jaga_(); var L = bacaGaji_().l.filter(function (x) { return x.status === 'Disetujui' || x.status === 'Dibayar'; }); if (!L.length) return '{"upah":[]}'; var ak = akunSdm_(bacaCoa_(sheet_())); return JSON.stringify({ upah: L.map(function (x) { return { nomor: x.nomor, tanggal: x.tanggal, ket: 'Gaji ' + balikTgl_(x.dari) + ' sampai ' + balikTgl_(x.sampai) + ', ' + x.barang.length + ' karyawan', l: jurnalGaji_(x, ak) }; }) }); }
