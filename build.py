#!/usr/bin/env python3
"""Menggabungkan src/ menjadi apps-script/Index.html dan halaman web setiap PT (daftarnya di pt.json).
`build.py --skrip <kode>` hanya membuat apps-script/Index.html untuk PT itu, dipakai workflow saat mengirim."""
import re, sys, json, base64, pathlib
R = pathlib.Path(__file__).parent; S = R / 'src'
h = (S / 'index.html').read_text()
h = h.replace('<link rel="stylesheet" href="css/app.css">', '<style>\n' + (S / 'css/app.css').read_text() + '</style>')
h = h.replace('<script src="js/ikon.js">', '<script src="js/gsheet.js"></script>\n<script src="js/ikon.js">')
h = re.sub(r'<meta name="(claude:search|viewport)"[^>]*>\n', '', h)
def js(m):
    t = (S / m[1]).read_text()
    t = '\n'.join(l for l in t.split('\n') if not l.lstrip().startswith('//'))
    assert '</script' not in t.lower(), m[1]
    return '<script>\n' + t + '\n</script>'
h = re.sub(r'<script src="(js/[^"]+)"></script>', js, h)
DAFTAR = json.loads((R / 'pt.json').read_text())
assert all(re.fullmatch(r'[a-z0-9][a-z0-9-]{1,30}', p['kode']) and p['kode'] not in ('src', 'situs-lain', 'rashawl', 'web', 'kasir', 'alat', 'apps-script') for p in DAFTAR) and len({p['kode'] for p in DAFTAR}) == len(DAFTAR)
def untuk(t, p):  # halaman yang sama, dengan penunjuk server PT itu di paling depan
    x = json.dumps({k: p[k] for k in ('kode', 'web', 'link', 'akun', 'kemas') if k in p}, ensure_ascii=False)
    return t.replace('<script>\n', '<script>\nglobalThis.PT=' + x + ';\n</script>\n' + js(re.match(r'(.*)', 'js/pt.js')) + '\n<script>\n', 1)
LAY = json.loads((R / 'layanan/layanan.json').read_text())
h = h.replace('{{LAYANAN}}', LAY['web']).replace('{{LAYANANLINK}}', LAY['link'])
if sys.argv[1:2] == ['--skrip']:
    (R / 'apps-script/Index.html').write_text(untuk(h, P := next(p for p in DAFTAR if p['kode'] == sys.argv[2])))
    m = R / 'apps-script/Mode.gs'; t, n = re.subn(r"var FILE_PT = '[^']*';", "var FILE_PT = '" + P['file'] + "';", m.read_text()); assert n == 1 and P['file']; 
    t, n = re.subn(r"var KODE_PT = '[^']*';", "var KODE_PT = '" + P['kode'] + "';", t); assert n == 1
    t, n = re.subn(r"var AKUN_BEDA = .*;", lambda _: 'var AKUN_BEDA = ' + json.dumps(P.get('akun', {}), ensure_ascii=False) + ';', t); assert n == 1
    t, n = re.subn(r"var KEMASAN = .*;", lambda _: 'var KEMASAN = ' + json.dumps(P.get('kemas'), ensure_ascii=False) + ';', t); assert n == 1
    t, n = re.subn(r"var PPN_PT = \d+;", 'var PPN_PT = %d;' % P.get('ppn', 11), t); assert n == 1
    g = R / 'logo' / (P['kode'] + '.jpg'); x = g.read_bytes() if g.exists() else b''
    if x:
        i = 2  # ukuran gambar dari penanda SOF di JPEG
        while x[i + 1] not in (0xC0, 0xC1, 0xC2): i += 2 + int.from_bytes(x[i + 2:i + 4], 'big')
        x = f"{int.from_bytes(x[i + 7:i + 9], 'big')}x{int.from_bytes(x[i + 5:i + 7], 'big')}|data:image/jpeg;base64,{base64.b64encode(x).decode()}"
    t, n = re.subn(r"var NAMA_PT = .*;", lambda _: 'var NAMA_PT = ' + json.dumps(P['nama']) + ', LOGO_PT = ' + json.dumps(x or '') + ';', t); assert n == 1
    m.write_text(t); sys.exit()
(R / 'layanan/Daftar.gs').write_text('// Dibuat build.py dari pt.json dan layanan.json. Jangan diubah di sini.\nvar PT_ = ' + json.dumps([{'kode': '', 'nama': 'Rashawl', 'file': LAY['file']}] + [{k: p[k] for k in ('kode', 'nama', 'file')} for p in DAFTAR if p.get('file')], ensure_ascii=False) + ';\n')
(R / 'apps-script/Index.html').write_text(h); print('apps-script/Index.html', len(h))
# versi web di GitHub Pages: isinya sama, ditambah penghubung ke server (src/js/masuk.js)
w = h.replace('<script>\n', js(re.match(r'(.*)', 'js/masuk.js')) + '\n<script>\n', 1)
assert w.count('</head>') == 1
w = w.replace('</head>', '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<link rel="manifest" href="kasir/manifest.json">\n<link rel="icon" type="image/png" href="kasir/ikon-192.png">\n<link rel="apple-touch-icon" href="kasir/ikon-192.png">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="robots" content="noindex">\n</head>')
(R / 'index.html').write_text(w); print('index.html', len(w))
# PT lain: <kode>/index.html, dibuat dari halaman yang sama
for p in DAFTAR:
    if not p['web']: continue
    d = R / p['kode']; d.mkdir(exist_ok=True)
    t = untuk(w, p).replace('href="kasir/manifest.json"', 'href="manifest.json"').replace('href="kasir/', 'href="../kasir/')
    m = json.loads((R / 'kasir/manifest.json').read_text()); m.update(name='Kasir ' + p['nama'], start_url='./?pos', scope='./')
    for i in m['icons']: i['src'] = '../kasir/' + i['src']
    (d / 'manifest.json').write_text(json.dumps(m, ensure_ascii=False)); (d / 'index.html').write_text(t); print(p['kode'] + '/index.html', len(t))
# situs-lain/: halaman kecil untuk dipasang di hosting atau domain lain. Setiap dibuka mengambil halaman ERP terbaru dari GitHub Pages, jadi cukup diunggah sekali
SITUS = 'https://becuandabagjasejahtera.github.io/erp-becuanda/'
MUAT = (S / 'muat.html').read_text()
for kode, nama, jalur in [('rashawl', 'Rashawl', '')] + [(p['kode'], p['nama'], p['kode'] + '/') for p in DAFTAR if p['web']]:
    d = R / 'situs-lain' / kode; d.mkdir(parents=True, exist_ok=True)
    (d / 'index.html').write_text(MUAT.replace('{{NAMA}}', nama).replace('{{ALAMAT}}', SITUS + jalur))
    (d / 'cetak.html').write_text((R / 'cetak.html').read_text())
print('situs-lain/')
