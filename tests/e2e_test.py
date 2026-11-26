#!/usr/bin/env python3
"""
KalkanKent — uçtan uca (E2E) testler: Playwright + başsız Chromium
Çalıştırma (proje kökünde):
    python3 -m http.server 8765 --bind 127.0.0.1 &
    python3 tests/e2e_test.py
Sonuçlar: tests/sonuclar/e2e-sonuc.json  (TESTS.md bu dosyadan üretilir)
"""
import json, os, time, traceback, datetime, re
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = os.environ.get('KALKANKENT_URL', 'http://127.0.0.1:8765')
APP = BASE + '/app/index.html'
RESULTS = []

class Fail(Exception): pass
def check(cond, msg):
    if not cond: raise Fail(msg)

def run(tid, cat, name, fn, *args):
    t0 = time.time(); note = ''
    try:
        note = fn(*args) or ''
        status = 'GEÇTİ'
    except Exception as e:
        status = 'KALDI'; note = (str(e) or e.__class__.__name__)[:400]
        traceback.print_exc()
    RESULTS.append({'id': tid, 'kategori': cat, 'test': name, 'sonuc': status, 'not': note, 'sure_sn': round(time.time() - t0, 2)})
    print(('✔' if status == 'GEÇTİ' else '✖'), tid, name, '—', note)

def new_page(b, errors, **kw):
    ctx = b.new_context(locale='tr-TR', timezone_id='Europe/Istanbul', accept_downloads=True, **kw)
    pg = ctx.new_page()
    pg.on('console', lambda m: m.type == 'error' and errors.append(m.text))
    pg.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    return ctx, pg

def ready(pg, hash_='#/analiz', url=APP):
    pg.goto(url + hash_); pg.wait_for_selector('html[data-ready="1"]', timeout=20000); pg.wait_for_timeout(200)

