#!/usr/bin/env python3
"""KalkanKent marka dosyalarını üretir (SVG). Yazı, fontTools ile vektör yola çevrilir;
böylece logo, yazı tipi yüklü olmayan bilgisayarlarda da aynı görünür."""
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = os.path.join(ROOT, 'assets', 'brand')
os.makedirs(B, exist_ok=True)
G = '/usr/share/fonts/truetype/sand-box/google'

def load(path, wght):
    f = TTFont(path)
    if 'fvar' in f:
        f = instancer.instantiateVariableFont(f, {a.axisTag: (wght if a.axisTag == 'wght' else a.defaultValue) for a in f['fvar'].axes})
    return f

SG = load(f'{G}/Space Grotesk/SpaceGrotesk-VariableFont_wght.ttf', 700)
INTER = load(f'{G}/Inter/Inter-VariableFont_opsz,wght.ttf', 600)

def text_path(font, text, x, y, size, tracking=0):
    """Metni SVG path 'd' dizesine çevirir; (d, genişlik) döndürür."""
    gs = font.getGlyphSet(); cmap = font.getBestCmap(); upm = font['head'].unitsPerEm
    s = size / upm; ds = []; cx = 0
    for ch in text:
        gname = cmap.get(ord(ch))
        if gname is None: cx += size * 0.3; continue
        pen = SVGPathPen(gs)
        tp = TransformPen(pen, (s, 0, 0, -s, x + cx, y))
        gs[gname].draw(tp)
        ds.append(pen.getCommands())
        cx += gs[gname].width * s + tracking
    return ' '.join(ds), cx - tracking

TURKUAZ, MAVI, GECE, LACI = '#19D3C5', '#3D8BFF', '#07111F', '#0E1C30'

def mark(defs_id='k', scale=1.0, tx=0, ty=0):
    """KalkanKent işareti (512x512): kalkan + içinde şehir silueti + siluetin üstünde
    noktalı çizgiyle çizilmiş "görünmez kalkan" kubbesi."""
    sky = ('M128 372 V318 H156 V282 H184 V238 H206 V296 H232 V300 H234 A22 22 0 0 1 278 300 H280 '
           'V252 H306 V286 H330 V266 H356 V320 H384 V372 Z')
    return f'''<g transform="translate({tx} {ty}) scale({scale})">
  <clipPath id="{defs_id}-clip"><path d="M256 30 C318 60 384 74 448 78 V238 C448 358 370 444 256 486 C142 444 64 358 64 238 V78 C128 74 194 60 256 30 Z"/></clipPath>
  <path d="M256 30 C318 60 384 74 448 78 V238 C448 358 370 444 256 486 C142 444 64 358 64 238 V78 C128 74 194 60 256 30 Z" fill="url(#{defs_id}-fill)"/>
  <g clip-path="url(#{defs_id}-clip)"><g transform="translate(0 -14) translate(256 300) scale(1.24) translate(-256 -300)">
  <path d="M102 372 A154 154 0 0 1 410 372" fill="none" stroke="{TURKUAZ}" stroke-width="11" stroke-linecap="round" stroke-dasharray="0.1 23" opacity=".9"/>
  <path d="M256 280 v-18" stroke="#7CF5EA" stroke-width="5" stroke-linecap="round"/>
  <path d="{sky}" fill="url(#{defs_id}-bld)"/>
  
  <g fill="{GECE}" opacity=".55">
    <rect x="164" y="296" width="12" height="9" rx="2"/><rect x="164" y="316" width="12" height="9" rx="2"/>
    <rect x="190" y="256" width="10" height="9" rx="2"/><rect x="190" y="276" width="10" height="9" rx="2"/><rect x="190" y="296" width="10" height="9" rx="2"/>
    <path d="M248 372 V336 A8 8 0 0 1 264 336 V372 Z"/>
    <rect x="287" y="270" width="12" height="9" rx="2"/><rect x="287" y="290" width="12" height="9" rx="2"/><rect x="287" y="310" width="12" height="9" rx="2"/>
    <rect x="337" y="284" width="12" height="9" rx="2"/><rect x="337" y="304" width="12" height="9" rx="2"/>
  </g>
  <rect x="40" y="372" width="432" height="13" fill="{TURKUAZ}"/>
  <rect x="150" y="398" width="212" height="7" rx="3.5" fill="{MAVI}" opacity=".45"/>
  <rect x="196" y="416" width="120" height="7" rx="3.5" fill="{MAVI}" opacity=".25"/>
  </g></g>
  <path d="M256 30 C318 60 384 74 448 78 V238 C448 358 370 444 256 486 C142 444 64 358 64 238 V78 C128 74 194 60 256 30 Z" fill="none" stroke="url(#{defs_id}-stroke)" stroke-width="24" stroke-linejoin="round"/>
</g>'''

def defs(i='k'):
    return f'''<linearGradient id="{i}-stroke" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{TURKUAZ}"/><stop offset="1" stop-color="{MAVI}"/></linearGradient>
<linearGradient id="{i}-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#12304F"/><stop offset="1" stop-color="{GECE}"/></linearGradient>
<linearGradient id="{i}-bld" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7CF5EA"/><stop offset="1" stop-color="{MAVI}"/></linearGradient>'''

def write(name, s):
    with open(os.path.join(B, name), 'w', encoding='utf-8') as f: f.write(s)

# 1) Logo işareti (şeffaf zemin)
write('icon.svg', f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="KalkanKent logosu"><defs>{defs()}</defs>{mark()}</svg>\n')

# 2) Favicon / uygulama simgesi (koyu yuvarlatılmış kare zemin)
bg = f'<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0F2440"/><stop offset="1" stop-color="{GECE}"/></linearGradient>'
write('favicon.svg', f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>{defs()}{bg}</defs><rect width="512" height="512" rx="112" fill="url(#bg)"/>{mark(scale=0.86, tx=36, ty=30)}</svg>\n')
write('icon-maskable.svg', f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>{defs()}{bg}</defs><rect width="512" height="512" fill="url(#bg)"/>{mark(scale=0.66, tx=87, ty=84)}</svg>\n')

# 3) Yatay logo (koyu ve açık zemin)
def horizontal(dark=True):
    kal, kw = text_path(SG, 'Kalkan', 300, 205, 150, -2)
    kent, iw = text_path(SG, 'Kent', 300 + kw, 205, 150, -2)
    tag, tw = text_path(INTER, 'ŞEHRİN GÖRÜNMEZ KALKANI', 306, 268, 33, 7.2)
    W = int(300 + max(kw + iw, tw + 6) + 40)
    txt = '#EAF2FF' if dark else '#0B1B30'
    sub = '#9DB0CC' if dark else '#4A5D78'
    bgr = '' if dark else ''
    return W, f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} 300" role="img" aria-label="KalkanKent — Şehrin görünmez kalkanı"><defs>{defs()}</defs>{bgr}
{mark(scale=0.55, tx=10, ty=10)}
<path d="{kal}" fill="{txt}"/><path d="{kent}" fill="{TURKUAZ if dark else '#0B9C91'}"/><path d="{tag}" fill="{sub}"/></svg>\n'''

W, s = horizontal(True); write('logo-yatay.svg', s)
W2, s = horizontal(False); write('logo-yatay-acik.svg', s)
print('marka SVG dosyaları üretildi', W)
