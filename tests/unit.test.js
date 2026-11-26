/*
 * KalkanKent — birim testleri (Node.js yerleşik test koşucusu, ek paket gerekmez)
 * Çalıştırma: node --test tests/
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../app/js/analyzer.js');
const D = require('../app/js/detector.js');
const S = require('../app/js/safe.js');

function noise(a) { return (Math.random() + Math.random() + Math.random() - 1.5) * a; }
const ids = (r) => r.findings.map((f) => f.id);

test('U01 Sahte e-Devlet iadesi SMS’i kritik risk alır', () => {
  const r = A.analyze('SAYIN VATANDAŞ, e-Devlet üzerinden 2.450 TL vergi iadeniz onaylandı. Son gün bugün! Hemen başvurun: https://turkiye-gov-tr.iade-sorgu.xyz/basvuru', 'sms');
  assert.ok(r.score >= 75, 'puan ' + r.score); assert.equal(r.level.id, 'kritik');
  assert.ok(ids(r).includes('url_subdomain_trick')); assert.ok(ids(r).includes('combo_phishing'));
});
test('U02 Gerçek belediye duyurusu (resmî alan adı) düşük risk alır', () => {
  const r = A.analyze("Yenikent Belediyesi: 28 Kasım Cumartesi Gül Mahallesi'nde planlı su kesintisi yapılacaktır. Ayrıntılar: https://www.yenikent.bel.tr/duyurular", 'sms');
  assert.equal(r.level.id, 'dusuk'); assert.ok(ids(r).includes('official_domain'));
});
test('U03 Kiril “у” içeren homoglif adres yakalanır ve punycode gösterilir', () => {
  const u = A.analyzeUrl('https://www.turki\u0443e.gov.tr/giris');
  const h = u.findings.find((f) => f.id === 'homoglyph');
  assert.ok(h); assert.match(h.detail, /U\+0443/); assert.match(h.detail, /xn--/);
});
test('U04 Yazım taklidi (z1raatbank) benzer alan adı olarak işaretlenir', () => {
  const u = A.analyzeUrl('https://z1raatbank.com.tr/giris');
  assert.ok(u.findings.some((f) => f.id === 'lookalike'));
});
test('U05 Kısaltılmış bağlantı, IP adresi ve “@” hilesi tespit edilir', () => {
  assert.ok(A.analyzeUrl('bit.ly/abc').findings.some((f) => f.id === 'shortener'));
  assert.ok(A.analyzeUrl('http://185.12.4.9/odeme').findings.some((f) => f.id === 'ip_host'));
  const at = A.analyzeUrl('https://turkiye.gov.tr@kotu-site.xyz/giris');
  assert.ok(at.findings.some((f) => f.id === 'userinfo')); assert.equal(at.host, 'kotu-site.xyz');
});
test('U06 Resmî alan adının alt alan adları resmî sayılır', () => {
  assert.equal(A.analyzeUrl('https://giris.turkiye.gov.tr/').official, 'e-Devlet');
  assert.equal(A.analyzeUrl('https://turkiye.gov.tr.kotu.com/').official, null);
});
test('U07 QR: javascript: şeması kritik, şifresiz Wi-Fi uyarı verir', () => {
  assert.equal(A.analyze('javascript:alert(1)', 'qr').level.id, 'kritik');
  assert.ok(ids(A.analyze('WIFI:T:nopass;S:Ucretsiz_WiFi;;', 'qr')).includes('qr_wifi_open'));
});
test('U08 E-posta: gönderen ve yanıt adresi farklı alan adındaysa işaretlenir', () => {
  const r = A.analyze('Kimden: destek@garantibbva.com.tr\nYanıtla: destek@ornek-posta.com\nKart bilgilerinizi güncelleyin', 'eposta');
  assert.ok(ids(r).includes('reply_mismatch'));
});
test('U09 Boş, çok kısa ve 2000 karakteri aşan girdiler reddedilir', () => {
  assert.equal(A.analyze('', 'sms').ok, false);
  assert.equal(A.analyze('   \n ', 'sms').ok, false);
  assert.equal(A.analyze('ab', 'sms').ok, false);
  assert.equal(A.analyze('a'.repeat(2001), 'sms').ok, false);
  assert.equal(A.analyze('a'.repeat(2000), 'sms').ok, true);
  assert.equal(A.analyze(12345, 'sms').ok, false);
});
test('U10 Görünmez (sıfır genişlikli) karakterler temizlenir ve raporlanır', () => {
  const r = A.analyze('ha\u200Bcil şi\u200Bfre gön\u200Bder', 'sms');
  assert.ok(ids(r).includes('hidden_chars'));
  assert.ok(!r.text.includes('\u200B'));
});
test('U11 XSS yükü analiz edilir ama metin olduğu gibi döner (yorumlanmaz)', () => {
  const p = '<img src=x onerror=alert(1)><script>alert(2)</script>';
  const r = A.analyze(p, 'sms');
  assert.equal(r.ok, true); assert.equal(r.text, p);
});
test('U12 Türkçe normalizasyon uzunluğu korur (vurgulama indeksleri için)', () => {
  const t = 'İŞLEM ŞİFRE Ğ ÇÖÜ ı';
  assert.equal(A.normalize(t).length, t.length);
  assert.equal(A.normalize('ŞİFRE'), 'sifre');
});
test('U13 En fazla 20 bağlantı incelenir (DoS önlemi)', () => {
  const many = Array.from({ length: 60 }, (_, i) => 'https://a' + i + '.xyz').join(' ');
  assert.ok(A.extractUrls(many).length <= 20);
});
test('U14 2000 karakterlik metnin analizi 50 ms altında', () => {
  const t = ('acil şifre https://bit.ly/x kargo ödeme ').repeat(50).slice(0, 2000);
  const t0 = process.hrtime.bigint(); A.analyze(t, 'sms'); const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  assert.ok(ms < 50, ms + ' ms');
});
test('U15 Dedektör: 30 simüle saatte normal gürültüde hiç yanlış alarm yok', () => {
  let fa = 0;
  for (let run = 0; run < 30; run++) {
    const d = new D.AnomalyDetector({ min: 0, max: 10, maxDelta: 0.6, minStd: 0.05, zMax: 4.5, window: 30, cusum: { k: 0.5, h: 10, sdFloor: 0.08 } });
    for (let i = 0; i < 3600; i++) if (d.check(4.2 + noise(0.08)).anomaly) fa++;
  }
  assert.equal(fa, 0);
});
test('U16 Dedektör: ani düşüş (sahte veri) z-skoru ve değişim hızıyla yakalanır', () => {
  const d = new D.AnomalyDetector({ min: 0, max: 10, maxDelta: 0.6, minStd: 0.05 });
  for (let i = 0; i < 40; i++) d.check(4.2 + noise(0.08));
  const r = d.check(0.6);
  assert.ok(r.anomaly); assert.ok(r.reasons.some((x) => x.type === 'zscore')); assert.ok(r.reasons.some((x) => x.type === 'rate'));
});
test('U17 Dedektör: fiziksel aralık dışı ve NaN değer reddedilir', () => {
  const d = new D.AnomalyDetector({ min: 0, max: 10 });
  assert.ok(d.check(42).reasons.some((x) => x.type === 'range'));
  assert.ok(d.check(NaN).anomaly);
});
test('U18 Dedektör: yavaş kaymayı z-skoru kaçırır, CUSUM yakalar', () => {
  const cfg = { min: 0, max: 10, maxDelta: 0.6, minStd: 0.05, zMax: 4.5, window: 30, cusum: { k: 0.5, h: 10, sdFloor: 0.08 } };
  const d = new D.AnomalyDetector(cfg);
  for (let i = 0; i < 60; i++) d.check(4.2 + noise(0.08));
  let found = null;
  for (let i = 1; i <= 120 && !found; i++) { const r = d.check(4.2 + i * 0.015 + noise(0.08)); if (r.anomaly) found = r; }
  assert.ok(found); assert.ok(found.reasons.some((x) => x.type === 'drift'));
});
test('U19 Dedektör: anomali değerleri referans pencereye eklenmez (zehirleme önlemi)', () => {
  const d = new D.AnomalyDetector({ min: 0, max: 10, maxDelta: 0.6, minStd: 0.05 });
  for (let i = 0; i < 30; i++) d.check(4.2);
  const before = d.stats.mean();
  for (let i = 0; i < 10; i++) d.check(0.5);
  assert.equal(d.stats.mean(), before);
});
test('U20 Hız sınırlayıcı: pencere içinde sınır aşılınca reddeder, pencere geçince sıfırlanır', () => {
  const rl = new D.RateLimiter(80, 1000);
  let denied = 0; for (let i = 0; i < 200; i++) if (!rl.hit(1000).allowed) denied++;
  assert.equal(denied, 120);
  assert.equal(rl.hit(2501).allowed, true);
});
test('U21 CSV enjeksiyonu: = + - @ ile başlayan hücreler etkisizleştirilir', () => {
  assert.equal(S.csvCell('=HYPERLINK("http://x")'), '"\'=HYPERLINK(""http://x"")"');
  assert.equal(S.csvCell('+90'), "'+90"); assert.equal(S.csvCell('@SUM(A1)'), "'@SUM(A1)"); assert.equal(S.csvCell('-1'), "'-1");
  assert.equal(S.csvCell('normal'), 'normal');
  const csv = S.toCsv([{ a: '=1+1', b: 'x,y' }], ['a', 'b']);
  assert.ok(csv.startsWith('\uFEFF')); assert.ok(csv.includes("'=1+1")); assert.ok(csv.includes('"x,y"'));
});
test('U22 Kullanıcı adı beyaz listesi SQL/komut enjeksiyonu kalıplarını reddeder', () => {
  assert.equal(S.isValidUsername('operator'), true);
  for (const bad of ["admin' OR 1=1--", '<script>', 'a', 'x'.repeat(33), 'Yönetici', 'ad min', '../etc']) assert.equal(S.isValidUsername(bad), false, bad);
});
test('U23 Radar zamanı saate yuvarlanır (veri minimizasyonu)', () => {
  const iso = S.roundToHour(Date.UTC(2050, 0, 1, 10, 37, 12));
  assert.match(iso, /:00:00\.000Z$/);
});
test('U24 cleanText kontrol karakterlerini temizler ve uzunluğu sınırlar', () => {
  assert.equal(S.cleanText('a\u0000b\u200Bc   d', 160), 'abc d');
  assert.equal(S.cleanText('x'.repeat(500), 160).length, 160);
  assert.equal(S.cleanText(null, 10), '');
});
