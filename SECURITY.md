# 🛡️ KalkanKent — Güvenlik Dokümanı (SECURITY.md)

> Bu doküman, KalkanKent’i bir saldırganın gözüyle inceler: neyi koruyoruz, kim nasıl saldırabilir, hangi önlemleri **uygulamada gerçekten** aldık, olay anında ne olur ve gerçek hayata geçmek için neler eksik.
> Tüm güvenlik testleri yalnızca kendi uygulamamız ve kurgusal test ortamı üzerinde yapılmıştır (bkz. [TESTS.md](TESTS.md)).

## İçindekiler
1. [Kapsam ve varsayımlar](#1-kapsam-ve-varsayımlar)
2. [Korunması gereken varlıklar](#2-korunması-gereken-varlıklar)
3. [Güven sınırları ve veri akışı](#3-güven-sınırları-ve-veri-akışı)
4. [Tehdit modeli (STRIDE)](#4-tehdit-modeli-stride)
5. [Kötüye kullanım senaryoları](#5-kötüye-kullanım-senaryoları)
6. [Uygulanan güvenlik kontrolleri (koddaki yerleriyle)](#6-uygulanan-güvenlik-kontrolleri)
7. [Hatalı ve zararlı girdilere karşı davranış](#7-hatalı-ve-zararlı-girdilere-karşı-davranış)
8. [Olay müdahale planı](#8-olay-müdahale-planı)
9. [Gelecekte alınması gereken önlemler](#9-gelecekte-alınması-gereken-önlemler)
10. [Bilinen sınırlamalar ve kalan riskler](#10-bilinen-sınırlamalar-ve-kalan-riskler)
11. [Güvenlik açığı bildirimi](#11-güvenlik-açığı-bildirimi)

---

## 1. Kapsam ve varsayımlar

| Bileşen | Kapsam |
|---|---|
| `app/` | Tarayıcıda çalışan statik uygulama (GitHub Pages / yerel sunucu / `file://`) |
| IoT cihazları | **Simülasyon** (`app/js/ops.js`); gerçek bir cihaz veya ağ yoktur |
| Kimlik doğrulama | Statik demo nedeniyle **istemci tarafında** (bkz. §10) |
| Veri | Tümü kurgusal; gerçek kişisel veri işlenmez |

Varsayımlar: Kullanıcının tarayıcısı günceldir; kullanıcının cihazı ele geçirilmemiştir; GitHub Pages HTTPS sunar.

## 2. Korunması gereken varlıklar

| # | Varlık | Neden değerli? | Gizlilik | Bütünlük | Erişilebilirlik |
|---|---|---|:-:|:-:|:-:|
| V1 | Vatandaşın analiz ettiği mesaj metni | Numara, ad, banka bilgisi içerebilir | **Yüksek** | Orta | Orta |
| V2 | Personel kimlik bilgileri (parola özetleri, oturum) | Operasyon merkezinin anahtarı | **Yüksek** | **Yüksek** | Orta |
| V3 | IoT sensör verisi | Pompa/trafik kararları buna göre verilir | Düşük | **Kritik** | **Yüksek** |
| V4 | IoT komut kanalı ve cihaz anahtarları | Fiziksel altyapıyı yönetir | **Yüksek** | **Kritik** | **Yüksek** |
| V5 | Olay kayıtları | Saldırı izleri, hesap verebilirlik | Orta | **Yüksek** | Orta |
| V6 | Denetim zinciri | Kimin ne yaptığının kanıtı | Orta | **Kritik** | Orta |
| V7 | Radar bildirimleri | Mahalle bazlı tehdit istihbaratı | Orta (anonim) | Orta | Orta |
| V8 | Belediye uyarı kanalı | Tüm vatandaşlara ulaşır; sahte uyarı paniğe yol açar | Düşük | **Yüksek** | Orta |
| V9 | Uygulama kodu ve teslim zinciri | Değiştirilirse tüm kullanıcılar etkilenir | Düşük | **Kritik** | **Yüksek** |

## 3. Güven sınırları ve veri akışı

```
 [Vatandaş] ──metin──▶ analyzer.js (yalnızca bellekte, kaydedilmez)
     │                     │ risk ≥ 50 ise isteğe bağlı
     │                     ▼
     │           radar.report(): {kategori, seviye, mahalle, saat}  ──▶ localStorage (anonim)
     │
 [Personel] ──parola──▶ auth.js: PBKDF2 ──▶ sessionStorage: {kullanıcı, rol, süre} (parola YOK)
     │
     ▼  (yetki: can())
 ops.js ◀── sensör akışı ◀── [Kurgusal IoT cihazları]        ┄┄ GÜVEN SINIRI: cihaz ↔ platform
   │  └── komut ──▶ verifyCommand(): HMAC + nonce + zaman ──▶ cihaz
   ├── olaylar ──▶ secureStore (AES-GCM) ──▶ localStorage (şifreli)
   └── denetim ──▶ audit (SHA-256 zinciri) ──▶ secureStore ──▶ localStorage (şifreli)
                                    anahtar: IndexedDB (çıkarılamaz CryptoKey)
```

Güven sınırları: (1) kullanıcı girdisi ↔ uygulama, (2) personel ↔ yetkili işlemler, (3) IoT cihazı/ağ ↔ platform, (4) tarayıcı depolaması ↔ diğer betikler/eklentiler, (5) kod deposu ↔ yayın (GitHub Pages).

## 4. Tehdit modeli (STRIDE)

| STRIDE | Tehdit (KalkanKent’de) | Hedef | Olasılık | Etki | Uygulanan önlem | Kod | Kalan risk |
|---|---|---|:-:|:-:|---|---|---|
| **S**poofing (kimlik sahteciliği) | Personel parolasını tahmin etme / kaba kuvvet | V2 | Yüksek | Yüksek | PBKDF2 600k tur, 5 hatada katlanan kilit, genel hata mesajı, bilinmeyen kullanıcıda da PBKDF2 | `auth.js` | İstemci tarafı: depolama temizlenerek kilit sıfırlanabilir → sunucu tarafı gerekli |
| Spoofing | Sahte sensör verisi gönderme (ör. su basıncı 0,6 bar) | V3 | Orta | Kritik | 4 katmanlı anomali tespiti, otomatik izolasyon, dijital ikiz tahmini | `detector.js`, `ops.js` | Fiziksel olarak tutarlı, çok yavaş sahte veri → CUSUM eşiğine bağlı |
| Spoofing | Kurum taklidi SMS / homoglif alan adı (vatandaşa yönelik) | Vatandaş | Çok yüksek | Yüksek | Homoglif, yazım taklidi, alt alan adı hilesi, marka adı kuralları | `analyzer.js` | Kurallarda olmayan yeni kalıplar |
| **T**ampering (kurcalama) | Denetim kaydından iz silme | V6 | Orta | Yüksek | SHA-256 hash zinciri + doğrulama (kırılan kayıt no’su) | `core.js → audit` | Tüm zinciri yeniden hesaplayan saldırgan → zincir başını dış ortama sabitleme (§9) |
| Tampering | localStorage’daki olay kayıtlarını değiştirme | V5 | Orta | Orta | AES-GCM: bozulan şifreli veri kimlik doğrulama etiketiyle reddedilir | `core.js → secureStore` | Anahtar aynı tarayıcıda; cihaz ele geçirilirse korunmaz |
| Tampering | Komutu yolda değiştirme | V4 | Orta | Kritik | HMAC-SHA256 imzası (cihaz + işlem + zaman + nonce) | `ops.js → verifyCommand()` | Anahtar yönetimi gerçek sistemde HSM gerektirir |
| **R**epudiation (inkâr) | “Bu uyarıyı ben yayınlamadım” | V8, V6 | Düşük | Orta | Her yetkili işlem aktör adıyla zincire yazılır | `audit.append()` çağrıları | İstemci saatine güvenilir |
| **I**nformation disclosure (bilgi ifşası) | Mesaj metninin sızması | V1 | Orta | Yüksek | Metin hiç saklanmaz/gönderilmez; radar 4 anonim alan; saat yuvarlama | `citizen.js`, `ops.js → radar` | Kullanıcı ekran görüntüsü vb. |
| Information disclosure | XSS ile oturum/depolama çalma | V2, V5 | Orta | Yüksek | `textContent`, Trusted Types, sıkı CSP, girdi temizliği | `core.js → el()`, `index.html` | Tarayıcı Trusted Types desteklemiyorsa yalnızca textContent + CSP |
| Information disclosure | Parolanın oturumda/depoda kalması | V2 | Düşük | Yüksek | Oturumda yalnızca kullanıcı/rol/süre; parola alanı girişten sonra temizlenir | `auth.js`, `main.js` | — |
| Information disclosure | Dışa aktarılan CSV ile formül enjeksiyonu | Personel PC’si | Düşük | Orta | `= + - @` önekli hücreler etkisizleştirilir | `safe.js → csvCell()` | — |
| **D**enial of service | IoT ağ geçidine istek seli | V3, V4 | Orta | Yüksek | Kayan pencereli hız sınırlayıcı (80/sn), kaynak karantinası, öncelikli trafik | `detector.js → RateLimiter` | Gerçek ağ katmanı DDoS’u için ağ/CDN koruması gerekir |
| Denial of service | Analizöre çok büyük / patolojik girdi | Uygulama | Düşük | Düşük | 2000 karakter sınırı, en fazla 20 URL, doğrusal regex’ler (2000 karakter ≈ 3–4 ms) | `analyzer.js` | — |
| Denial of service | İnternet kesintisi | Tümü | Orta | Orta | Çevrimdışı çalışma, Service Worker önbelleği, bildirim kuyruğu | `main.js`, `sw.js` | İlk ziyaret çevrimiçi olmalı |
| **E**levation of privilege | Operatörün yönetici işlemi yapması | V4, V8 | Orta | Yüksek | Rol → izin listesi; düğmeler hem kapalı hem işlev içinde `can()` kontrolü | `auth.js → PERMS` | İstemci tarafı: konsoldan çağrı → sunucu tarafı yetki gerekli |
| Elevation of privilege | Girişsiz korunan sayfaya erişim (`#/operasyon`) | V5, V6 | Orta | Orta | Yönlendiricide kimlik kontrolü; bilinmeyen rota → güvenli varsayılan | `main.js → route()` | Aynı (istemci tarafı) |
| Elevation of privilege | Yakalanan geçerli komutu tekrar gönderme (replay) | V4 | Orta | Yüksek | Nonce tek kullanımlık + 30 sn zaman penceresi | `ops.js → verifyCommand()` | Saat senkronizasyonu (NTP) gerekir |

## 5. Kötüye kullanım senaryoları

| # | Kötü niyetli kullanıcı… | KalkanKent ne yapar? | Testi |
|---|---|---|---|
| K1 | Analiz kutusuna `<img src=x onerror=…>` veya `<script>` yapıştırır | Metin olarak gösterilir, hiçbir kod çalışmaz | E08 |
| K2 | URL hash’ine `#/<img onerror=…>` yazar | Bilinmeyen rota → analiz sayfası; rota adı DOM’a yazılmaz | E12 |
| K3 | Yönetici parolasını sözlükle dener | 5. denemede 30 sn kilit; sonra 60 sn, 120 sn… en çok 15 dk | E14 |
| K4 | Kullanıcı adlarını tahmin etmeye çalışır | Her durumda aynı mesaj; zamanlama farkı PBKDF2 ile kapatılır | E14/E15 |
| K5 | Kullanıcı adı alanına `admin' OR 1=1--` yazar | Beyaz liste regex reddeder (zaten veritabanı yok) | E13 |
| K6 | Operatör hesabıyla uyarı yayınlamaya / cihaz geri almaya çalışır | Düğmeler kapalı; işlev `can()` ile reddeder | E16 |
| K7 | Sahte imzalı “TÜM YÖNLER YEŞİL” komutu gönderir | HMAC doğrulanamaz → red, kavşak sarı flaşör, 60 sn kilit, olay | E21 |
| K8 | Ağdan yakaladığı geçerli komutu tekrar yollar | Nonce/zaman kontrolü → red, olay | E23 |
| K9 | Su sensörünü ele geçirip sahte düşük basınç yollar | Z-skoru + değişim hızı → izolasyon, dijital ikiz tahmini, aktüatör kararları donar | E20 |
| K10 | Fark edilmemek için değeri her saniye çok az kaydırır | CUSUM birikimli sapmayı yakalar (~13–14 sn) | E25 |
| K11 | Ağ geçidine saniyede yüzlerce mesaj yollar | Hız sınırlayıcı fazlasını düşürür, tek olay açılır, sel bitince normale döner | E24 |
| K12 | Denetim kaydında kendi izini değiştirir | Zincir doğrulaması kırılan kayıt numarasını gösterir | E28 |
| K13 | localStorage’daki şifreli olay verisini bozar | AES-GCM etiketi tutmaz → veri reddedilir | E29 |
| K14 | Belediye uyarısına HTML/betik gömer | `cleanText` + `textContent`: düz metin olarak gösterilir | E30 |
| K15 | Dışa aktarılacak veriye `=HYPERLINK(...)` sokar | CSV’de `'` önekiyle etkisizleştirilir | U21 |
| K16 | Görünmez karakterlerle filtreleri atlatmaya çalışır (`ş\u200Bifre`) | Temizlenir ve ayrıca şüphe işareti olarak raporlanır | E09/U10 |

## 6. Uygulanan güvenlik kontrolleri

Her kontrol uygulamadaki **Güvenlik Şeffaflığı** ekranında canlı olarak da gösterilir.

### 6.1 Kimlik doğrulama ve oturum — `app/js/auth.js`
- **Parola özeti:** `PBKDF2(parola, tuz, 600.000 tur, SHA-256)` — OWASP’ın PBKDF2-HMAC-SHA256 önerisi. Özetler `tools/hash-password.js` ile üretilir; düz parola hiçbir kaynak dosyada saklanmaz (README’deki demo parolaları bilerek paylaşılan kurgusal hesaplardır).
- **Sabit süreli karşılaştırma:** `KK.crypto.safeEqual()` (`core.js`) — karakter karakter erken çıkış yapmaz.
- **Kilit:** `fail()` — 5 hata → `30 sn × 2^(kilit-1)`, en çok 15 dk; `localStorage.kk_lock`’ta tutulur, sayfa yenilense de sürer.
- **Kullanıcı adı tahmini engeli:** tek tip hata mesajı; bilinmeyen kullanıcıda sahte tuzla PBKDF2 yine çalışır.
- **Oturum:** yalnızca `sessionStorage` (sekme kapanınca silinir); içerik `{user, role, name, since, exp, sid}` — parola yok. 5 dk hareketsizlikte `logout('timeout')`; üst çubukta geri sayım.
- **Roller:** `PERMS` izin listesi; her hassas işlemde `KK.auth.can(izin)` kontrolü.

### 6.2 XSS ve içerik güvenliği — `app/index.html`, `app/js/core.js`
- **CSP:** `default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; require-trusted-types-for 'script'; trusted-types kalkankent-sw` — satır içi betik, `eval`, eklenti ve dış kaynak yok.
- **Trusted Types:** `innerHTML`, `outerHTML`, `insertAdjacentHTML`, satır içi olay işleyicisi gibi tüm “metinden kod” yazımları tarayıcıda engellenir. Tek izinli politika `kalkankent-sw`, yalnızca sabit `sw.js` adresini kabul eder (`main.js`).
- **Güvenli DOM:** `el()` yardımcı fonksiyonu öğeleri `createElement` ile kurar, kullanıcı verisini **yalnızca** `textContent`/metin düğümü olarak ekler. Vurgulama (`<mark>`) bile metin dilimleriyle yapılır (`citizen.js → highlighted()`).
- **Yönlendiren gizliliği:** `<meta name="referrer" content="no-referrer">`.

### 6.3 Girdi doğrulama — `app/js/analyzer.js`, `app/js/safe.js`
- Mesaj: tür kontrolü, kontrol/görünmez karakter temizliği, 4–2000 karakter, en fazla 20 URL.
- Kullanıcı adı: `^[a-z0-9._]{3,32}$`; parola 1–128 karakter.
- Uyarı metni: temizlenir, 10–160 karakter.
- Radar bildirimi: kategori/seviye/mahalle **beyaz listede** değilse reddedilir.
- Yönlendirici: yalnızca tanımlı rotalar; aksi halde varsayılan sayfa.

### 6.4 Veri koruma — `app/js/core.js → secureStore`, `app/js/ops.js → radar`
- **AES-GCM 256** ile şifreli depolama: her yazımda rastgele 96 bit IV; anahtar `extractable:false` olarak üretilip IndexedDB’de saklanır (JavaScript ile dışarı aktarılamaz).
- **Bütünlük:** GCM kimlik doğrulama etiketi; bozulan şifreli metin `fallback` ile reddedilir.
- **Veri minimizasyonu:** analiz metni hiçbir yere yazılmaz; hijyen yanıtları kaydedilmez; radar 4 alan; zaman saate yuvarlanır; radar 7 gün, olaylar 200 kayıt, denetim 500 kayıtla sınırlı.
- **Şeffaflık:** Güvenlik Şeffaflığı ekranı, cihazda saklanan her anahtarı, içeriğini ve koruma türünü canlı listeler.

### 6.5 Denetim zinciri — `app/js/core.js → audit`
`hash_i = SHA-256(i | zaman | aktör | işlem | ayrıntı | hash_{i-1})`, başlangıç `000…0`. `verify()` her kaydın özetini yeniden hesaplar ve önceki bağlantıyı kontrol eder; ilk bozulan kaydı ve nedenini döndürür. Yazımlar bir söz zinciriyle (promise kuyruğu) sıralanır.

### 6.6 IoT güvenliği — `app/js/ops.js`, `app/js/detector.js`
- **Komut imzası:** her cihaz için çıkarılamaz HMAC-SHA256 anahtarı; imza `cihaz|işlem|zaman|nonce` üzerine. Doğrulama sırası: imza biçimi → HMAC → 30 sn pencere → nonce tekrarı → cihaz kilidi.
- **Anomali tespiti:** fiziksel aralık; kayan pencerede z-skoru (eşik 4,5–6); değişim hızı; su basıncı için CUSUM (k=0,5, h=10). Anomali değerleri referans pencereye eklenmez. Simülasyon gürültüsüyle 30 saatlik testte 0 yanlış alarm (U15).
- **Hız sınırlayıcı:** 1 sn pencerede en çok 80 mesaj; fazlası düşürülür ve sayılır.
- **Aynı cihaz için olay tekrarı engeli:** cihaz normale dönmeden ikinci olay açılmaz (alarm yorgunluğuna karşı).

### 6.7 Dayanıklılık — `app/js/main.js`, `app/sw.js`
Çevrimdışı bandı, bildirim kuyruğu (`kk_radar_queue`) ve bağlantı gelince otomatik iletim; Service Worker “önce ağ, olmazsa önbellek” stratejisi.

### 6.8 Teslim zinciri
Harici JS kütüphanesi ve CDN yok; yazı tipleri yerel. Depoda parola, API anahtarı veya token yok (`.gitignore` gizli dosya kalıplarını dışlar).

## 7. Hatalı ve zararlı girdilere karşı davranış

| Girdi | Davranış |
|---|---|
| Boş / yalnızca boşluk | “Lütfen analiz edilecek bir metin girin.” |
| 4 karakterden kısa | “Metin çok kısa; en az 4 karakter girin.” |
| 2000 karakterden uzun | Sayaç kırmızı, alan işaretli; “en fazla 2000 karakter (şu an N)” |
| HTML / betik | Düz metin olarak analiz edilir ve gösterilir |
| Görünmez karakterler | Temizlenir ve “Görünmez karakterler” bulgusu olarak raporlanır |
| Geçersiz kullanıcı adı | Biçim hatası; giriş denemesi sunucuya/kripto katmanına gitmez |
| NaN / sonsuz sensör değeri | “Geçersiz ölçüm” anomalisi → izolasyon |
| Bozulmuş şifreli depo | Veri reddedilir, uygulama boş veriyle güvenle devam eder |
| Bilinmeyen rota | Varsayılan sayfa |
| Beklenmeyen hata | Başlatma hatası bildirimle gösterilir; ayrıntı yalnızca konsola |

## 8. Olay müdahale planı

### 8.1 Otomatik müdahale (uygulamada çalışan)
| Adım | Ne olur? | Kod |
|---|---|---|
| 1. Tespit | Dedektör / komut doğrulama anomaliyi yakalar; tespit süresi ölçülür | `detector.js`, `verifyCommand()` |
| 2. Sınıflandırma | Sahtecilik, yavaş kayma, yetkisiz komut, tekrar, istek seli | `onAnomaly()`, `applyCommand()` |
| 3. İzolasyon | Cihaz `izole` / `kilit` / `güvenli` duruma alınır | `raise()` |
| 4. Güvenli mod | Su/enerji/hava: dijital ikiz tahmini; trafik: sarı flaşör + 60 sn komut kilidi; ağ geçidi: hız sınırlama + öncelikli trafik | `raise()`, `tick()` |
| 5. Uyarı | Operatöre anlık bildirim, olay listesine “Açık” kayıt | `ui.toast()` |
| 6. Kayıt | Şifreli olay kaydı + hash zincirine yazım | `secureStore`, `audit` |

### 8.2 İnsan müdahalesi (önerilen prosedür)
1. **Doğrula:** Operatör olayı inceler, “Onayla” ile sahiplenir.
2. **Sınırla:** Gerekirse aynı türdeki diğer cihazları kontrol eder; saha ekibini yönlendirir.
3. **Kök neden:** Cihaz anahtarı sızdı mı, fiziksel müdahale var mı?
4. **Kurtar:** Yönetici, cihaz güvenli hale gelince **Cihazı geri al** (yeniden kalibrasyon).
5. **Bildir:** Vatandaşları etkileyen durumda Radar’dan uyarı; KVKK kapsamında veri ihlali varsa 72 saat içinde Kurul’a bildirim.
6. **Ders çıkar:** Olaylar JSON/CSV ve denetim zinciri dışa aktarılarak raporlanır; kurallar/eşikler güncellenir.

### 8.3 Vatandaş tarafı
Yüksek riskli mesajda: “tıklamayın, bilgi vermeyin, bankanızı arayın, anonim bildirin” önerileri; radar kümelenince belediye toplu uyarı yayınlar.

## 9. Gelecekte alınması gereken önlemler

| Öncelik | Önlem | Neden |
|:-:|---|---|
| 1 | **Sunucu tarafı kimlik doğrulama ve yetkilendirme** (e-Devlet kapısı / OIDC, personel için FIDO2 donanım anahtarı, HttpOnly + Secure + SameSite çerezler) | İstemci tarafı yetki atlatılabilir |
| 1 | Sunucu tarafı hız sınırlama ve IP/cihaz bazlı kilit | Kilit sayacı tarayıcıda sıfırlanabilir |
| 1 | HTTP güvenlik başlıkları (HSTS, `frame-ancestors`, `X-Content-Type-Options`) — Pages yerine başlık destekli barındırma | `<meta>` ile verilemiyor |
| 2 | Cihazlarda **mTLS sertifikaları**, anahtarların **HSM/TPM**’de saklanması, MQTT over TLS | Gerçek IoT kimliği |
| 2 | Denetim zinciri başının (head hash) periyodik olarak dış, değiştirilemez bir ortama (WORM depolama / zaman damgası otoritesi) yazılması | Tüm zinciri yeniden hesaplayan saldırgana karşı |
| 2 | Merkezi SIEM entegrasyonu ve 7/24 SOC | Çoklu kaynak korelasyonu |
| 3 | Gizliliği koruyan ML sınıflandırıcı (federe öğrenme), kuralların imzalı uzaktan güncellenmesi | Yeni dolandırıcılık kalıpları |
| 3 | Subresource Integrity, imzalı sürümler, bağımlılık taraması, düzenli sızma testi ve hata ödül programı | Teslim zinciri |
| 3 | Uyarıların dijital imzalı yayınlanması | Sahte “belediye uyarısı” riskine karşı |

## 10. Bilinen sınırlamalar ve kalan riskler

- **En önemli risk:** Kimlik doğrulama ve yetkilendirme **istemci tarafında**. Tarayıcı konsoluna erişen biri `KK.*` fonksiyonlarını doğrudan çağırabilir. Bu bir statik yarışma demosunun bilinçli sınırıdır; gerçek kullanımda §9-1 zorunludur.
- AES-GCM anahtarı aynı tarayıcı profilinde durur: başka sitelere ve sıradan dosya incelemesine karşı korur, ele geçirilmiş cihaza karşı korumaz.
- Simülasyondaki tespit süreleri 1 sn’lik örnekleme döngüsüne bağlıdır; gerçek ağ gecikmesi içermez.
- Kural tabanlı analiz yanlış negatif/pozitif üretebilir; arayüz bunu açıkça belirtir.
- Trusted Types şu an Chromium tabanlı tarayıcılarda zorlanır; diğerlerinde `textContent` + CSP koruması geçerlidir.

## 11. Güvenlik açığı bildirimi

Bir açık bulursanız lütfen herkese açık issue açmadan önce takıma GitHub üzerinden **özel güvenlik bildirimi** (Security → Report a vulnerability) gönderin. Yalnızca kendi kurulumunuzda ve kurgusal verilerle test yapın; üçüncü kişilere ait sistemleri test etmeyin.
