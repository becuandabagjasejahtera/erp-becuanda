#!/usr/bin/env bash
# Mengirim folder layanan/ ke proyek Apps Script "BECUANDA Layanan": layanan.sh <id proyek> <deployment web> <deployment link>
# web: dipanggil ERP dari browser, dijalankan atas nama pemilik. link: dibuka pemilik satu kali untuk memberi izin.
set -euo pipefail
ID="$1" node -e 'require("fs").writeFileSync(".clasp.json", JSON.stringify({scriptId: process.env.ID.trim(), rootDir: "layanan"}))'
cp layanan/appsscript.json /tmp/mly.json; trap 'cp /tmp/mly.json layanan/appsscript.json' EXIT
clasp list-deployments > /tmp/dly.txt || : > /tmp/dly.txt
pasang(){ local k="$2 $(cat layanan/*.gs layanan/appsscript.json | sha256sum | cut -c1-12)"
  if [ -n "$1" ] && grep -F -- "$1" /tmp/dly.txt | grep -qF "$k"; then echo "layanan $2: tidak ada perubahan"; return; fi
  clasp push --force; if [ -n "$1" ]; then clasp update-deployment "$1" --description "$k"; else clasp create-deployment --description "$k" | tee /tmp/dly2.txt; echo "::notice title=layanan $2::$(grep -oE 'AKfyc[A-Za-z0-9_-]+' /tmp/dly2.txt | head -1)"; fi; }
node -e 'const fs=require("fs"),f="layanan/appsscript.json",m=JSON.parse(fs.readFileSync(f));m.webapp={executeAs:"USER_DEPLOYING",access:"ANYONE_ANONYMOUS"};fs.writeFileSync(f,JSON.stringify(m))'
pasang "${2:-}" web; cp /tmp/mly.json layanan/appsscript.json; pasang "${3:-}" link
