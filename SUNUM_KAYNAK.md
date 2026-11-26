# 🎤 KalkanKent — NotebookLM Sunum Kaynağı (5 dakika)

> **Nasıl kullanılır?** NotebookLM’de yeni bir not defteri açın; kaynak olarak bu dosyayı, `README.md`, `SECURITY.md`, `TESTS.md`, `PROMPTS.md` dosyalarını ve `screenshots/` klasöründeki görselleri ekleyin. Ardından şu istemi verin:
> *“Bu kaynaklardan, belediye yönetimine ve jüriye 5 dakikada sunulacak 9 slaytlık profesyonel bir Türkçe sunum hazırla. SUNUM_KAYNAK.md’deki slayt sırasını ve başlıkları birebir kullan; her slaytta en fazla 4 madde olsun; ölçüm ve test sayılarını yalnızca TESTS.md’den al, yeni sayı uydurma.”*
> NotebookLM’nin çıktısını mutlaka kontrol edin: sayılar TESTS.md ile aynı mı, uydurma bir özellik eklenmiş mi?

**Renkler (slayt teması):** arka plan #07111F, kart #0E1C30, vurgu Kalkan Turkuazı #19D3C5, uyarı Amberi #FFB020, tehdit Kırmızısı #FF4D5E, metin #EAF2FF. **Yazı tipi:** Space Grotesk (başlık), Inter (metin).
**Süre planı:** toplam 5:00 — her slaydın yanında hedef süre var. Konuşmacılar: **Ü1** = Takım Üyesi 1 (Yusuf), **Ü2** = Takım Üyesi 2.

---

## Slayt 1 — KalkanKent: Şehrin görünmez kalkanı. *(0:00–0:20 · Ü1)*
**Kapsadığı başlık:** 1. Proje adı, logo ve slogan
**Görsel:** `assets/brand/logo-yatay.png` ortada, altında slogan.
- **KalkanKent** = *Kalkan* + *Kent*: şehri saran, fark edilmeden çalışan koruma
- Takım Kalkan · 2050: Güvenli ve Akıllı Şehirler
**Konuşmacı notu:** “Merhaba, biz Takım Kalkan. KalkanKent, kurgusal Yenikent şehri için tasarladığımız; hem vatandaşı hem belediyeyi siber saldırılara karşı koruyan bir kalkan. Neden ‘görünmez’? Çünkü iyi güvenlik vatandaşı yormaz: mesajını cihazında inceler, sensörleri arka planda izler, saldırıda insan beklemeden devreye girer.”

## Slayt 2 — Problem: Şehir akıllandıkça saldırı yüzeyi büyüyor *(0:20–0:55 · Ü1)*
**Kapsadığı başlıklar:** 2. Şehir problemi · 3. Vatandaşlara etkisi
- **Vatandaş:** sahte e-Devlet iadesi, kargo gümrük ücreti, “hesabınız bloke” SMS’leri; otoparka yapıştırılmış sahte QR kodlar
- **Belediye:** trafik ışığı, su basıncı, enerji sensörlerine sahte veri; yetkisiz komut; istek seli (DDoS)
- **Etkisi:** para ve kimlik kaybı, kavşakta kaza riski, su kesintisi; en önemlisi **dijital hizmetlere güvenin kaybı**
**Konuşmacı notu:** “Dolandırıcılar artık bankaların, kargo firmalarının, devletin adını kullanıyor. Aynı anda şehrin kendisi de bilgisayarlaştı: bir trafik ışığına sahte veri göndermek, gerçek bir kavşağı etkileyebilir. Bu iki problem genelde ayrı ayrı çözülüyor; biz birleştirdik.”
*(Not: Gerçek istatistik vermek isterseniz kaynağını slayta yazın; kaynağı olmayan sayı kullanmayın.)*

