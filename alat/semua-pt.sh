#!/usr/bin/env bash
# Mengirim kode yang sama ke PT lain di pt.json. Satu PT gagal tidak menghentikan PT berikutnya, tetapi hasil akhirnya tetap merah.
set -uo pipefail
gagal=0
while IFS=$'\t' read -r kode skrip web link; do
  [ "$skrip" = "-" ] && { echo "$kode belum punya proyek Apps Script, dilewati."; continue; }
  [ "$web" = "-" ] && web=""; [ "$link" = "-" ] && link=""
  echo "== $kode"
  python3 build.py --skrip "$kode" && bash alat/kirim.sh "$skrip" "$web" "$link" </dev/null || { gagal=1; echo "::error::$kode gagal dikirim"; }
done < <(node -p 'JSON.parse(require("fs").readFileSync("pt.json")).map(p=>[p.kode,p.skrip,p.web,p.link].map(x=>x||"-").join("\t")).join("\n")')
exit $gagal
