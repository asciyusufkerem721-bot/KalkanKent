<p align="center">
  <img src="assets/brand/logo-yatay.png" alt="KalkanKent — Şehrin görünmez kalkanı" width="560">
</p>

<h3 align="center">Şehrin görünmez kalkanı.</h3>

<p align="center">
  Vatandaşı dijital dolandırıcılıktan, şehrin IoT altyapısını siber saldırılardan koruyan<br>
  açıklanabilir ve gizlilik odaklı akıllı şehir güvenlik platformu.
</p>

<p align="center">
  <a href="https://asciyusufkerem721-bot.github.io/KalkanKent/"><b>🌐 Tanıtım sitesi</b></a> ·
  <a href="https://asciyusufkerem721-bot.github.io/KalkanKent/app/"><b>🚀 Canlı demo</b></a> ·
  <a href="SECURITY.md">🛡️ Güvenlik</a> ·
  <a href="TESTS.md">✅ Testler</a> ·
  <a href="PROMPTS.md">🤖 Yapay zekâ kayıtları</a>
</p>

> **2050: Güvenli ve Akıllı Şehirler** — Vibe Coding Deneme Yarışması #02 için geliştirilmiştir.
> Tüm kurumlar, cihazlar, kişiler ve veriler **kurgusaldır**; gerçek hiçbir sisteme bağlanılmaz.

---

