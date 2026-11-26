#!/usr/bin/env python3
"""tests/sonuclar/* dosyalarındaki GERÇEK sonuçlardan TESTS.md üretir. Elle sonuç yazılmaz."""
import json, os, re, platform, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R = os.path.join(ROOT, 'tests', 'sonuclar')
e2e = json.load(open(os.path.join(R, 'e2e-sonuc.json'), encoding='utf-8'))
unit_txt = open(os.path.join(R, 'birim-sonuc.txt'), encoding='utf-8').read()
units = re.findall(r'^([✔✖]) (U\d+) (.+?) \(([\d.]+)ms\)$', unit_txt, re.M)
u_pass = sum(1 for u in units if u[0] == '✔')
node_v = subprocess.run(['node', '-v'], capture_output=True, text=True).stdout.strip()
try:
    import importlib.metadata as _m; pw_v = _m.version('playwright')
except Exception: pw_v = '?'

cats = ['Normal kullanım', 'Hatalı veri', 'Beklenmeyen durum', 'Güvenlik kontrolü', 'Veri doğrulama', 'Sistem hataları', 'İnternet kesintisi', 'Kurgusal tehdit']
L = []
A = L.append
A('# ✅ KalkanKent — Test Raporu (TESTS.md)\n')
A('> Bu dosya `tools/tests_rapor.py` tarafından **otomatik testlerin gerçek çıktılarından** üretilmiştir; sonuçlar elle yazılmamıştır.')
A('> Ham çıktılar: [`tests/sonuclar/birim-sonuc.txt`](tests/sonuclar/birim-sonuc.txt), [`tests/sonuclar/e2e-sonuc.json`](tests/sonuclar/e2e-sonuc.json)\n')
A('## Özet\n')
A('| Test türü | Araç | Toplam | Geçen | Kalan |')
A('|---|---|:-:|:-:|:-:|')
A(f'| Birim testleri | Node.js {node_v} `node:test` | {len(units)} | {u_pass} | {len(units) - u_pass} |')
A(f"| Uçtan uca (E2E) testler | Playwright {pw_v} + Chromium (başsız) | {e2e['toplam']} | {e2e['gecen']} | {e2e['kalan']} |")
A(f"\nSon çalıştırma: **{e2e['calistirma_zamani']}** · Ortam: {platform.system()} {platform.machine()}, Python {platform.python_version()}\n")
A('## Nasıl çalıştırılır?\n')
A('```bash\nbash tests/calistir.sh          # hepsi + bu raporu yeniden üretir\n# veya ayrı ayrı:\nnode --test tests/unit.test.js\npython3 -m http.server 8765 --bind 127.0.0.1 &\npython3 tests/e2e_test.py\n```\n')
A('## Yarışma yönergesindeki test başlıklarının karşılanması\n')
A('| Yönergedeki başlık | Karşılayan testler |')
A('|---|---|')
for c in cats:
    ids = [r['id'] for r in e2e['sonuclar'] if r['kategori'] == c]
    extra = {'Hatalı veri': ' + U09, U22', 'Veri doğrulama': ' + U10, U12, U24', 'Güvenlik kontrolü': ' + U21, U22', 'Kurgusal tehdit': ' + U01–U08, U15–U20', 'Beklenmeyen durum': ' + U13, U14'}.get(c, '')
    A(f"| {c} | {', '.join(ids) or '—'}{extra} |")
A('')
A('## Uçtan uca test sonuçları (gerçek tarayıcı)\n')
for c in cats:
    rows = [r for r in e2e['sonuclar'] if r['kategori'] == c]
    if not rows: continue
    A(f'### {c}\n')
    A('| No | Test | Sonuç | Gözlenen (gerçek çıktı) | Süre |')
    A('|---|---|:-:|---|--:|')
    for r in rows:
        icon = '✅' if r['sonuc'] == 'GEÇTİ' else '❌'
        note = r['not'].replace('|', '\\|').replace('\n', ' ')
        A(f"| {r['id']} | {r['test']} | {icon} {r['sonuc']} | {note} | {r['sure_sn']} sn |")
    A('')
A('## Birim test sonuçları\n')
A('| No | Test | Sonuç | Süre |')
A('|---|---|:-:|--:|')
for s, i, name, ms in units:
    A(f"| {i} | {name} | {'✅ GEÇTİ' if s == '✔' else '❌ KALDI'} | {float(ms):.1f} ms |")
A('')
A(open(os.path.join(ROOT, 'tests', 'TESTS_EK.md'), encoding='utf-8').read())
open(os.path.join(ROOT, 'TESTS.md'), 'w', encoding='utf-8').write('\n'.join(L))
print('TESTS.md üretildi:', len(units), 'birim,', e2e['toplam'], 'e2e')