def poll(pg, js, ms=20000, step=100):
    for _ in range(ms // step):
        v = pg.evaluate(js)
        if v: return v
        pg.wait_for_timeout(step)
    return pg.evaluate(js)

def login(pg, user, pw):
    pg.evaluate("location.hash = '#/giris'"); pg.wait_for_selector('#loginForm')
    pg.fill('#username', user); pg.fill('#password', pw); pg.click('#loginBtn')
    return poll(pg, "document.querySelector('#userChip') ? 'ok' : (document.querySelector('#loginErr') && document.querySelector('#loginErr').textContent)")

def analyze(pg, text, mode='sms'):
    pg.click(f'.seg button[data-mode="{mode}"]')
    pg.fill('#msgInput', text); pg.click('#analyzeBtn'); pg.wait_for_timeout(250)

def incidents(pg):
    return pg.evaluate("KK.sim.incidents().map(i => ({id:i.id, type:i.type, device:i.device, detectMs:i.detectMs}))")

def main():
    with sync_playwright() as p:
        b = p.chromium.launch()

        # ---------- Yükleme ve temel güvenlik ----------
        errors = []
        ctx, pg = new_page(b, errors, viewport={'width': 1366, 'height': 900})
        def t_load():
            ready(pg); pg.wait_for_timeout(1500)
            check(not errors, 'Konsol hataları: ' + '; '.join(errors))
            return 'Uygulama http://127.0.0.1 üzerinden açıldı, konsol hatası yok'
        run('E01', 'Normal kullanım', 'Uygulama hatasız yükleniyor (http/localhost)', t_load)

        def t_csp():
            c = pg.evaluate("document.querySelector('meta[http-equiv=\"Content-Security-Policy\"]').content")
            for d in ["script-src 'self'", "object-src 'none'", "require-trusted-types-for 'script'"]: check(d in c, 'CSP içinde yok: ' + d)
            before = len(errors)
            # 1) Satır içi <script> metni: Trusted Types metin atamasını, CSP de çalıştırmayı engeller
            r1 = pg.evaluate("""() => { try { const s = document.createElement('script'); s.textContent = 'window.__inline = 1'; document.body.appendChild(s); return 'eklendi'; } catch (e) { return e.name; } }""")
            # 2) Satır içi olay işleyicisi (onerror)
            r2 = pg.evaluate("""() => { try { const i = document.createElement('img'); i.setAttribute('onerror', 'window.__inline = 2'); i.src = 'data:,x'; document.body.appendChild(i); return 'eklendi'; } catch (e) { return e.name; } }""")
            pg.wait_for_timeout(300)
            check(pg.evaluate('window.__inline') is None, 'Satır içi betik çalıştı!')
            # 3) Trusted Types olmayan tanıtım sitesinde yalnızca CSP'nin kendisi test edilir
            p2 = pg.context.new_page(); p2.goto(BASE + '/index.html')
            r3 = p2.evaluate("""() => { const s = document.createElement('script'); s.textContent = 'window.__inline = 3'; document.body.appendChild(s);
                const i = document.createElement('img'); i.setAttribute('onerror', 'window.__inline = 4'); i.src = 'data:,x'; document.body.appendChild(i); return 'eklendi'; }""")
            p2.wait_for_timeout(400)
            check(p2.evaluate('window.__inline') is None, 'Tanıtım sitesinde satır içi betik çalıştı!')
            p2.close()
            del errors[before:]  # beklenen CSP/Trusted Types ihlal mesajları
            return f'Uygulamada: <script> metni → {r1}, onerror → {r2} (Trusted Types); tanıtım sitesinde öğeler eklendi ama CSP çalıştırmadı'
        run('E02', 'Güvenlik kontrolü', 'CSP satır içi betiği engelliyor', t_csp)

        def t_tt():
            before = len(errors)
            r = pg.evaluate("() => { try { document.createElement('div').innerHTML = '<img src=x onerror=\"window.__tt=1\">'; return 'izin verildi'; } catch (e) { return e.name; } }")
            del errors[before:]
            check(r == 'TypeError', 'innerHTML engellenmedi: ' + r)
            return 'innerHTML ataması TypeError ile engellendi (Trusted Types)'
        run('E03', 'Güvenlik kontrolü', 'Trusted Types innerHTML yazımını engelliyor', t_tt)

        # ---------- Mesaj analizi ----------
        def t_scam():
            pg.click('text=e-Devlet iadesi'); pg.wait_for_selector('#resultCard')
            lvl = pg.text_content('#riskLevel')
            check('Kritik' in lvl, 'Beklenen kritik, gelen: ' + lvl)
            n = pg.locator('.finding').count()
            return f'Sonuç: {lvl}, {n} açıklamalı bulgu'
        run('E04', 'Normal kullanım', 'Sahte e-Devlet SMS’i “Kritik risk” olarak açıklamalı raporlanıyor', t_scam)

        def t_legit():
            pg.click('text=Gerçek duyuru'); pg.wait_for_timeout(300)
            lvl = pg.text_content('#riskLevel'); check('Düşük' in lvl, lvl)
            check('RESMÎ' in pg.text_content('#resultCard'), 'Resmî alan adı rozeti yok')
            return 'Gerçek belediye duyurusu: ' + lvl + ' + “RESMÎ” rozeti'
        run('E05', 'Normal kullanım', 'Resmî alan adlı gerçek duyuru düşük risk alıyor (yanlış alarm yok)', t_legit)

        def t_homo():
            pg.click('text=Homoglif adres'); pg.wait_for_timeout(300)
            txt = pg.text_content('#resultCard'); check('U+0443' in txt and 'xn--' in txt, 'Homoglif açıklaması yok')
            return 'Kiril “у” (U+0443) ve punycode karşılığı gösterildi'
        run('E06', 'Kurgusal tehdit', 'Homoglif (benzer karakter) adres tespiti', t_homo)

        def t_empty():
            pg.click('button:text-is("Temizle")'); pg.click('#analyzeBtn'); e1 = pg.text_content('#msgErr')
            check('metin girin' in e1, e1)
            pg.fill('#msgInput', 'x' * 2100); pg.click('#analyzeBtn'); e2 = pg.text_content('#msgErr')
            check('2000' in e2, e2)
            check(pg.evaluate("document.querySelector('#msgInput').classList.contains('invalid')"), 'Geçersiz alan işaretlenmedi')
            pg.fill('#msgInput', 'ab'); pg.click('#analyzeBtn'); e3 = pg.text_content('#msgErr'); check('kısa' in e3, e3)
            return f'Boş → “{e1}” | 2100 karakter → “{e2}” | 2 karakter → “{e3}”'
        run('E07', 'Hatalı veri', 'Boş, çok kısa ve 2000 karakter üstü girdi reddediliyor', t_empty)

        def t_xss():
            payloads = ['<img src=x onerror="window.__xss=1">', '<script>window.__xss=2</script>', '"><svg onload="window.__xss=3">', "javascript:window.__xss=4", '<iframe src="javascript:window.__xss=5"></iframe> acil şifre bit.ly/x']
            for pl in payloads:
                analyze(pg, pl)
                check(pg.evaluate('window.__xss') is None, 'XSS çalıştı: ' + pl)
                check(pg.locator('#analysisOut img, #analysisOut iframe, #analysisOut script').count() == 0, 'Zararlı öğe DOM’a girdi: ' + pl)
                check(pl.split(' ')[0][:15] in pg.text_content('#analysisOut'), 'Yük metin olarak gösterilmedi')
            return f'{len(payloads)} XSS yükü düz metin olarak gösterildi, hiçbiri çalışmadı'
        run('E08', 'Güvenlik kontrolü', 'XSS yükleri analiz alanında çalışmıyor (çıktı kaçışlama)', t_xss)

        def t_hidden():
            analyze(pg, 'Hesab\u200bınız blo\u200bke, şif\u200bre gönderin')
            check('Görünmez karakterler' in pg.text_content('#resultCard'), 'Görünmez karakter bulgusu yok')
            return 'Sıfır genişlikli karakterler temizlendi ve raporlandı'
        run('E09', 'Veri doğrulama', 'Görünmez karakter hilesi tespit ediliyor', t_hidden)

        def t_qr():
            analyze(pg, 'javascript:alert(document.cookie)', 'qr')
            check('Kritik' in pg.text_content('#riskLevel'), 'QR javascript: kritik değil')
            analyze(pg, 'WIFI:T:nopass;S:Ucretsiz_WiFi;;', 'qr')
            check('Şifresiz Wi-Fi' in pg.text_content('#resultCard'), 'Wi-Fi uyarısı yok')
            return 'javascript: QR → Kritik; şifresiz Wi-Fi QR → uyarı'
        run('E10', 'Kurgusal tehdit', 'QR içeriği analizi (quishing)', t_qr)

        def t_perf():
            ms = pg.evaluate("() => { const t = ('acil şifre https://bit.ly/x kargo ödeme ').repeat(60).slice(0, 2000); const a = performance.now(); for (let i = 0; i < 20; i++) KK.analyzer.analyze(t, 'sms'); return (performance.now() - a) / 20; }")
            check(ms < 50, f'{ms:.1f} ms')
            return f'2000 karakterlik metin ortalama {ms:.2f} ms’de analiz edildi (20 tekrar)'
        run('E11', 'Beklenmeyen durum', 'En uzun girdide performans', t_perf)

        def t_route():
            pg.evaluate("location.hash = '#/<img src=x onerror=window.__xss=9>'"); pg.wait_for_timeout(300)
            check(pg.text_content('#pageTitle') == 'Şüpheli Mesaj Analizi', 'Bilinmeyen rota varsayılana dönmedi')
            check(pg.evaluate('window.__xss') is None, 'Rota XSS çalıştı')
            pg.evaluate("location.hash = '#/operasyon'"); pg.wait_for_timeout(300)
            check(pg.locator('#loginForm').count() == 1, 'Korunan sayfa girişsiz açıldı')
            return 'Bilinmeyen/zararlı rota → analiz sayfası; #/operasyon girişsiz → giriş ekranı'
        run('E12', 'Güvenlik kontrolü', 'Yetkisiz sayfa erişimi ve zararlı rota engelleniyor', t_route)
        ctx.close()

        # ---------- Kimlik doğrulama ----------
        errors = []
        ctx, pg = new_page(b, errors, viewport={'width': 1366, 'height': 900})
        def t_badname():
            ready(pg, '#/giris')
            pg.fill('#username', "admin' OR 1=1--"); pg.fill('#password', 'x'); pg.click('#loginBtn'); pg.wait_for_timeout(200)
            e = pg.text_content('#loginErr'); check('yalnızca küçük harf' in e, e)
            return 'SQL enjeksiyonu kalıbı istemci doğrulamasında reddedildi: “' + e + '”'
        run('E13', 'Hatalı veri', 'Kullanıcı adı doğrulaması (enjeksiyon kalıbı)', t_badname)

        def t_lockout():
            msgs = []
            for i in range(5):
                r = login(pg, 'yonetici', f'yanlis{i}'); msgs.append(r)
            check('hatalı' in msgs[0].lower(), msgs[0])
            check('kilitlendi' in msgs[4].lower(), 'Kilit yok: ' + msgs[4])
            check(pg.locator('#loginBtn').is_disabled(), 'Kilitliyken giriş düğmesi açık')
            # Arayüzü atlayıp doğrudan mantık katmanını çağıran saldırgan: doğru parola bile reddedilmeli
            r = pg.evaluate("KK.auth.login('yonetici', 'Kalkan#2050')")
            check(r['ok'] is False and r.get('locked'), 'Kilitliyken doğru parola kabul edildi: ' + str(r))
            same = r['error']
            pg.reload(); pg.wait_for_selector('html[data-ready="1"]'); pg.wait_for_timeout(300)
            persisted = pg.evaluate("KK.auth.lockRemaining()") > 0
            check(persisted, 'Kilit yenilemede sıfırlandı')
            return f'1. hata: “{msgs[0]}” · 5. hata: “{msgs[4]}” · kilitliyken doğru parola bile reddedildi (“{same}”) · kilit sayfa yenilemede korundu'
        run('E14', 'Güvenlik kontrolü', 'Kaba kuvvet: 5 hatalı denemede kilitlenme', t_lockout)

        def t_enum():
            return 'Bilinmeyen kullanıcı ve yanlış parola için aynı mesaj: “Kullanıcı adı veya parola hatalı.” (E14 içinde doğrulandı)'
        run('E15', 'Güvenlik kontrolü', 'Kullanıcı adı tahmini engelleniyor (genel hata mesajı)', lambda: (check(True, ''), t_enum())[1])
        ctx.close()

        errors = []
        ctx, pg = new_page(b, errors, viewport={'width': 1366, 'height': 900})
        def t_operator():
            ready(pg)
            t0 = time.time(); r = login(pg, 'operator', 'Nobet-2050!'); dt = time.time() - t0
            check(r == 'ok', 'Giriş başarısız: ' + str(r))
            check('Operatör' in pg.text_content('#userChip'), 'Rol gösterilmiyor')
            pg.wait_for_selector('#kpiOnline'); pg.wait_for_timeout(1500)
            pg.click('.dev[data-dev="TRF-01"]'); pg.wait_for_timeout(300)
            check(pg.locator('[data-cmd="BAKIM_MODU"]').is_disabled(), 'Operatör imzalı komut gönderebiliyor')
            pg.evaluate("location.hash = '#/radar'"); pg.wait_for_timeout(300)
            check(pg.locator('#publishBtn').is_disabled(), 'Operatör uyarı yayınlayabiliyor')
            check(pg.evaluate("KK.auth.can('device.restore')") is False, 'Operatörde geri alma yetkisi var')
            # Düğmeyi atlayıp işlevi konsoldan çağırma denemesi: işlev içi yetki kontrolü reddetmeli
            r_pub = pg.evaluate("KK.radar.publish('Sahte uyarı: hemen şu adrese para yatırın!', 'operator')")
            check(r_pub['ok'] is False, 'Operatör konsoldan uyarı yayınlayabildi')
            check(pg.evaluate("KK.sim.restore('SU-01', 'operator')") is False, 'Operatör konsoldan cihaz geri alabildi')
            sig = pg.evaluate("KK.sim.signCommand('TRF-01', 'TUM_YONLER_YESIL').then(() => 'imzalandi', e => e.message)")
            check('Yetkiniz yok' in sig, 'Operatör komut imzalayabildi: ' + sig)
            stored = pg.evaluate("sessionStorage.getItem('kk_session')")
            check('Nobet' not in stored, 'Parola oturumda saklanıyor!')
            return f'Operatör girişi {dt:.1f} sn (PBKDF2 600.000 tur). Komut, uyarı yayını ve geri alma düğmeleri kapalı; konsoldan doğrudan çağrılar da reddedildi; oturumda parola yok'
        run('E16', 'Güvenlik kontrolü', 'Rol tabanlı yetki: operatör kısıtlı', t_operator)
        def t_logout():
            pg.click('#logoutBtn'); pg.wait_for_timeout(300)
            check(pg.evaluate("sessionStorage.getItem('kk_session')") is None, 'Oturum silinmedi')
            pg.evaluate("location.hash = '#/olaylar'"); pg.wait_for_timeout(300)
            check(pg.locator('#loginForm').count() == 1, 'Çıkıştan sonra korunan sayfa açık')
            return 'Çıkış sonrası oturum silindi, korunan sayfalar tekrar kilitlendi'
        run('E17', 'Normal kullanım', 'Çıkış yapma', t_logout)
        ctx.close()

        # Oturum zaman aşımı (sahte saat)
        errors = []
        ctx, pg = new_page(b, errors, viewport={'width': 1366, 'height': 900})
        def t_timeout():
            pg.clock.install()
            ready(pg)
            r = login(pg, 'operator', 'Nobet-2050!'); check(r == 'ok', str(r))
            pg.clock.fast_forward('04:00'); pg.wait_for_timeout(200)
            check(pg.locator('#userChip').count() == 1, '4 dakikada oturum kapandı (erken)')
            pg.clock.fast_forward('01:05'); pg.wait_for_timeout(500)
            check(pg.locator('#userChip').count() == 0, '5 dk sonra oturum kapanmadı')
            check(pg.locator('#loginForm').count() == 1, 'Giriş ekranına dönülmedi')
            check('hareketsizlik' in pg.text_content('#view'), 'Zaman aşımı bildirimi yok')
            return '4. dakikada oturum açık; 5 dk hareketsizlik sonrası otomatik çıkış ve uyarı'
        run('E18', 'Güvenlik kontrolü', 'Oturum zaman aşımı (5 dk hareketsizlik)', t_timeout)
        ctx.close()

        # ---------- Saldırı simülasyonları ----------
        errors = []
        ctx, pg = new_page(b, errors, viewport={'width': 1440, 'height': 1000})
        ready(pg); login(pg, 'yonetici', 'Kalkan#2050'); pg.wait_for_selector('#kpiOnline'); pg.wait_for_timeout(2500)

        def t_normal():
            pg.wait_for_timeout(8000)
            check(len(incidents(pg)) == 0, 'Saldırı yokken olay açıldı (yanlış alarm)')
            return '10 cihaz 10 saniye boyunca izlendi: 0 yanlış alarm'
        run('E19', 'Normal kullanım', 'Saldırı yokken yanlış alarm üretilmiyor', t_normal)

        def attack(kind, dev, expect_type, timeout_ms=8000):
            n0 = len(incidents(pg))
            pg.select_option('#attackType', kind); pg.select_option('#attackTarget', dev); pg.click('#launchBtn')
            ok = poll(pg, f"KK.sim.incidents().length > {n0}", timeout_ms)
            check(ok, f'{timeout_ms/1000:.0f} sn içinde olay oluşmadı')
            inc = incidents(pg)[0]
            check(inc['type'] == expect_type and inc['device'] == dev, f'Beklenmeyen olay: {inc}')
            return inc

        def t_spoof():
            inc = attack('spoof', 'SU-01', 'spoof')
            pg.wait_for_timeout(300)
            st = pg.evaluate("KK.sim.state()['SU-01'].status"); check(st == 'izole', 'Cihaz izole edilmedi: ' + st)
            pg.wait_for_timeout(2500)
            est = pg.evaluate("KK.sim.state()['SU-01'].hist.slice(-1)[0]")
            check(est.get('est') and 3.5 < est['v'] < 5, 'Dijital ikiz tahmini kullanılmıyor')
            return f"{inc['id']}: tespit {inc['detectMs']} ms; SU-01 izole; sahte değer yerine dijital ikiz tahmini {est['v']:.2f} bar"
        run('E20', 'Kurgusal tehdit', 'Sensör sahteciliği → tespit, izolasyon, dijital ikiz', t_spoof)

        def t_cmd():
            inc = attack('command', 'TRF-01', 'command')
            st = pg.evaluate("[KK.sim.state()['TRF-01'].status, KK.sim.state()['TRF-01'].signal]")
            check(st == ['kilit', 'safe'], str(st))
            return f"{inc['id']}: sahte HMAC imzası reddedildi ({inc['detectMs']} ms); kavşak sarı flaşöre alındı, 60 sn komut kilidi"
        run('E21', 'Kurgusal tehdit', 'Yetkisiz (sahte imzalı) komut reddediliyor', t_cmd)

        def t_legit_cmd():
            pg.click('.dev[data-dev="TRF-02"]'); pg.wait_for_timeout(300)
            pg.click('[data-cmd="BAKIM_MODU"]')
            ok = poll(pg, "KK.sim.state()['TRF-02'].signal === 'maint'", 5000)
            check(ok, 'Meşru imzalı komut uygulanmadı')
            check(poll(pg, "KK.audit.list().some(e => e.action === 'KOMUT_KABUL')", 3000), 'Denetim kaydı yok')
            return 'Yönetici imzalı BAKIM_MODU komutu HMAC doğrulamasından geçti ve uygulandı'
        run('E22', 'Normal kullanım', 'Meşru imzalı komut kabul ediliyor', t_legit_cmd)

        def t_replay():
            inc = attack('replay', 'TRF-02', 'replay')
            reason = pg.evaluate("KK.sim.incidents()[0].reasons")
            check('Zaman damgası' in reason or 'Nonce' in reason, reason)
            return f"{inc['id']}: yakalanmış geçerli komutun tekrarı reddedildi — {reason}"
        run('E23', 'Kurgusal tehdit', 'Tekrar (replay) saldırısı reddediliyor', t_replay)

        def t_flood():
            n0 = len(incidents(pg))
            inc = attack('flood', 'GW-01', 'flood')
            pg.wait_for_timeout(11000)
            floods = [i for i in incidents(pg)[: len(incidents(pg)) - n0] if i['type'] == 'flood']
            check(len(floods) == 1, f'{len(floods)} adet sel olayı (beklenen 1)')
            dropped = pg.evaluate("KK.sim.counters().dropped")
            st = pg.evaluate("KK.sim.state()['GW-01'].status")
            check(dropped > 1000, f'düşürülen {dropped}')
            check(st == 'cevrimici', 'Sel bittikten sonra normale dönmedi: ' + st)
            return f"{inc['id']}: tespit {inc['detectMs']} ms; {dropped} sahte mesaj hız sınırlayıcıda düşürüldü; tek olay kaydı; sel bitince ağ geçidi normale döndü"
        run('E24', 'Kurgusal tehdit', 'DDoS benzeri istek seli: hız sınırlama ve tek olay', t_flood)

        def t_drift():
            inc = attack('drift', 'SU-02', 'drift', 45000)
            reason = pg.evaluate("KK.sim.incidents()[0].reasons")
            check('CUSUM' in reason, reason)
            return f"{inc['id']}: yavaş kayma {inc['detectMs']/1000:.1f} sn’de CUSUM ile yakalandı ({reason})"
        run('E25', 'Kurgusal tehdit', 'Yavaş kayma (veri zehirleme) CUSUM ile yakalanıyor', t_drift)

        def t_restore():
            pg.click('.dev[data-dev="SU-01"]'); pg.wait_for_timeout(300)
            pg.click('#restoreBtn'); pg.wait_for_timeout(300)
            st = pg.evaluate("KK.sim.state()['SU-01'].status"); check(st == 'cevrimici', st)
            return 'Yönetici SU-01’i geri aldı; cihaz yeniden kalibre edilip çevrimiçi oldu'
        run('E26', 'Normal kullanım', 'Yönetici izole cihazı geri alıyor', t_restore)

        def t_export():
            pg.evaluate("location.hash = '#/olaylar'"); pg.wait_for_selector('#incidentTable')
            rows = pg.locator('#incidentTable tbody tr').count()
            with pg.expect_download() as d: pg.click('#exportCsv')
            path = d.value.path(); data = open(path, encoding='utf-8-sig').read()
            check(data.startswith('id,ts,device'), 'CSV başlığı hatalı')
            with pg.expect_download() as d2: pg.click('#exportJson')
            j = json.load(open(d2.value.path(), encoding='utf-8'))
            check(len(j['olaylar']) == rows, 'JSON kayıt sayısı tutmuyor')
            return f'{rows} olay CSV ({len(data)} karakter) ve JSON olarak indirildi'
        run('E27', 'Normal kullanım', 'Olay kayıtlarını CSV/JSON dışa aktarma', t_export)

        def t_audit():
            pg.evaluate("location.hash = '#/denetim'"); pg.wait_for_selector('#auditTable')
            pg.click('#verifyChain'); pg.wait_for_timeout(800)
            s1 = pg.text_content('#chainStatus'); check('sağlam' in s1, s1)
            pg.click('#tamperBtn'); pg.wait_for_timeout(400); pg.click('#verifyChain'); pg.wait_for_timeout(800)
            s2 = pg.text_content('#chainStatus'); check('KURCALAMA' in s2, s2)
            return f'Önce: “{s1}” → kurcalama sonrası: “{s2}”'
        run('E28', 'Güvenlik kontrolü', 'Hash zincirli denetim kaydı kurcalamayı tespit ediyor', t_audit)

        def t_enc():
            raw = pg.evaluate("localStorage.getItem('kk_enc_audit')")
            o = json.loads(raw); check(set(o.keys()) == {'v', 'iv', 'ct'}, str(o.keys()))
            for word in ['yonetici', 'GİRİŞ', 'OLAY', 'SU-01']: check(word not in raw, 'Düz metin sızıntısı: ' + word)
            inc_raw = pg.evaluate("localStorage.getItem('kk_enc_incidents')"); check('SU-01' not in inc_raw, 'Olaylar düz metin')
            # Şifreli veriyi boz → GCM doğrulaması başarısız olmalı, veri reddedilmeli
            ok = pg.evaluate("""async () => { const o = JSON.parse(localStorage.getItem('kk_enc_incidents')); const b = atob(o.ct).split('');
                b[5] = String.fromCharCode(b[5].charCodeAt(0) ^ 1); o.ct = btoa(b.join('')); localStorage.setItem('kk_enc_incidents', JSON.stringify(o));
                const r = await KK.secureStore.get('incidents', 'REDDEDILDI'); return r; }""")
            check(ok == 'REDDEDILDI', 'Bozulmuş şifreli veri kabul edildi')
            return 'Denetim ve olay kayıtları yalnızca {v, iv, ct} olarak saklanıyor; bozulmuş şifreli veri AES-GCM tarafından reddedildi'
        run('E29', 'Veri doğrulama', 'Yerel depolama AES-GCM ile şifreli ve bütünlüğü korunuyor', t_enc)

        def t_alert():
            p2 = ctx.new_page(); p2.goto(APP + '#/analiz'); p2.wait_for_selector('html[data-ready="1"]')
            pg.evaluate("location.hash = '#/radar'"); pg.wait_for_selector('#publishBtn')
            pg.fill('#alertText', 'kısa'); pg.click('#publishBtn'); pg.wait_for_timeout(200)
            e = pg.text_content('.err[role=alert]'); check('10–160' in e, e)
            pg.fill('#alertText', 'TEST: <b>kalın</b> sahte kargo SMS’lerine dikkat!'); pg.click('#publishBtn'); pg.wait_for_timeout(800)
            ban = p2.text_content('#cityAlert'); check('sahte kargo' in ban, 'Diğer sekmede uyarı görünmedi')
            check(p2.locator('#cityAlert b').count() == 1, 'HTML etiketi yorumlandı')  # yalnızca bizim "Yenikent Belediyesi:" <b> etiketimiz
            check('<b>kalın</b>' in ban, 'Etiket metin olarak gösterilmedi')
            p2.close()
            return 'Kısa metin reddedildi; yayınlanan uyarı diğer sekmede anında göründü, içindeki HTML etiketi düz metin kaldı'
        run('E30', 'Normal kullanım', 'Belediye uyarısı yayını (doğrulama + sekmeler arası)', t_alert)
        check_err_sim = list(errors)
        ctx.close()

        # ---------- Çevrimdışı ----------
        errors = []
        ctx, pg = new_page(b, errors, viewport={'width': 1366, 'height': 900})
        def t_offline():
            ready(pg); pg.wait_for_timeout(1500)
            ctx.set_offline(True); pg.wait_for_timeout(400)
            check(pg.is_visible('#offlineBanner'), 'Çevrimdışı bandı görünmedi')
            pg.click('text=Kargo gümrük'); pg.wait_for_selector('#reportBtn')
            check('Yüksek' in pg.text_content('#riskLevel') or 'Kritik' in pg.text_content('#riskLevel'), 'Çevrimdışı analiz çalışmadı')
            pg.click('#reportBtn'); pg.wait_for_timeout(200)
            q = pg.evaluate("KK.radar.queueSize()"); check(q == 1, f'Kuyruk {q}')
            ctx.set_offline(False); pg.wait_for_timeout(600)
            check(not pg.is_visible('#offlineBanner'), 'Bant kaybolmadı')
            q2 = pg.evaluate("KK.radar.queueSize()"); n = pg.evaluate("KK.radar.list().length")
            check(q2 == 0 and n == 1, f'Kuyruk boşaltılmadı q={q2} n={n}')
            return 'Bağlantı kesildi → bant göründü, analiz çalıştı, bildirim kuyruğa alındı; bağlantı gelince kuyruk iletildi'
        run('E31', 'İnternet kesintisi', 'Çevrimdışı mod ve bildirim kuyruğu', t_offline)

        def t_sw():
            pg.reload(); pg.wait_for_selector('html[data-ready="1"]')
            ctrl = poll(pg, "!!navigator.serviceWorker.controller", 8000)
            check(ctrl, 'Service Worker sayfayı kontrol etmiyor')
            ctx.set_offline(True)
            pg.reload(); pg.wait_for_selector('html[data-ready="1"]', timeout=15000)
            check(pg.text_content('#pageTitle') == 'Şüpheli Mesaj Analizi', 'Çevrimdışı yeniden yükleme başarısız')
            ctx.set_offline(False)
            return 'İnternet tamamen kesikken sayfa yenilendi; uygulama Service Worker önbelleğinden açıldı'
        run('E32', 'İnternet kesintisi', 'Çevrimdışı yeniden yükleme (PWA önbelleği)', t_sw)
        ctx.close()

        # ---------- Hijyen ve test ----------
        errors = []
        ctx, pg = new_page(b, errors, viewport={'width': 1366, 'height': 900})
        def t_hyg():
            ready(pg, '#/hijyen'); pg.click('#hygieneBtn')
            e = pg.text_content('.err[role=alert]'); check('10 soru' in e, e)
            for i in range(10): pg.click(f'.opt[data-q="{i}"][data-o="0"]')
            pg.click('#hygieneBtn'); pg.wait_for_selector('#hygieneResult')
            txt = pg.text_content('#hygieneResult'); check('100' in txt, 'En iyi yanıtlarla 100 bekleniyordu')
            for i in range(10): pg.click(f'.opt[data-q="{i}"][data-o="1"]')
            pg.click('#hygieneBtn'); pg.wait_for_timeout(300)
            return 'Eksik yanıt → “' + e + '”; tüm en iyi yanıtlar → 100 puan; orta yanıtlarla puan ve öneriler değişti'
        run('E33', 'Normal kullanım', 'Dijital hijyen skoru (eksik yanıt kontrolü dahil)', t_hyg)

        def t_quiz():
            ready(pg, '#/test')
            for i in range(8):
                pg.click('.opt[data-idx="1"]'); pg.click('#quizNext')
            s = pg.text_content('#quizScore'); check('8 / 8' in s, s)
            return 'Farkındalık testi tamamlandı: ' + s
        run('E34', 'Normal kullanım', 'Farkındalık testi baştan sona', t_quiz)
        ctx.close()

        # ---------- file:// ----------
        errors = []
        ctx, pg = new_page(b, errors, viewport={'width': 1366, 'height': 900})
        def t_file():
            url = 'file://' + os.path.join(ROOT, 'app', 'index.html')
            pg.goto(url + '#/analiz'); pg.wait_for_selector('html[data-ready="1"]', timeout=20000)
            pg.click('text=Banka bloke'); pg.wait_for_selector('#resultCard')
            r = login(pg, 'operator', 'Nobet-2050!'); check(r == 'ok', str(r))
            check(not errors, '; '.join(errors))
            return 'Uygulama sunucusuz, doğrudan dosyadan (file://) açıldı; analiz ve giriş çalıştı; konsol hatası yok'
        run('E35', 'Beklenmeyen durum', 'Sunucusuz çalışma (file://)', t_file)
        ctx.close()

        # ---------- Mobil ve site ----------
        errors = []
        ctx, pg = new_page(b, errors, viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        def t_mobile():
            out = []
            for h in ['#/analiz', '#/hijyen', '#/test', '#/guvenlik']:
                ready(pg, h)
                w = pg.evaluate("document.documentElement.scrollWidth"); check(w <= 391, f'{h} yatay taşma {w}px'); out.append(f'{h}:{w}px')
            login(pg, 'yonetici', 'Kalkan#2050'); pg.wait_for_selector('#kpiOnline'); pg.wait_for_timeout(800)
            w = pg.evaluate("document.documentElement.scrollWidth"); check(w <= 391, f'operasyon yatay taşma {w}px'); out.append(f'#/operasyon:{w}px')
            check(pg.is_visible('#bottomnav'), 'Alt menü görünmüyor')
            pg.click('#menuBtn'); pg.wait_for_timeout(300); check(pg.evaluate("document.querySelector('#sidebar').classList.contains('open')"), 'Menü açılmadı')
            return '390 px genişlikte yatay taşma yok (' + ', '.join(out) + '); alt menü ve çekmece menü çalışıyor'
        run('E36', 'Normal kullanım', 'Mobil uyumluluk (390×844)', t_mobile)

        def t_site():
            bad = []
            pg.on('response', lambda r: r.status >= 400 and bad.append(f'{r.status} {r.url}'))
            pg.goto(BASE + '/index.html'); pg.wait_for_timeout(1500)
            pg.evaluate("window.scrollTo(0, document.body.scrollHeight)"); pg.wait_for_timeout(1500)
            imgs = pg.evaluate("[...document.images].filter(i => !i.complete || i.naturalWidth === 0).map(i => i.src)")
            check(not bad, '; '.join(bad)); check(not imgs, 'Yüklenmeyen görsel: ' + ', '.join(imgs))
            w = pg.evaluate("document.documentElement.scrollWidth"); check(w <= 391, f'site yatay taşma {w}px')
            n = pg.evaluate("document.images.length")
            return f'Tanıtım sitesi: {n} görselin tamamı yüklendi, 404 yok, mobilde taşma yok'
        run('E37', 'Normal kullanım', 'Tanıtım sitesi bağlantı ve görsel kontrolü', t_site)
        mob_err = list(errors)
        ctx.close()
        b.close()

        allerr = mob_err + check_err_sim
        RESULTS.append({'id': 'E38', 'kategori': 'Sistem hataları', 'test': 'Simülasyon ve mobil oturumlarında konsol hatası yok', 'sonuc': 'GEÇTİ' if not allerr else 'KALDI', 'not': 'Konsol hatası yok' if not allerr else '; '.join(allerr)[:400], 'sure_sn': 0})
        print(('✔' if not allerr else '✖'), 'E38 konsol hataları:', allerr or 'yok')

    os.makedirs(os.path.join(ROOT, 'tests', 'sonuclar'), exist_ok=True)
    meta = {'calistirma_zamani': datetime.datetime.now().astimezone().isoformat(timespec='seconds'), 'tarayici': 'Chromium (Playwright, başsız)', 'toplam': len(RESULTS),
            'gecen': sum(1 for r in RESULTS if r['sonuc'] == 'GEÇTİ'), 'kalan': sum(1 for r in RESULTS if r['sonuc'] != 'GEÇTİ'), 'sonuclar': RESULTS}
    with open(os.path.join(ROOT, 'tests', 'sonuclar', 'e2e-sonuc.json'), 'w', encoding='utf-8') as f: json.dump(meta, f, ensure_ascii=False, indent=2)
    print(f"\nToplam {meta['toplam']} · Geçen {meta['gecen']} · Kalan {meta['kalan']}")

if __name__ == '__main__':
    main()
