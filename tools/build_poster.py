#!/usr/bin/env python3
"""KalkanKent tanıtım afişi (A3 dikey, 2480×3508 px @300 dpi) → assets/brand/afis.svg
Yazı tipleri ve gerçek ekran görüntüleri SVG'nin içine gömülür; dosya tek başına taşınabilir."""
import base64, io, os, re
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = os.path.join(ROOT, 'assets', 'brand'); S = os.path.join(ROOT, 'screenshots'); F = os.path.join(ROOT, 'assets', 'fonts')

def b64file(p): return base64.b64encode(open(p, 'rb').read()).decode()
def jpg(p, crop=None, width=None, q=86):
    im = Image.open(p).convert('RGB')
    if crop: im = im.crop(crop)
    if width: im = im.resize((width, int(im.height * width / im.width)), Image.LANCZOS)
    buf = io.BytesIO(); im.save(buf, 'JPEG', quality=q, optimize=True); return base64.b64encode(buf.getvalue()).decode(), im.size

logo = open(os.path.join(B, 'logo-yatay.svg'), encoding='utf-8').read()
logo_inner = re.sub(r'^.*?<svg[^>]*>', '', logo, flags=re.S).replace('</svg>', '')
logo_inner = logo_inner.replace('id="k-', 'id="L-').replace('url(#k-', 'url(#L-')
icon = open(os.path.join(B, 'icon.svg'), encoding='utf-8').read()

desk, dsize = jpg(os.path.join(S, 'masaustu-02-operasyon-saldiri.png'), crop=(0, 0, 1440, 900), width=1900)
phone, psize = jpg(os.path.join(S, 'mobil-01-analiz.png'), width=520)

W, H = 2480, 3508
fonts = f"""@font-face {{ font-family: 'SG'; src: url(data:font/woff2;base64,{b64file(os.path.join(F, 'spacegrotesk-tr.woff2'))}) format('woff2'); font-weight: 300 700; }}
@font-face {{ font-family: 'IN'; src: url(data:font/woff2;base64,{b64file(os.path.join(F, 'inter-tr.woff2'))}) format('woff2'); font-weight: 100 900; }}
@font-face {{ font-family: 'JB'; src: url(data:font/woff2;base64,{b64file(os.path.join(F, 'jetbrainsmono-tr.woff2'))}) format('woff2'); font-weight: 100 800; }}
.h {{ font-family: 'SG', sans-serif; font-weight: 700; }} .t {{ font-family: 'IN', sans-serif; }} .m {{ font-family: 'JB', monospace; }}"""

pillars = [
    ('VATANDAŞ KALKANI', ['Şüpheli SMS, e-posta, bağlantı', 've QR analizi; homoglif ve', 'sahte alan adı tespiti']),
    ('ŞEHİR KALKANI', ['Canlı IoT izleme, anomali', 'tespiti ve saldırıda otomatik', 'güvenli mod']),
    ('DOLANDIRICILIK RADARI', ['Anonim vatandaş bildirimleri', 'ile mahalle bazlı tehdit', 'haritası ve toplu uyarı']),
]
badges = ['PBKDF2 · 600.000 tur', 'AES-GCM şifreli depo', 'HMAC imzalı komut', 'CSP + Trusted Types', 'Hash zincirli kayıt', 'Çevrimdışı çalışır']

px, pw, gap = 160, 693, 40
pill_svg = ''
for i, (title, lines) in enumerate(pillars):
    x = px + i * (pw + gap); y = 2990
    pill_svg += f'<rect x="{x}" y="{y}" width="{pw}" height="270" rx="34" fill="#0E1C30" stroke="#1F3556" stroke-width="3"/>'
    pill_svg += f'<rect x="{x}" y="{y}" width="{pw}" height="10" rx="5" fill="url(#gr)"/>'
    pill_svg += f'<text x="{x + 44}" y="{y + 84}" class="h" font-size="46" fill="#19D3C5" letter-spacing="2">{title}</text>'
    for j, l in enumerate(lines):
        pill_svg += f'<text x="{x + 44}" y="{y + 148 + j * 50}" class="t" font-size="38" fill="#C9D6EA">{l}</text>'

bx, by = 160, 3318; badge_svg = ''
cx = bx
for bdg in badges:
    w = int(len(bdg) * 19.5 + 60)
    badge_svg += f'<rect x="{cx}" y="{by}" width="{w}" height="64" rx="32" fill="rgba(25,211,197,.10)" stroke="rgba(25,211,197,.55)" stroke-width="2"/>'
    badge_svg += f'<text x="{cx + w / 2}" y="{by + 43}" text-anchor="middle" class="t" font-size="31" font-weight="600" fill="#BFF7F1">{bdg}</text>'
    cx += w + 18
scale_b = (W - 320) / (cx - 18 - bx)
badge_svg = f'<g transform="translate({bx} 0) scale({min(1, scale_b):.4f} 1) translate({-bx} 0)">{badge_svg}</g>'

