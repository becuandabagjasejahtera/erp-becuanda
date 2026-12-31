#!/usr/bin/env bash
# Mengirim apps-script/ ke satu proyek Apps Script, lalu memperbarui dua deployment-nya: kirim.sh <id proyek> <deployment web> <deployment link>
set -euo pipefail
ID="$1" node -e 'require("fs").writeFileSync(".clasp.json", JSON.stringify({scriptId: process.env.ID.trim(), rootDir: "apps-script"}))'
pulih(){ cp /tmp/manifest.json apps-script/appsscript.json; cp /tmp/Mode.gs apps-script/Mode.gs; cp /tmp/Index.html apps-script/Index.html; }
cp apps-script/appsscript.json /tmp/manifest.json; cp apps-script/Mode.gs /tmp/Mode.gs; cp apps-script/Index.html /tmp/Index.html; trap pulih EXIT
# Google membatasi 200 versi per proyek. Karena itu sidik isi kode ditulis di keterangan deployment, dan versi baru hanya dibuat kalau isinya berubah.
clasp list-deployments > /tmp/daftar.txt || : > /tmp/daftar.txt
# Deployment yang belum ada dibuat, dan alamatnya ditulis di hasil workflow untuk dicatat di pt.json.
terapkan(){ # <deployment> <nama>
  local k="$2 $(cat apps-script/* | sha256sum | cut -c1-12)"
  if [ -n "$1" ] && grep -F -- "$1" /tmp/daftar.txt | grep -qF -- "$k"; then echo "$2: tidak ada perubahan"; return; fi
  clasp push --force
  if [ -n "$1" ]; then clasp update-deployment "$1" --description "$k"; else
    clasp create-deployment --description "$k" | tee /tmp/dep.txt; echo "::notice title=$2::$(grep -oE 'AKfyc[A-Za-z0-9_-]+' /tmp/dep.txt | head -1)"; fi; }
# 1. versi untuk web GitHub: dijalankan atas nama pemilik, dijaga username dan password. Halamannya tidak pernah ditampilkan dari sini, jadi tidak ikut dikirim
node -e 'const fs=require("fs"),f="apps-script/appsscript.json",m=JSON.parse(fs.readFileSync(f));m.webapp={executeAs:"USER_DEPLOYING",access:"ANYONE_ANONYMOUS"};delete m.executionApi;fs.writeFileSync(f,JSON.stringify(m));const g="apps-script/Mode.gs",t=fs.readFileSync(g,"utf8"),b=t.replace("ANONIM = false","ANONIM = true");if(b===t)throw Error("Mode.gs");fs.writeFileSync(g,b)'
echo "BECUANDA System" > apps-script/Index.html
terapkan "${2:-}" web
# Pernah terjadi: Google melaporkan berhasil, tetapi alamatnya menolak semua orang (31/12/2026, Rashawl). Karena itu alamatnya dibuka tanpa login dan dipasang ulang kalau ditolak
hidup(){ curl -sL -m 40 "https://script.google.com/macros/s/$1/exec" | grep -q "BECUANDA System"; }
if [ -n "${2:-}" ]; then for i in 1 2 3; do sleep 4; if hidup "$2"; then echo "web: bisa dibuka"; break; fi
  if [ "$i" = 3 ]; then echo "::error::web $2 tidak bisa dibuka tanpa login"; break; fi
  echo "web: ditolak, dipasang ulang"; clasp push --force; clasp update-deployment "$2" --description "web $(cat apps-script/* | sha256sum | cut -c1-12)"; done; fi
# 2. versi untuk link Apps Script dan pengaturan Superadmin (login Google)
pulih
terapkan "${3:-}" link