## İçindekiler
- [Problem](#-problem)
- [Çözüm: İki kalkan, tek döngü](#-çözüm-iki-kalkan-tek-döngü)
- [Özellikler](#-özellikler)
- [Siber güvenlik özellikleri](#-siber-güvenlik-özellikleri)
- [Ekran görüntüleri](#-ekran-görüntüleri)
- [Kurulum ve çalıştırma](#-kurulum-ve-çalıştırma)
- [Demo senaryosu (5 dakika)](#-demo-senaryosu-5-dakika)
- [Mimari ve kullanılan teknolojiler](#-mimari-ve-kullanılan-teknolojiler)
- [Proje yapısı](#-proje-yapısı)
- [Testler](#-testler)
- [Marka kimliği](#-marka-kimliği)
- [Takım ve görev dağılımı](#-takım-ve-görev-dağılımı)
- [Açık kaynak kütüphaneler ve referanslar](#-açık-kaynak-kütüphaneler-ve-referanslar)
- [Bilinen sınırlamalar ve yol haritası](#-bilinen-sınırlamalar-ve-yol-haritası)
- [Lisans](#-lisans)

## 🏙️ Problem

2050’de şehrin trafik ışıkları, su pompaları, trafo merkezleri ve hava sensörleri birbirine bağlı; vatandaş da kamu hizmetlerine telefonundan erişiyor. Bu iki dünya iki ayrı saldırı yüzeyi doğuruyor:

| Hedef | Tehdit | Etki |
|---|---|---|
| **Vatandaş** | Sahte e-Devlet iadesi, kargo gümrük ücreti, “hesabınız bloke” SMS’leri; benzer karakterli (homoglif) sahte adresler; sahte QR kodlar | Maddi kayıp, kimlik hırsızlığı, dijital hizmetlere güvensizlik |
| **Şehir altyapısı** | Sahte sensör verisi, yetkisiz komut, ele geçirilmiş komutun tekrarı, IoT ağına istek seli | Hatalı trafik sinyali, pompa arızası, hizmet kesintisi |
| **Mahremiyet** | Güvenlik için toplanan verinin kendisinin sızması | KVKK ihlali, güven kaybı |

**Hedef kitle:** (1) Vatandaşlar — özellikle yaşlılar, öğrenciler ve dijital okuryazarlığı düşük kişiler; (2) belediye bilgi işlem / akıllı şehir operasyon ekipleri; (3) belediye yönetimi (karar vericiler).

## 🛡️ Çözüm: İki kalkan, tek döngü

KalkanKent’i benzerlerinden ayıran fikir, vatandaşın cebindeki koruma ile belediyenin operasyon merkezini **anonim bir tehdit istihbaratı döngüsüyle** bağlamasıdır:

```
 Vatandaş Kalkanı            Anonim bildirim               Şehir Kalkanı                Toplu uyarı
┌──────────────────┐   ┌──────────────────────────┐   ┌──────────────────────┐   ┌──────────────────────┐
│ Şüpheli mesajı   │──▶│ Yalnızca 4 alan:         │──▶│ Dolandırıcılık       │──▶│ Yönetici tek tıkla    │
│ açıklamalı analiz│   │ kategori, seviye,        │   │ Radarı mahallede     │   │ uyarı yayınlar; tüm   │
│ (metin cihazda)  │   │ mahalle, saat (yuvarlak) │   │ kümelenmeyi görür    │   │ vatandaşlar görür     │
└──────────────────┘   └──────────────────────────┘   └──────────────────────┘   └──────────────────────┘
```

Altyapı tarafında **Şehir Kalkanı**, 10 kurgusal IoT cihazını saniyede bir izler; saldırıyı yakaladığında insan beklemeden **tespit → sınıflandır → izole et → güvenli mod → uyar → kurcalanamaz kayda yaz** zincirini çalıştırır.

**Belediye neden KalkanKent’i seçmeli?** Kurulum gerektirmez (tarayıcıda, internet olmadan da çalışır), her kararını açıklar (kara kutu değil), vatandaş verisi toplamadan koruma sağlar ve tamamen açık kaynaktır.

## ✨ Özellikler

**Vatandaş Kalkanı (girişsiz)**
- **Şüpheli Mesaj Analizi** — SMS / e-posta / bağlantı / QR içeriği modları; 36 açıklanabilir kural:
  - Homoglif tespiti (ör. Kiril `у` U+0443 → `turkiуe.gov.tr`) ve tarayıcının gördüğü punycode karşılığı
  - Yazım taklidi (Levenshtein ≤ 2, `z1raatbank`), resmî adresin alt alan adına gizlenmesi (`turkiye.gov.tr.odeme.xyz`), markalı sahte alan adları
  - Kısaltılmış bağlantı, IP adresi, `@` hilesi, punycode, riskli uzantı (`.xyz`, `.top`…), şifresiz `http`
  - Aciliyet, kişisel/finansal bilgi talebi, ödeme, ödül yemi, tehdit, resmî olmayan kanal (WhatsApp/APK), tehlikeli dosya türü
  - QR: `javascript:`/`data:` şemaları, şifresiz Wi-Fi, 0900 hatları · E-posta: gönderen/yanıt adresi uyuşmazlığı
  - Görünmez karakter hilesi, büyük harfle bağırma, “klasik oltalama kalıbı” kombinasyon kuralı, resmî alan adı güven sinyali
  - Sonuç: 0–100 risk puanı, her bulgunun puanı ve açıklaması, vurgulanmış metin, “Ne yapmalıyım?” önerileri
- **Dijital Hijyen Skoru** — 10 soruda hesap / cihaz / ağ / mahremiyet karnesi ve kişiye özel ilk 3 adım
- **Farkındalık Testi** — 8 gerçekçi senaryo, kriptografik rastgele sıra, her soruda açıklama

**Şehir Kalkanı (rol tabanlı giriş)**
- **Operasyon Merkezi** — Yenikent dijital ikiz haritası (SVG), canlı sensör grafikleri (Canvas, ±3σ normal bant), ölçülen ortalama tespit süresi
- **Saldırı Simülatörü** — sensör sahteciliği, yavaş kayma (gizli veri zehirleme), yetkisiz komut, tekrar (replay) saldırısı, DDoS benzeri istek seli
- **Otomatik Olay Müdahalesi** — 6 adımlı canlı müdahale hattı; izolasyon, dijital ikiz tahmini, sarı flaşör, komut kilidi, hız sınırlama
- **Olay Kayıtları** — filtreleme, onaylama, JSON / CSV (enjeksiyon korumalı) dışa aktarım
- **Dolandırıcılık Radarı** — mahalle ve kategori dağılımı, küme tespiti, uyarı önerisi ve vatandaşlara uyarı yayını (sekmeler arası canlı)
- **Denetim Zinciri** — SHA-256 hash zinciri, doğrulama, kurcalama demosu, dışa aktarım

**Sistem**
- **Güvenlik Şeffaflığı** — 16 güvenlik kontrolünün canlı durumu, kaynak kod konumu, cihazda saklanan verilerin canlı envanteri, “Canlı XSS denemesi” düğmesi
- **Çevrimdışı çalışma** — bağlantı bandı, bildirim kuyruğu, Service Worker önbelleği (PWA)
- **Mobil uyumlu** — alt gezinme çubuğu, çekmece menü, 390 px’te yatay taşma yok (otomatik test edildi)

## 🔐 Siber güvenlik özellikleri

| Kontrol | Uygulama | Kod |
|---|---|---|
| Parola saklama | PBKDF2-SHA256, 600.000 tur, kullanıcıya özel tuz; düz parola kodda yok; sabit süreli karşılaştırma | `app/js/auth.js`, `tools/hash-password.js` |
| Kaba kuvvet koruması | 5 hatada kilit, her kilitte süre ×2 (30 sn → 15 dk), yenilemede korunur | `auth.js → fail()` |
| Kullanıcı adı tahmini | Genel hata mesajı + bilinmeyen kullanıcıda da PBKDF2 çalışır | `auth.js → login()` |
| Oturum | `sessionStorage`, 5 dk hareketsizlikte otomatik çıkış, canlı geri sayım | `auth.js → startIdle()` |
| Yetkilendirme | Operatör / Yönetici rolleri, izin listesi (en az yetki) | `auth.js → PERMS, can()` |
| XSS | Tüm çıktı `textContent`; **Trusted Types** ile `innerHTML` tarayıcıda yasak | `core.js → el()` |
| CSP | `script-src 'self'`, `object-src 'none'`, `base-uri 'none'`, `form-action 'none'`, satır içi betik yok | `app/index.html` |
| Girdi doğrulama | Uzunluk sınırları, görünmez karakter temizliği, beyaz liste regex, en fazla 20 URL | `analyzer.js → validateInput()`, `safe.js` |
| Veri şifreleme | AES-GCM 256; anahtar **çıkarılamaz** CryptoKey olarak IndexedDB’de; bozulmuş veri reddedilir | `core.js → secureStore` |
| Denetim kaydı | Hash zinciri `SHA-256(i‖zaman‖aktör‖işlem‖ayrıntı‖önceki)`; kurcalanan kayıt numarasıyla tespit | `core.js → audit` |
| IoT komut güvenliği | HMAC-SHA256 imza + nonce + 30 sn zaman penceresi | `ops.js → verifyCommand()` |
| Anomali tespiti | Fiziksel aralık, z-skoru, değişim hızı, CUSUM; anomaliler referansa eklenmez (zehirleme önlemi) | `detector.js` |
| DoS dayanıklılığı | Kayan pencereli hız sınırlayıcı (80 mesaj/sn) | `detector.js → RateLimiter` |
| CSV enjeksiyonu | `= + - @` ile başlayan hücreler etkisizleştirilir | `safe.js → csvCell()` |
| Veri minimizasyonu | Mesaj metni saklanmaz; radar 4 anonim alan; zaman saate yuvarlanır; 7 gün saklama | `ops.js → radar` |

Tehdit modeli (STRIDE), kötüye kullanım senaryoları ve olay müdahale planı için: **[SECURITY.md](SECURITY.md)**

## 📸 Ekran görüntüleri

Tüm görüntüler `tools/screenshots.py` ile uygulamanın başsız Chromium’da otomatik çalıştırılmasıyla alınmıştır.

| Şüpheli mesaj analizi | Operasyon merkezi (saldırı sonrası) |
|---|---|
| ![Mesaj analizi](screenshots/masaustu-01-mesaj-analizi.png) | ![Operasyon](screenshots/masaustu-02-operasyon-saldiri.png) |
| **Olay kayıtları** | **Dolandırıcılık radarı** |
| ![Olaylar](screenshots/masaustu-03-olay-kayitlari.png) | ![Radar](screenshots/masaustu-04-radar.png) |
| **Denetim zinciri: kurcalama tespiti** | **Güvenlik şeffaflığı** |
| ![Denetim](screenshots/masaustu-05-denetim-kurcalama.png) | ![Güvenlik](screenshots/masaustu-06-guvenlik.png) |

<p align="center">
  <img src="screenshots/mobil-01-analiz.png" width="220" alt="Mobil analiz">
  <img src="screenshots/mobil-02-operasyon.png" width="220" alt="Mobil operasyon">
  <img src="screenshots/mobil-03-cevrimdisi.png" width="220" alt="Mobil çevrimdışı">
</p>

## 🚀 Kurulum ve çalıştırma

KalkanKent **derleme adımı ve bağımlılık gerektirmez**; saf HTML/CSS/JavaScript’tir.

### Seçenek A — Canlı demo
`https://asciyusufkerem721-bot.github.io/KalkanKent/app/` adresini açın.

### Seçenek B — Doğrudan dosyadan (sunucusuz)
`app/index.html` dosyasına çift tıklayın. (Service Worker önbelleği `file://` modunda devre dışıdır; diğer her şey çalışır — E35 testi.)

### Seçenek C — Yerel sunucu (önerilen)
```bash
git clone https://github.com/asciyusufkerem721-bot/KalkanKent.git
cd kalkankent
python3 -m http.server 8765        # veya: npx serve .
# Tanıtım sitesi: http://localhost:8765/
# Uygulama:       http://localhost:8765/app/
```
> Web Crypto API güvenli bağlam ister: `https://`, `http://localhost` veya `file://` çalışır; yerel ağ IP’si üzerinden `http://192.168…` çalışmaz.

### Demo hesapları (kurgusal)
| Rol | Kullanıcı adı | Parola | Yetkiler |
|---|---|---|---|
| Operatör | `operator` | `Nobet-2050!` | İzleme, simülasyon, olay onaylama, dışa aktarma |
| Yönetici | `yonetici` | `Kalkan#2050` | + cihaz geri alma, imzalı komut, uyarı yayını, kurcalama demosu, veri sıfırlama |

Bu parolalar yarışma demosu için bilerek açıklanmıştır; kodda yalnızca PBKDF2 özetleri bulunur. Yeni özet üretmek için: `node tools/hash-password.js "YeniParola"`.

### GitHub Pages’te yayınlama
1. Depoyu `kalkankent` adıyla GitHub’a gönderin (`git remote add origin … && git push -u origin main`).
2. **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)`**.
3. Birkaç dakika sonra: tanıtım sitesi `https://asciyusufkerem721-bot.github.io/KalkanKent/`, canlı demo `…/KalkanKent/app/`.

## 🎬 Demo senaryosu (5 dakika)

1. **Vatandaş** → *Şüpheli Mesaj Analizi* → “e-Devlet iadesi” örneği: 100/100, nedenleri tek tek gösterin. “Homoglif adres” örneğiyle Kiril harfini gösterin. Mahalle seçip **Anonim bildir**.
2. **Personel girişi** → `yonetici`. *Operasyon Merkezi* → **Sensör sahteciliği** (SU-01): olay hattının 6 adımı, cihazın izole olması, grafikte dijital ikiz tahmini.
3. **Yetkisiz komut** (TRF-01): sahte HMAC reddedilir, kavşak sarı flaşöre geçer. **DDoS** (GW-01): binlerce mesaj düşürülür.
4. *Dolandırıcılık Radarı* → “Kurgusal test verisi ekle” → Gül Mahallesi kümesi → **Uyarıyı yayınla** → vatandaş ekranında bant.
5. *Denetim Zinciri* → **Kurcalama demosu** → **Zinciri doğrula**: kırılan kayıt numarası.
6. *Güvenlik Şeffaflığı* → **Canlı XSS denemesi**: tarayıcı engeller. Bağlantıyı kesip uygulamanın çalışmaya devam ettiğini gösterin.

## 🧱 Mimari ve kullanılan teknolojiler

```
┌────────────────────────────── Tarayıcı (istemci) ───────────────────────────────┐
│  main.js  (yönlendirme · menü · oturum çubuğu · çevrimdışı · uyarı bandı)        │
│     │                                                                            │
│     ├── citizen.js ── analyzer.js   (kural motoru, saf fonksiyonlar)             │
│     ├── ops.js ────── detector.js   (z-skoru · CUSUM · hız sınırlayıcı)          │
│     │      └── sim (IoT simülasyonu · HMAC komut doğrulama · olay müdahalesi)    │
│     ├── security.js  (canlı güvenlik kontrolleri)                                │
│     └── auth.js  ──┐                                                             │
│                    ▼                                                             │
│  core.js: el() güvenli DOM · Web Crypto (PBKDF2/SHA-256/HMAC/AES-GCM)            │
│           secureStore (AES-GCM + IndexedDB anahtar) · audit (hash zinciri)       │
│  safe.js: metin temizleme · CSV kaçışlama        sw.js: çevrimdışı önbellek      │
└──────────────────────────────────────────────────────────────────────────────────┘
   localStorage (şifreli/anonim) · sessionStorage (oturum) · IndexedDB (anahtar)
```

| Katman | Teknoloji | Neden? |
|---|---|---|
| Arayüz | HTML5, CSS3 (Grid/Flex, mobil öncelikli), Vanilla JS | Derleme yok, GitHub Pages’te doğrudan çalışır, tedarik zinciri riski yok |
| Görselleştirme | SVG (harita, gösterge), Canvas 2D (grafikler) | Kütüphanesiz, hafif, HiDPI destekli |
| Kriptografi | Web Crypto API (SubtleCrypto) | Tarayıcıya gömülü, denetlenmiş uygulama; kendi kriptomuzu yazmıyoruz |
| Depolama | localStorage, sessionStorage, IndexedDB | Sunucusuz kalıcılık; anahtar çıkarılamaz |
| Çevrimdışı | Service Worker, Web App Manifest | Kriz anında internet olmadan çalışma |
| Test | Node.js `node:test`, Playwright + Chromium | Birim + gerçek tarayıcıda uçtan uca test |
| Marka | fontTools (yazıyı vektöre çevirme), Playwright (SVG→PNG) | Yazı tipi gerektirmeyen taşınabilir logo |

## 📁 Proje yapısı

```
.
├── index.html                 # GitHub Pages tanıtım sitesi
├── site/                      # tanıtım sitesi stil ve betiği
├── app/                       # ÇALIŞAN UYGULAMA (canlı demo)
│   ├── index.html             # CSP + Trusted Types
│   ├── css/app.css
│   ├── js/
│   │   ├── safe.js            # metin temizleme, CSV kaçışlama (saf)
│   │   ├── analyzer.js        # şüpheli mesaj kural motoru (saf)
│   │   ├── detector.js        # anomali dedektörü, hız sınırlayıcı (saf)
│   │   ├── core.js            # güvenli DOM, kripto, şifreli depo, denetim zinciri
│   │   ├── auth.js            # giriş, kilit, oturum, roller
│   │   ├── citizen.js         # vatandaş ekranları
│   │   ├── ops.js             # simülasyon, olay müdahalesi, radar, belediye ekranları
│   │   ├── security.js        # güvenlik şeffaflığı ekranı
│   │   └── main.js            # yönlendirme ve başlatma
│   ├── sw.js                  # Service Worker
│   └── manifest.webmanifest
├── assets/
│   ├── brand/                 # logo, simgeler, afiş (SVG + PNG), PALET.md
│   └── fonts/                 # yerel yazı tipleri + OFL lisansları
├── screenshots/               # gerçek ekran görüntüleri
├── tests/                     # birim + uçtan uca testler, sonuçlar
├── tools/                     # marka/afiş/ekran görüntüsü üreticileri, parola özeti
├── README.md · SECURITY.md · TESTS.md · PROMPTS.md
├── SUNUM_KAYNAK.md · JURI_HAZIRLIK.md   # NotebookLM sunum kaynakları
└── LICENSE
```

## ✅ Testler

```bash
node --test tests/unit.test.js              # 24 birim testi (ek paket gerekmez)
pip install playwright && python3 -m playwright install chromium
python3 -m http.server 8765 --bind 127.0.0.1 &
python3 tests/e2e_test.py                   # 38 uçtan uca test (gerçek tarayıcı)
# veya hepsi birden:  bash tests/calistir.sh
```
Son çalıştırmanın gerçek sonuçları, ilk çalıştırmada bulunan hatalar ve düzeltmeleri: **[TESTS.md](TESTS.md)**

## 🎨 Marka kimliği

- **Ad:** KalkanKent = *Kalkan* + *Kent* — şehrin tamamını saran, vatandaşın fark etmediği ama her an çalışan bir koruma katmanı
- **Slogan:** *Şehrin görünmez kalkanı.*
- **Logo:** kalkanın içinde yükselen şehir silueti; siluetin üzerinde kesikli çizgiyle çizilmiş ikinci, “görünmez” kalkan katmanı — koruma + şehir + fark edilmeden çalışan güvenlik
- **Renkler:** Derin Gece `#07111F`, Kalkan Turkuazı `#19D3C5`, Sinyal Mavisi `#3D8BFF`, Uyarı Amberi `#FFB020`, Tehdit Kırmızısı `#FF4D5E`, Güven Yeşili `#2ED47A` — ayrıntı: [assets/brand/PALET.md](assets/brand/PALET.md)
- **Afiş:** [assets/brand/afis.png](assets/brand/afis.png) (A3, 2480×3508 px) · kaynak: `afis.svg`

## 👥 Takım ve görev dağılımı

**Takım Kalkan**

| Üye | Rol | Sorumluluklar |
|---|---|---|
| **Takım Üyesi 1 (Yusuf)** | Ürün & Güvenlik Mimarı | Problem analizi ve hedef kitle; mesaj analiz kuralları (`analyzer.js`); kimlik doğrulama, oturum ve roller (`auth.js`); şifreli depo ve denetim zinciri (`core.js`); tehdit modeli ve SECURITY.md; sunum ve jüri hazırlığı |
| **Takım Üyesi 2** | Arayüz & Simülasyon Geliştiricisi | Arayüz ve marka kimliği (logo, palet, afiş); IoT simülasyonu ve anomali dedektörü (`ops.js`, `detector.js`); operasyon paneli ve grafikler; tanıtım sitesi; testler ve TESTS.md |
| **Birlikte** | — | Prompt yazımı ve yapay zekâ çıktılarının incelenmesi (PROMPTS.md), kod çapraz okuması, demo provası |

Kural 10 gereği her iki üye de tüm modülleri açıklayabilmelidir; bunun için [JURI_HAZIRLIK.md](JURI_HAZIRLIK.md) içindeki “Fonksiyonları basitçe anlatma” bölümünü birlikte çalışın.

## 📚 Açık kaynak kütüphaneler ve referanslar

**Uygulamaya gömülü harici JavaScript kütüphanesi yoktur.** Kullanılan açık kaynak bileşenler:

| Bileşen | Kullanım | Lisans |
|---|---|---|
| [Inter](https://github.com/rsms/inter) | Arayüz yazı tipi (Türkçe alt küme) | SIL OFL 1.1 |
| [Space Grotesk](https://github.com/floriankarsten/space-grotesk) | Başlık ve logo yazı tipi | SIL OFL 1.1 |
| [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) | Kod / kayıt yazı tipi | SIL OFL 1.1 |
| [Playwright](https://playwright.dev) (yalnızca geliştirme) | Uçtan uca test, ekran görüntüsü, SVG→PNG | Apache 2.0 |
| [fontTools](https://github.com/fonttools/fonttools) (yalnızca geliştirme) | Yazı tipi alt kümesi, logoda yazıyı vektöre çevirme | MIT |
| [Pillow](https://python-pillow.org) (yalnızca geliştirme) | favicon.ico ve afiş görsel dönüştürme | MIT-CMU |

**Referanslar**
- OWASP Password Storage Cheat Sheet — PBKDF2-HMAC-SHA256 için 600.000 tur önerisi
- OWASP Cross Site Scripting Prevention Cheat Sheet; OWASP CSV Injection
- W3C Content Security Policy Level 3; W3C Trusted Types
- MDN Web Docs — Web Crypto API (SubtleCrypto: deriveBits, sign/verify, encrypt/decrypt), Service Worker API
- Unicode Technical Standard #39 — Unicode Security Mechanisms (confusables / homoglifler)
- Microsoft STRIDE tehdit modelleme yaklaşımı
- E. S. Page (1954), “Continuous Inspection Schemes” — CUSUM yöntemi
- 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) — veri minimizasyonu ilkesi
- Resmî alan adları kural tabanında yalnızca “güvenilir adres” örneği olarak geçer (turkiye.gov.tr, ptt.gov.tr vb.); bu kurumlarla bir ilişki yoktur.

## ⚠️ Bilinen sınırlamalar ve yol haritası

Dürüst olmak gerekirse (yarışma kuralı 11–12):
- **Kimlik doğrulama istemci tarafındadır.** Statik bir demo olduğu için parola özetleri tarayıcıya gönderilir; gerçek sistemde doğrulama sunucuda yapılmalıdır. Kilit sayacı da tarayıcı verisi temizlenerek sıfırlanabilir.
- **IoT cihazları ve saldırılar simülasyondur.** Gerçek bir sensöre/protokole (MQTT vb.) bağlanılmaz; ölçülen “tespit süresi” simülasyonun 1 saniyelik ölçüm döngüsüne bağlıdır.
- **Kural tabanlı analiz %100 garanti vermez.** Yeni dolandırıcılık kalıpları kurallara eklenmelidir; uygulama bunu kullanıcıya açıkça söyler.
- **Radar ve uyarı aynı tarayıcıda paylaşılır** (localStorage); gerçek sistemde bir sunucu/API gerekir.
- `frame-ancestors` gibi bazı başlıklar `<meta>` ile verilemez; GitHub Pages özel HTTP başlığına izin vermez.

Yol haritası: sunucu tarafı kimlik doğrulama (e-Devlet kapısı, FIDO2), MQTT/TLS + cihaz sertifikaları + HSM, gizliliği koruyan makine öğrenmesi, erişilebilirlik ve çok dilli destek, BTK/banka/kargo firmalarıyla anonim tehdit paylaşımı. Ayrıntı: [SECURITY.md → Gelecek önlemler](SECURITY.md#9-gelecekte-alınması-gereken-önlemler).

## Sunum

Yarışma sunumu ve konuşma metni `sunum/` klasöründedir.

- [Sunum (PDF)](sunum/KalkanKent_sunum.pdf)
- [Konuşma metni (PDF)](sunum/KalkanKent_konusma_metni.pdf) · [Konuşma metni (Word)](sunum/KalkanKent_konusma_metni.docx)

## 📄 Lisans

Kod [MIT Lisansı](LICENSE) ile yayınlanmıştır. Yazı tipleri SIL Open Font License 1.1 kapsamındadır (`assets/fonts/OFL-*.txt`).