dh = dsize[1]; ph = psize[1]
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {W} {H}" width="{W}" height="{H}">
<title>KalkanKent — Tanıtım afişi</title>
<defs>
<style>{fonts}</style>
<radialGradient id="glow1" cx="85%" cy="8%" r="60%"><stop offset="0" stop-color="#19D3C5" stop-opacity=".30"/><stop offset="1" stop-color="#19D3C5" stop-opacity="0"/></radialGradient>
<radialGradient id="glow2" cx="0%" cy="75%" r="55%"><stop offset="0" stop-color="#3D8BFF" stop-opacity=".25"/><stop offset="1" stop-color="#3D8BFF" stop-opacity="0"/></radialGradient>
<linearGradient id="gr" x1="0" x2="1"><stop offset="0" stop-color="#19D3C5"/><stop offset="1" stop-color="#3D8BFF"/></linearGradient>
<pattern id="grid" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M80 0H0V80" fill="none" stroke="#0F2038" stroke-width="2"/></pattern>
<clipPath id="cd"><rect x="190" y="1470" width="1900" height="{dh}" rx="18"/></clipPath>
<clipPath id="cp"><rect x="1822" y="1816" width="520" height="{min(ph, 1060)}" rx="46"/></clipPath>
<filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="30" stdDeviation="40" flood-color="#000" flood-opacity=".6"/></filter>
</defs>
<rect width="{W}" height="{H}" fill="#07111F"/>
<rect width="{W}" height="{H}" fill="url(#grid)" opacity=".6"/>
<rect width="{W}" height="{H}" fill="url(#glow1)"/><rect width="{W}" height="{H}" fill="url(#glow2)"/>

<g transform="translate(150 150) scale(1.15)">{logo_inner}</g>

<text x="160" y="690" class="t" font-size="50" font-weight="700" fill="#19D3C5" letter-spacing="9">2050 · GÜVENLİ VE AKILLI ŞEHİRLER</text>
<text x="150" y="900" class="h" font-size="205" fill="#EAF2FF" letter-spacing="-4">Şehrin görünmez</text>
<text x="150" y="1120" class="h" font-size="205" fill="url(#gr)" letter-spacing="-4">kalkanı.</text>
<text x="160" y="1250" class="t" font-size="56" fill="#9DB0CC">Vatandaşı dijital dolandırıcılıktan, şehrin trafik, su ve enerji</text>
<text x="160" y="1326" class="t" font-size="56" fill="#9DB0CC">altyapısını siber saldırılardan koruyan iki kalkanlı platform.</text>

<g filter="url(#sh)">
  <rect x="160" y="1420" width="1960" height="{dh + 80}" rx="34" fill="#0E1C30" stroke="#1F3556" stroke-width="4"/>
  <circle cx="200" cy="1446" r="9" fill="#FF4D5E"/><circle cx="230" cy="1446" r="9" fill="#FFB020"/><circle cx="260" cy="1446" r="9" fill="#2ED47A"/>
  <text x="2080" y="1455" text-anchor="end" class="m" font-size="24" fill="#6B809F">Operasyon Merkezi · canlı demo</text>
</g>
<image x="190" y="1470" width="1900" height="{dh}" clip-path="url(#cd)" href="data:image/jpeg;base64,{desk}"/>
<g filter="url(#sh)"><rect x="1800" y="1790" width="564" height="{min(ph, 1060) + 52}" rx="64" fill="#0B1626" stroke="#2A4468" stroke-width="5"/></g>
<image x="1822" y="1816" width="520" height="{ph}" clip-path="url(#cp)" href="data:image/jpeg;base64,{phone}" preserveAspectRatio="xMidYMin slice"/>

<rect x="160" y="2730" width="1560" height="200" rx="30" fill="rgba(255,77,94,.10)" stroke="rgba(255,77,94,.55)" stroke-width="3"/>
<text x="210" y="2810" class="h" font-size="50" fill="#FFB3BB">Saldırı anında insan beklemeden:</text>
<text x="210" y="2880" class="t" font-size="40" fill="#EAF2FF">tespit et → izole et → güvenli mod → uyar → kurcalanamaz kayda yaz</text>

{pill_svg}
{badge_svg}

<line x1="160" y1="3420" x2="{W - 160}" y2="3420" stroke="#1F3556" stroke-width="3"/>
<text x="160" y="3478" class="t" font-size="36" fill="#9DB0CC">Takım Kalkan · Canlı demo: asciyusufkerem721-bot.github.io/KalkanKent</text>
<text x="{W - 160}" y="3478" text-anchor="end" class="t" font-size="32" fill="#6B809F">Tüm veriler kurgusaldır.</text>
</svg>
'''
open(os.path.join(B, 'afis.svg'), 'w', encoding='utf-8').write(svg)
print('afis.svg', round(len(svg) / 1024), 'KB')
