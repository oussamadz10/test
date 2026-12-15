"""Construit public/assets/facturx-pdf.js : métriques des polices + empreintes SRI (sha384)."""
import json, hashlib, base64, pathlib
from fontTools.ttLib import TTFont
R = pathlib.Path(__file__).resolve().parent.parent
A = R / 'public/assets'
def sri(p): return 'sha384-' + base64.b64encode(hashlib.sha384((A / p).read_bytes()).digest()).decode()
met = {}
for k in 'RB':
    f = TTFont(A / f'fonts/cd-sans-{k}.ttf'); upm = f['head'].unitsPerEm; cm = f.getBestCmap(); hm = f['hmtx']; s = 1000 / upm
    ws = []
    for c in range(32, 256):
        try: u = ord(bytes([c]).decode('cp1252'))
        except UnicodeDecodeError: ws.append(0); continue
        ws.append(round(hm[cm[u]][0] * s) if u in cm else 0)
    hd, hh, os2 = f['head'], f['hhea'], f['OS/2']
    met[k] = dict(widths=ws, bbox=[round(hd.xMin * s), round(hd.yMin * s), round(hd.xMax * s), round(hd.yMax * s)],
                  ascent=round(hh.ascent * s), descent=round(hh.descent * s), capHeight=round(getattr(os2, 'sCapHeight', 0) * s or 729), stemV=120 if k == 'B' else 80)
files = {'lib': 'vendor/pdf-lib-1.17.1.min.js', 'R': 'fonts/cd-sans-R.ttf', 'B': 'fonts/cd-sans-B.ttf', 'icc': 'fonts/srgb.icc'}
s = {k: {'url': '/assets/' + v, 'hash': sri(v)} for k, v in files.items()}
src = (R / 'tools/facturx-pdf.src.js').read_text()
out = src.replace('__METRICS__', json.dumps(met, separators=(',', ':'))).replace('__SRI__', json.dumps(s, separators=(',', ':')))
(A / 'facturx-pdf.js').write_text(out)
print('facturx-pdf.js', len(out), 'octets ; facturx-pdf.js', sri('facturx-pdf.js'))