## Slayt 3 — Kimin için? *(0:55–1:10 · Ü2)*
**Kapsadığı başlık:** 4. Hedef kullanıcı kitlesi
- **Vatandaşlar**, özellikle yaşlılar ve dijital okuryazarlığı düşük olanlar → şüpheli mesaj analizi, hijyen skoru, test
- **Belediye operasyon personeli** (Operatör) → canlı izleme, olay kayıtları
- **Belediye bilgi güvenliği yöneticisi** (Yönetici) → müdahale, uyarı yayını, denetim kaydı
**Konuşmacı notu:** “İki farklı kullanıcımız var ve aynı uygulamada iki ayrı deneyim sunuyoruz. Vatandaş giriş yapmadan kullanır; belediye personeli rolüne göre yetki alır.”

## Slayt 4 — Çözüm: İki yüz, tek döngü *(1:10–1:50 · Ü2)*
**Kapsadığı başlıklar:** 5. Yenilikçi çözüm · 6. Çalışma mantığı
**Görsel:** `screenshots/masaustu-01-mesaj-analizi.png` + `screenshots/masaustu-04-radar.png`
- **Vatandaş Kalkanı:** SMS/e-posta/bağlantı/QR yapıştır → 0–100 risk puanı, **her puanın nedeni** ve ne yapmalı önerisi
- **Kent Operasyon Merkezi:** 10 simüle IoT cihazı, anomali tespiti, saldırı simülatörü, otomatik müdahale
- **Dolandırıcılık Radarı (özgün fikir):** vatandaş isterse *yalnızca* kategori + mahalle + saat paylaşır → belediye kampanyayı görür → tüm şehre uyarı yayınlar
- **Güvenlik Şeffaflığı ekranı:** uygulamanın kendi güvenlik önlemlerini canlı test eder
**Konuşmacı notu:** “Farkımız döngü: vatandaş bir sahte SMS’i analiz ettiğinde, mesajın kendisi hiçbir yere gitmez; isterse yalnızca ‘kargo dolandırıcılığı, Merkez Mahallesi, saat 14’ bilgisi paylaşılır. Belediye aynı mahallede artış görünce uyarı yayınlar. Analiz tamamen cihazda yapılır, yapay zekâ kara kutusu değil, açıklanabilir 36 kural.”

## Slayt 5 — Mimari ve teknolojiler *(1:50–2:20 · Ü1)*
**Kapsadığı başlık:** 7. Yazılım mimarisi ve teknolojiler
- Saf **HTML + CSS + JavaScript**, derleme yok, harici kütüphane yok → GitHub Pages’te ve çevrimdışı çalışır (PWA, Service Worker)
- Modüller: `analyzer.js` (kurallar) · `detector.js` (anomali) · `auth.js` (giriş) · `core.js` (kripto, denetim kaydı) · `ops.js` (simülasyon)
- Güvenlik: tarayıcının yerleşik **Web Crypto API**’si (PBKDF2, SHA-256, HMAC, AES-GCM)
- Testler: Node.js test aracı (birim) + Playwright/Chromium (uçtan uca)
**Konuşmacı notu:** “Bağımlılık yok demek, tedarik zinciri saldırısı riskinin de çok düşük olması demek. Her şey tarayıcının kendi kriptografi altyapısıyla yapılıyor.”

## Slayt 6 — Tehditler ve önlemler *(2:20–3:20 · Ü2)*
**Kapsadığı başlıklar:** 8. Siber tehditler · 9. Güvenlik önlemleri
**Görsel:** `screenshots/masaustu-08-saldiri-simulatoru-ve-mudahale.png`
| Tehdit | Önlem (uygulamada çalışıyor) |
|---|---|
| Oltalama, homoglif adres, sahte QR | 36 kurallı analizör, punycode gösterimi, Levenshtein benzerliği |
| Sahte sensör verisi, yavaş kayma | Aralık + z-skoru + değişim hızı + CUSUM; anomali referansa girmez |
| Yetkisiz komut / tekrar saldırısı | HMAC-SHA256 imza, tek kullanımlık nonce, 30 sn zaman penceresi |
| İstek seli (DDoS) | Hız sınırlayıcı (80 mesaj/sn) |
| Kaba kuvvet ile parola deneme | PBKDF2 600.000 tur, 5 hatada artan kilit, genel hata mesajı |
| XSS, kayıt kurcalama, veri sızıntısı | CSP + Trusted Types, hash zincirli denetim kaydı, AES-GCM şifreli depo, veri minimizasyonu |
**Konuşmacı notu (canlı demo, 30 sn):** “Şimdi trafik sensörüne sahte veri saldırısı başlatıyorum… Sistem tespit etti, cihazı izole etti ve kavşağı dijital ikizden gelen tahmini veriyle yönetmeye geçti; olay kaydı otomatik açıldı.” *(Demo bozulursa ekran görüntüsünü gösterin.)*

