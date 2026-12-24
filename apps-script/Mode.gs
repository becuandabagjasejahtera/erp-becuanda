// true hanya di deployment untuk web GitHub (dijalankan atas nama pemilik, dijaga username dan password).
// Nilainya diganti otomatis oleh .github/workflows/kirim-apps-script.yml.
var ANONIM = false;

// ID file 01, diisi build.py --skrip untuk PT di pt.json. Kosong untuk PT pertama, yang dikenali dari file tempat program ini menempel.
var FILE_PT = '';
// Nama dan logo bawaan PT di pt.json, dipakai selama nama atau logonya belum diisi di menu Pengaturan.
var NAMA_PT = '', LOGO_PT = '';
