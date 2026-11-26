#!/usr/bin/env python3
"""Uygulamanın gerçek ekran görüntülerini başsız Chromium ile alır → screenshots/
Kullanım: (proje kökünde) python3 -m http.server 8765 &  ardından  python3 tools/screenshots.py"""
import os
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'screenshots')
BASE = os.environ.get('KALKANKENT_URL', 'http://127.0.0.1:8765')
APP = BASE + '/app/index.html'
os.makedirs(OUT, exist_ok=True)
errors = []

def shot(page, name):
    page.screenshot(path=os.path.join(OUT, name + '.png'))
    print('✓', name)

def watch(page):
    page.on('console', lambda m: m.type == 'error' and errors.append(m.text))
    page.on('pageerror', lambda e: errors.append(str(e)))

def ready(page, hash_='#/analiz'):
    page.goto(APP + hash_)
    page.wait_for_selector('html[data-ready="1"]')
    page.wait_for_timeout(300)

def wait_err(page, ms=20000):
    # CSP 'unsafe-eval' yasağı nedeniyle wait_for_function yerine Python tarafında yoklama
    for _ in range(ms // 100):
        if page.evaluate("document.querySelector('#loginErr').textContent.length > 0"): return
        page.wait_for_timeout(100)

def login(page, user='yonetici', pw='Kalkan#2050'):
    page.goto(APP + '#/giris'); page.wait_for_selector('#loginForm')
    page.fill('#username', user); page.fill('#password', pw); page.click('#loginBtn')
    page.wait_for_selector('#userChip', timeout=20000)

with sync_playwright() as p:
    b = p.chromium.launch()
    # ---------------- Masaüstü ----------------
    ctx = b.new_context(viewport={'width': 1440, 'height': 1000}, device_scale_factor=1, locale='tr-TR', timezone_id='Europe/Istanbul')
    pg = ctx.new_page(); watch(pg)
    ready(pg)
    pg.click('text=e-Devlet iadesi'); pg.wait_for_timeout(900)
    pg.evaluate("window.scrollTo(0, 0)"); pg.set_viewport_size({'width': 1440, 'height': 1500}); pg.wait_for_timeout(300)
    shot(pg, 'masaustu-01-mesaj-analizi')
    pg.click('text=Homoglif adres'); pg.wait_for_timeout(900); pg.evaluate("document.querySelector('#resultCard').scrollIntoView()"); pg.wait_for_timeout(300)
    shot(pg, 'masaustu-07-homoglif')
    pg.set_viewport_size({'width': 1440, 'height': 1000})
    login(pg)
    pg.wait_for_selector('#kpiOnline'); pg.wait_for_timeout(4000)
    pg.select_option('#attackType', 'command'); pg.select_option('#attackTarget', 'TRF-01'); pg.click('#launchBtn'); pg.wait_for_timeout(1500)
    pg.click('[data-attack="spoof"]'); pg.wait_for_timeout(3600)
    pg.set_viewport_size({'width': 1440, 'height': 1250}); pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(1200)
    shot(pg, 'masaustu-02-operasyon-saldiri')
    pg.evaluate("document.querySelector('.attack-grid').scrollIntoView({block:'start'})"); pg.wait_for_timeout(1100)
    shot(pg, 'masaustu-08-saldiri-simulatoru-ve-mudahale')
    pg.select_option('#attackType', 'flood'); pg.click('#launchBtn'); pg.wait_for_timeout(2500)
    pg.select_option('#attackType', 'drift'); pg.select_option('#attackTarget', 'SU-02'); pg.click('#launchBtn'); pg.wait_for_timeout(18000)
    pg.set_viewport_size({'width': 1440, 'height': 1000})
    pg.goto(APP + '#/olaylar'); pg.wait_for_selector('#incidentTable'); pg.wait_for_timeout(500)
    shot(pg, 'masaustu-03-olay-kayitlari')
    pg.goto(APP + '#/radar'); pg.wait_for_timeout(400); pg.click('#seedRadar'); pg.wait_for_timeout(400)
    pg.click('#publishBtn'); pg.wait_for_timeout(600)
    shot(pg, 'masaustu-04-radar')
    pg.goto(APP + '#/denetim'); pg.wait_for_selector('#auditTable'); pg.click('#tamperBtn'); pg.wait_for_timeout(500); pg.click('#verifyChain'); pg.wait_for_timeout(1200)
    shot(pg, 'masaustu-05-denetim-kurcalama')
    pg.goto(APP + '#/guvenlik'); pg.wait_for_timeout(500); pg.set_viewport_size({'width': 1440, 'height': 1400}); pg.wait_for_timeout(300)
    shot(pg, 'masaustu-06-guvenlik')
    pg.set_viewport_size({'width': 1440, 'height': 1000})
    pg.goto(APP + '#/hijyen'); pg.wait_for_timeout(300)
    picks = [0, 1, 1, 0, 0, 0, 1, 2, 1, 1]
    for i, j in enumerate(picks): pg.click(f'.opt[data-q="{i}"][data-o="{j}"]')
    pg.click('#hygieneBtn'); pg.wait_for_timeout(900)
    shot(pg, 'masaustu-09-dijital-hijyen')
    pg.goto(APP + '#/test'); pg.wait_for_timeout(300); pg.click('.opt[data-idx="1"]'); pg.wait_for_timeout(300)
    shot(pg, 'masaustu-10-farkindalik-testi')
    ctx.close()

    # Giriş kilidi (ayrı, temiz bağlam)
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='tr-TR')
    pg = ctx.new_page(); watch(pg); ready(pg, '#/giris')
    for i in range(5):
        pg.fill('#username', 'yonetici'); pg.fill('#password', 'yanlis-parola-' + str(i)); pg.click('#loginBtn'); wait_err(pg)
    pg.wait_for_timeout(1200)
    shot(pg, 'masaustu-11-giris-kilidi')
    ctx.close()

    # Tanıtım sitesi
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='tr-TR')
    pg = ctx.new_page(); watch(pg); pg.goto(BASE + '/index.html'); pg.wait_for_timeout(800)
    shot(pg, 'site-01-ana-sayfa')
    ctx.close()

    # ---------------- Mobil ----------------
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, locale='tr-TR')
    pg = ctx.new_page(); watch(pg); ready(pg)
    pg.click('text=Kargo gümrük'); pg.wait_for_timeout(900)
    shot(pg, 'mobil-01-analiz')
    login(pg); pg.wait_for_selector('#kpiOnline'); pg.wait_for_timeout(3000)
    pg.click('[data-attack="spoof"]'); pg.wait_for_timeout(3000); pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(1100)
    shot(pg, 'mobil-02-operasyon')
    ctx.set_offline(True); pg.wait_for_timeout(600); pg.goto(APP + '#/analiz') if False else None
    pg.evaluate("location.hash='#/hijyen'"); pg.wait_for_timeout(700)
    shot(pg, 'mobil-03-cevrimdisi')
    ctx.set_offline(False)
    pg.click('#menuBtn'); pg.wait_for_timeout(500)
    shot(pg, 'mobil-04-menu')
    ctx.close()
    b.close()

print('Konsol hataları:', errors if errors else 'yok')
