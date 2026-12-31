# ERP BECUANDA

Web ERP dengan Google Sheets sebagai tempat data. Menu yang sudah ada: **Dashboard** (penjualan, keuangan, gudang), **Master Data > COA**, **Proses Produksi**, **Database Produk**, **Database Customer**, **Database Vendor**, **Database Material**, **Pembelian > Permintaan Pembelian (PR)** dan **Pesanan Pembelian (PO)** (file 05), **Penjualan > Marketplace** dan **Non Marketplace** (file 06), dan **Gudang > Barang Masuk**, **Barang Keluar (Terjual)**, **Barang Keluar (Produksi)**, **Retur Barang**, dan **Stok** (file 07), serta **Keuangan > Kas & Bank** (file 02) dan **Jurnal** (disusun dari transaksi di file 07 dan 02).

HP bisa menjadi alat scan untuk **Scan resi** di komputer (`src/js/pindai.js`): hasil scan dititipkan sebentar di cache Apps Script, tidak ditulis ke sheet.

Masuknya dengan username dan password (`src/js/pengguna.js`). Superadmin membuat pengguna dan menentukan menunya; pemeriksaannya di `panggil()` di `Code.gs`. Password hanya disimpan sebagai sidik acak di Script Properties.

Repo ini hanya menyimpan kode. Data usaha tidak disimpan di sini, tetapi di spreadsheet.

| Folder | Isi |
|---|---|
| `src/` | Kode tampilan. Ubah di sini. |
| `index.html` | Halaman alamat pendek (GitHub Pages) yang mengarahkan ke web ERP |
| `src/js/pos.js`, `src/js/lapkeu.js` | Layar kasir (`?pos`), dan laporan Laba Rugi, Arus Kas, Neraca |
| `apps-script/Code.gs` | Penghubung ke Google Sheets (baca dan simpan) |
| `apps-script/Sdm.gs` | HRIS: absensi, kasbon, dan penggajian. Sheetnya (Absensi, Kasbon Karyawan, Penggajian) dibuat sendiri di file 01 |
| `apps-script/Index.html` | Hasil gabungan `src/`. Jangan diubah langsung, jalankan `python3 build.py` |

`situs-lain/` berisi halaman kecil per PT untuk dipasang di hosting atau domain lain (petunjuk di `PANDUAN.txt`). Halaman itu selalu mengambil ERP terbaru, jadi tidak perlu diunggah ulang.

## Memasang di spreadsheet

1. Buka spreadsheet database ERP, lalu **Extensions > Apps Script**.
2. Hapus isi `Code.gs` di sana, lalu tempel isi `apps-script/Code.gs`. Buat file skrip `Sdm` dan tempel isi `apps-script/Sdm.gs`.
3. Klik **+ > HTML**, beri nama `Index`, lalu ganti isinya dengan isi `apps-script/Index.html`.
4. Simpan. Klik **Deploy > New deployment > Web app**.
5. **Execute as**: *User accessing the web app*. **Who has access**: *Anyone with Google account*.
6. Klik **Deploy**, beri izin, lalu buka URL web app.

Yang bisa membaca dan mengisi hanya akun Google yang diberi akses Editor ke spreadsheet.

## Memperbarui

Setiap perubahan di `apps-script/` pada branch `main` dikirim otomatis ke Apps Script dan langsung dipakai web (lihat `.github/workflows/kirim-apps-script.yml`). Hasilnya terlihat di tab **Actions**. Perubahan yang diketik langsung di editor Apps Script akan tertimpa.

Cara manual: tempel ulang file yang berubah, lalu **Deploy > Manage deployments > Edit > New version > Deploy**. URL tetap sama.

## Dua alamat
- `index.html`: versi GitHub Pages, alamat utama. Masuk dengan username dan password (`src/js/masuk.js`). Perintahnya diterima `doPost` di `apps-script/Code.gs`, pada deployment yang dijalankan atas nama pemilik (`ANONIM = true` di `Mode.gs`, diatur oleh workflow). Akun Google hanya diminta saat pemilik mengatur password Superadmin.
- Link Apps Script: versi lama, tetap dikirim otomatis setiap ada perubahan.

Keduanya dibuat oleh `python3 build.py` dari `src/`, dan datanya sama-sama di Google Sheets. Repo ini tidak menyimpan data maupun Client secret.

## Beberapa PT
Kode untuk semua PT sama persis, jadi setiap perubahan fitur otomatis berlaku di semua PT. Yang terpisah hanya file Google Sheets, pengguna, dan logonya.
- PT pertama memakai alamat utama. PT lain ada di `pt.json` dan alamatnya `<alamat utama>/<kode>/` (dibuat `build.py`).
- Menambah PT: salin dan kosongkan file 01, 02, 05, 06, 07, isi sheet Link Data, lalu jalankan workflow secara manual dengan ID file 01. Catat hasilnya di `pt.json`.
- Google membatasi 200 versi per proyek Apps Script. Workflow hanya membuat versi baru kalau kodenya berubah. Kalau tetap penuh: buka file 01, Ekstensi, Apps Script, Histori project, lalu hapus versi lama secara massal.
- Lupa password Superadmin: buka halaman masuk dengan tambahan `?pemilik`, lalu buktikan dengan akun Google pemilik file. Pilihan ini sengaja tidak tampil di halaman masuk biasa.
- Password Superadmin PT lain diatur lewat link Apps Script PT itu, dengan akun Google pemilik file.
