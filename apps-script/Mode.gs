// true hanya di deployment untuk web GitHub (dijalankan atas nama pemilik, dijaga username dan password).
// Nilainya diganti otomatis oleh .github/workflows/kirim-apps-script.yml.
var ANONIM = false;

// ID file 01, diisi build.py --skrip untuk PT di pt.json. Kosong untuk PT pertama, yang dikenali dari file tempat program ini menempel.
var FILE_PT = '';
// Kode PT di alamat web, kosong untuk PT pertama. Diisi build.py --skrip.
var KODE_PT = '';
// Nama dan logo bawaan PT di pt.json, dipakai selama nama atau logonya belum diisi di menu Pengaturan.
var NAMA_PT = '', LOGO_PT = '';
// Akun jurnal otomatis untuk PT yang COA-nya berbeda, diisi build.py --skrip dari pt.json.
// Yang tertulis di sini milik PT pertama, sama dengan akun bawaan tanpa PT di AKUN (src/js/inti.js).
var AKUN_BEDA = {"jualCh": {"Shopee": "4.1-1-3 | Penjualan Shopee", "TikTok Shop": "4.1-1-4 | Penjualan TikTok Shop & Tokopedia", "Tokopedia": "4.1-1-4 | Penjualan TikTok Shop & Tokopedia", "Website": "4.1-1-5 | Penjualan Website"}};
// Kemasan pesanan online yang stoknya berkurang sendiri mengikuti barang keluar, satu dari setiap kode untuk setiap pcs. Diisi build.py --skrip dari "kemas" di pt.json, null kalau tidak dipakai.
var KEMASAN = null;
// PPN bawaan PT ini dalam persen, 0 untuk PT yang belum PKP. Diisi build.py --skrip dari "ppn" di pt.json, dan bisa diganti di Aturan Perusahaan.
var PPN_PT = 11;
