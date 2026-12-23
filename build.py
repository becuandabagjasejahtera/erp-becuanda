#!/usr/bin/env python3
"""Menggabungkan src/ menjadi apps-script/Index.html, satu file yang ditempel ke Apps Script."""
import re, pathlib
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
(R / 'apps-script/Index.html').write_text(h); print('apps-script/Index.html', len(h))
# versi web di GitHub Pages: isinya sama, ditambah penghubung ke server (src/js/masuk.js)
w = h.replace('<script>\n', js(re.match(r'(.*)', 'js/masuk.js')) + '\n<script>\n', 1)
assert w.count('</head>') == 1
w = w.replace('</head>', '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<link rel="manifest" href="kasir/manifest.json">\n<link rel="apple-touch-icon" href="kasir/ikon-192.png">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="robots" content="noindex">\n</head>')
(R / 'index.html').write_text(w); print('index.html', len(w))
