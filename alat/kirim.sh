#!/usr/bin/env bash
# Mengirim apps-script/ ke satu proyek Apps Script, lalu memperbarui dua deployment-nya: kirim.sh <id proyek> <deployment web> <deployment link>
set -euo pipefail
ID="$1" node -e 'require("fs").writeFileSync(".clasp.json", JSON.stringify({scriptId: process.env.ID.trim(), rootDir: "apps-script"}))'
pulih(){ cp /tmp/manifest.json apps-script/appsscript.json; cp /tmp/Mode.gs apps-script/Mode.gs; cp /tmp/Index.html apps-script/Index.html; }
cp apps-script/appsscript.json /tmp/manifest.json; cp apps-script/Mode.gs /tmp/Mode.gs; cp apps-script/Index.html /tmp/Index.html; trap pulih EXIT
# Google membatasi 200 versi per proyek. Karena itu sidik isi kode ditulis di keterangan deployment, dan versi baru hanya dibuat kalau kode servernya berubah. Halaman (Index.html) ikut terkirim saat itu.
clasp list-deployments > /tmp/daftar.txt || : > /tmp/daftar.txt
# Deployment yang belum ada dibuat, dan alamatnya ditulis di hasil workflow untuk dicatat di pt.json.
terapkan(){ # <deployment> <nama>
  local k="$2 $(cat apps-script/*.gs apps-script/*.json | sha256sum | cut -c1-12)" k0="$2 $(cat apps-script/* | sha256sum | cut -c1-12)"   # k0: sidik cara lama
  if [ -n "$1" ] && grep -F -- "$1" /tmp/daftar.txt | grep -qF -e "$k" -e "$k0"; then echo "$2: tidak ada perubahan"; return; fi
  clasp push --force || return 1
  if [ -n "$1" ]; then clasp update-deployment "$1" --description "$k"; else
    clasp create-deployment --description "$k" | tee /tmp/dep.txt; echo "::notice title=$2::$(grep -oE 'AKfyc[A-Za-z0-9_-]+' /tmp/dep.txt | head -1)"; fi; }
# 1. versi untuk web GitHub: dijalankan atas nama pemilik, dijaga username dan password. Halamannya tidak pernah ditampilkan dari sini, jadi tidak ikut dikirim
node -e 'const fs=require("fs"),f="apps-script/appsscript.json",m=JSON.parse(fs.readFileSync(f));m.webapp={executeAs:"USER_DEPLOYING",access:"ANYONE_ANONYMOUS"};delete m.executionApi;fs.writeFileSync(f,JSON.stringify(m));const g="apps-script/Mode.gs",t=fs.readFileSync(g,"utf8"),b=t.replace("ANONIM = false","ANONIM = true");if(b===t)throw Error("Mode.gs");fs.writeFileSync(g,b)'
echo "BECUANDA System" > apps-script/Index.html
rusak=0; terapkan "${2:-}" web || { rusak=1; echo "::error::web gagal dipasang. Kalau batas 200 versi, hapus versi lama di Riwayat proyek Apps Script"; }
# Pernah terjadi: Google melaporkan berhasil, tetapi alamatnya menolak semua orang (31/12/2026, Rashawl). Karena itu alamatnya dibuka tanpa login dan dipasang ulang kalau ditolak
hidup(){ curl -sL -m 40 "https://script.google.com/macros/s/$1/exec" | grep -q "BECUANDA System"; }
versi(){ clasp list-deployments | grep -F -- "$1" | grep -oE '@[0-9]+' | tr -d @ | head -1; }
if [ -n "${2:-}" ]; then sleep 4; if hidup "$2"; then echo "web: bisa dibuka"; else
  n=$(versi "$2" || :); echo "web: ditolak di versi ${n:-?}"; clasp list-versions | sed 's/^/  /' | head -12 || :
  # memakai versi yang sudah ada, jadi tidak menambah jumlah versi. Versi web dan link berselang-seling, jadi versi web sebelumnya adalah n-2
  for v in "$n" $((n-2)) "$n"; do clasp update-deployment "$2" -V "$v" --description "$([ "$v" = "$n" ] && echo "web $(cat apps-script/*.gs apps-script/*.json | sha256sum | cut -c1-12)" || echo "web pulih $v")" || :; sleep 8; if hidup "$2"; then echo "web: pulih di versi $v"; break; fi; echo "web: versi $v masih ditolak"; done
  hidup "$2" || echo "::error::web $2 tidak bisa dibuka tanpa login"; fi; fi
# 2. versi untuk link Apps Script dan pengaturan Superadmin (login Google)
pulih
terapkan "${3:-}" link || { rusak=1; echo "::error::link gagal dipasang"; }
exit $rusak
