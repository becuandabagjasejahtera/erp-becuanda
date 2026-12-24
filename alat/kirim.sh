#!/usr/bin/env bash
# Mengirim apps-script/ ke satu proyek Apps Script, lalu memperbarui dua deployment-nya: kirim.sh <id proyek> <deployment web> <deployment link>
set -euo pipefail
ID="$1" node -e 'require("fs").writeFileSync(".clasp.json", JSON.stringify({scriptId: process.env.ID.trim(), rootDir: "apps-script"}))'
pulih(){ cp /tmp/manifest.json apps-script/appsscript.json; cp /tmp/Mode.gs apps-script/Mode.gs; }
cp apps-script/appsscript.json /tmp/manifest.json; cp apps-script/Mode.gs /tmp/Mode.gs; trap pulih EXIT
# Deployment yang belum ada dibuat, dan alamatnya ditulis di hasil workflow untuk dicatat di pt.json.
terapkan(){ # <deployment> <keterangan> <nama>
  if [ -n "$1" ]; then clasp update-deployment "$1" --description "$2"; else
    clasp create-deployment --description "$2" | tee /tmp/dep.txt; echo "::notice title=$3::$(grep -oE 'AKfyc[A-Za-z0-9_-]+' /tmp/dep.txt | head -1)"; fi; }
# 1. versi untuk web GitHub: dijalankan atas nama pemilik, dijaga username dan password
node -e 'const fs=require("fs"),f="apps-script/appsscript.json",m=JSON.parse(fs.readFileSync(f));m.webapp={executeAs:"USER_DEPLOYING",access:"ANYONE_ANONYMOUS"};delete m.executionApi;fs.writeFileSync(f,JSON.stringify(m));const g="apps-script/Mode.gs",t=fs.readFileSync(g,"utf8"),b=t.replace("ANONIM = false","ANONIM = true");if(b===t)throw Error("Mode.gs");fs.writeFileSync(g,b)'
clasp push --force
terapkan "${2:-}" "Web ${GITHUB_SHA::7}" web
# 2. versi untuk link Apps Script dan pengaturan Superadmin (login Google)
pulih
clasp push --force
terapkan "${3:-}" "GitHub ${GITHUB_SHA::7}" link
