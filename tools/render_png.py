#!/usr/bin/env python3
"""SVG → PNG dönüştürücü (başsız Chromium / Playwright). Kullanım: python3 tools/render_png.py"""
import os, sys
from playwright.sync_api import sync_playwright
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = os.path.join(ROOT, 'assets', 'brand')

def render(page, svg, out, w, h, transparent=True, bg=None):
    page.set_viewport_size({'width': w, 'height': h})
    page.goto('file://' + os.path.join(ROOT, svg))
    page.wait_for_load_state('load')
    page.evaluate("""([w,h,bg]) => { const s = document.documentElement; s.setAttribute('width', w); s.setAttribute('height', h);
        if (bg) s.style.background = bg; }""", [w, h, bg])
    page.wait_for_timeout(150)
    page.screenshot(path=os.path.join(ROOT, out), omit_background=not bg, clip={'x': 0, 'y': 0, 'width': w, 'height': h})
    print('✓', out)

def main(jobs):
    with sync_playwright() as p:
        b = p.chromium.launch()
        page = b.new_page(device_scale_factor=1)
        for j in jobs: render(page, *j)
        b.close()

BRAND_JOBS = [
    ('assets/brand/icon.svg', 'assets/brand/logo-isaret-1024.png', 1024, 1024),
    ('assets/brand/favicon.svg', 'assets/brand/icon-512.png', 512, 512),
    ('assets/brand/favicon.svg', 'assets/brand/icon-192.png', 192, 192),
    ('assets/brand/favicon.svg', 'assets/brand/icon-180.png', 180, 180),
    ('assets/brand/favicon.svg', 'assets/brand/favicon-32.png', 32, 32),
    ('assets/brand/favicon.svg', 'assets/brand/favicon-16.png', 16, 16),
    ('assets/brand/icon-maskable.svg', 'assets/brand/icon-maskable-512.png', 512, 512),
    ('assets/brand/logo-yatay.svg', 'assets/brand/logo-yatay.png', 2298, 600, True, '#07111F'),
    ('assets/brand/logo-yatay.svg', 'assets/brand/logo-yatay-seffaf.png', 2298, 600),
    ('assets/brand/logo-yatay-acik.svg', 'assets/brand/logo-yatay-acik.png', 2298, 600, True, '#FFFFFF'),
]

if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'poster':
        main([('assets/brand/afis.svg', 'assets/brand/afis.png', 2480, 3508, True, '#07111F'),
              ('assets/brand/afis.svg', 'assets/brand/afis-onizleme.png', 1240, 1754, True, '#07111F')])
    else:
        main(BRAND_JOBS)
        im = Image.open(os.path.join(B, 'icon-512.png'))
        im.save(os.path.join(ROOT, 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
        print('✓ favicon.ico')