## Slayt 7 — Ekran görüntüleri *(3:20–3:50 · Ü1)*
**Kapsadığı başlık:** 10. Uygulama ekran görüntüleri
**Görseller (4’lü ızgara):** `masaustu-02-operasyon-saldiri.png`, `masaustu-07-homoglif.png`, `masaustu-05-denetim-kurcalama.png`, `mobil-01-analiz.png`
- Masaüstü ve mobil uyumlu · İnternet kesilince çalışmaya devam eder
**Konuşmacı notu:** “Burada denetim kaydını bilerek kurcaladık; zincirin hangi kayıtta bozulduğunu sistem kendisi buluyor.”

## Slayt 8 — Şehre katkısı ve yapay zekâ süreci *(3:50–4:30 · Ü2 + Ü1)*
**Kapsadığı başlıklar:** 11. Şehre katkılar · 12. Yapay zekâ kullanım süreci
- **Katkı:** vatandaş dolandırılmadan önce uyarılır; belediye saldırıyı saniyeler içinde görür ve kritik altyapıyı izole eder; mahalle bazlı kampanyalar erken fark edilir; kişisel veri toplanmaz
- **Yapay zekâ:** kod, tasarım ve testlerde yapay zekâ asistanı (Grok Bot) kullandık; **her çıktıyı ölçtük**
- Yakalanan en büyük hata: ilk anomali ayarı su sensöründe **64.111 yanlış alarm** üretti → düzeltildi → 0
- Toplam 10 hata test ve inceleme ile bulunup düzeltildi (TESTS.md / PROMPTS.md)
**Konuşmacı notu:** “Yapay zekâ ‘bu eşikler uygundur’ dedi; biz ölçtük ve 64 binden fazla yanlış alarm gördük. Bu bize şunu öğretti: yapay zekânın çıktısını ölçmeden kabul etmiyoruz.”

## Slayt 9 — Gelecek ve kapanış *(4:30–5:00 · Ü1)*
**Kapsadığı başlık:** 13. Gelecek geliştirme hedefleri
- Gerçek sunucu tarafı kimlik doğrulama (e-Devlet ile giriş, çok faktörlü doğrulama)
- Gerçek sensörlerle (MQTT + karşılıklı TLS) pilot uygulama
- Radar için diferansiyel gizlilik; operatör bildirimleri için SMS/e-posta
- Belediye çağrı merkezi ve BTK/USOM ihbar entegrasyonu
**Kapanış cümlesi:** “Geleceğin şehirlerini yalnızca teknoloji değil, güvenli teknoloji inşa edecek. KalkanKent: Şehrin görünmez kalkanı. Teşekkürler!”
**Ekran:** QR kod → https://asciyusufkerem721-bot.github.io/KalkanKent/ *(QR’ı Pages yayına alındıktan sonra oluşturup adresin açıldığını kontrol edin)*

---

### Prova kontrol listesi
- [ ] Süre 5:00’ı geçmiyor (kronometreyle 2 prova)
- [ ] Canlı demo için tarayıcıda uygulama açık, `yonetici` ile giriş yapılmış
- [ ] İnternet yoksa: uygulama önceden bir kez açıldıysa çevrimdışı da çalışır; yine de ekran görüntüleri yedekte
- [ ] Her iki üye de her slaydı anlatabiliyor (jüri herkese soru sorabilir)
