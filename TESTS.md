# ✅ KalkanKent — Test Raporu (TESTS.md)

> Bu dosya `tools/tests_rapor.py` tarafından **otomatik testlerin gerçek çıktılarından** üretilmiştir; sonuçlar elle yazılmamıştır.
> Ham çıktılar: [`tests/sonuclar/birim-sonuc.txt`](tests/sonuclar/birim-sonuc.txt), [`tests/sonuclar/e2e-sonuc.json`](tests/sonuclar/e2e-sonuc.json)

## Özet

| Test türü | Araç | Toplam | Geçen | Kalan |
|---|---|:-:|:-:|:-:|
| Birim testleri | Node.js v24.22.1 `node:test` | 24 | 24 | 0 |
| Uçtan uca (E2E) testler | Playwright 1.64.1 + Chromium (başsız) | 38 | 38 | 0 |

Son çalıştırma: **2026-11-26T17:09:45+03:00** · Ortam: Linux x86_64, Python 3.13.5

## Nasıl çalıştırılır?

```bash
bash tests/calistir.sh          # hepsi + bu raporu yeniden üretir
# veya ayrı ayrı:
node --test tests/unit.test.js
python3 -m http.server 8765 --bind 127.0.0.1 &
python3 tests/e2e_test.py
```

## Yarışma yönergesindeki test başlıklarının karşılanması

| Yönergedeki başlık | Karşılayan testler |
|---|---|
| Normal kullanım | E01, E04, E05, E17, E19, E22, E26, E27, E30, E33, E34, E36, E37 |
| Hatalı veri | E07, E13 + U09, U22 |
| Beklenmeyen durum | E11, E35 + U13, U14 |
| Güvenlik kontrolü | E02, E03, E08, E12, E14, E15, E16, E18, E28 + U21, U22 |
| Veri doğrulama | E09, E29 + U10, U12, U24 |
| Sistem hataları | E38 |
| İnternet kesintisi | E31, E32 |
| Kurgusal tehdit | E06, E10, E20, E21, E23, E24, E25 + U01–U08, U15–U20 |

## Uçtan uca test sonuçları (gerçek tarayıcı)

### Normal kullanım

| No | Test | Sonuç | Gözlenen (gerçek çıktı) | Süre |
|---|---|:-:|---|--:|
| E01 | Uygulama hatasız yükleniyor (http/localhost) | ✅ GEÇTİ | Uygulama http://127.0.0.1 üzerinden açıldı, konsol hatası yok | 1.86 sn |
| E04 | Sahte e-Devlet SMS’i “Kritik risk” olarak açıklamalı raporlanıyor | ✅ GEÇTİ | Sonuç: Kritik risk, 7 açıklamalı bulgu | 0.07 sn |
| E05 | Resmî alan adlı gerçek duyuru düşük risk alıyor (yanlış alarm yok) | ✅ GEÇTİ | Gerçek belediye duyurusu: Düşük risk + “RESMÎ” rozeti | 1.21 sn |
| E17 | Çıkış yapma | ✅ GEÇTİ | Çıkış sonrası oturum silindi, korunan sayfalar tekrar kilitlendi | 0.64 sn |
| E19 | Saldırı yokken yanlış alarm üretilmiyor | ✅ GEÇTİ | 10 cihaz 10 saniye boyunca izlendi: 0 yanlış alarm | 8.01 sn |
| E22 | Meşru imzalı komut kabul ediliyor | ✅ GEÇTİ | Yönetici imzalı BAKIM_MODU komutu HMAC doğrulamasından geçti ve uygulandı | 0.41 sn |
| E26 | Yönetici izole cihazı geri alıyor | ✅ GEÇTİ | Yönetici SU-01’i geri aldı; cihaz yeniden kalibre edilip çevrimiçi oldu | 0.69 sn |
| E27 | Olay kayıtlarını CSV/JSON dışa aktarma | ✅ GEÇTİ | 5 olay CSV (1395 karakter) ve JSON olarak indirildi | 0.09 sn |
| E30 | Belediye uyarısı yayını (doğrulama + sekmeler arası) | ✅ GEÇTİ | Kısa metin reddedildi; yayınlanan uyarı diğer sekmede anında göründü, içindeki HTML etiketi düz metin kaldı | 1.24 sn |
| E33 | Dijital hijyen skoru (eksik yanıt kontrolü dahil) | ✅ GEÇTİ | Eksik yanıt → “Lütfen tüm soruları yanıtlayın (10 soru kaldı).”; tüm en iyi yanıtlar → 100 puan; orta yanıtlarla puan ve öneriler değişti | 1.72 sn |
| E34 | Farkındalık testi baştan sona | ✅ GEÇTİ | Farkındalık testi tamamlandı: 8 / 8 doğru | 0.77 sn |
| E36 | Mobil uyumluluk (390×844) | ✅ GEÇTİ | 390 px genişlikte yatay taşma yok (#/analiz:390px, #/hijyen:390px, #/test:390px, #/guvenlik:390px, #/operasyon:390px); alt menü ve çekmece menü çalışıyor | 2.31 sn |
| E37 | Tanıtım sitesi bağlantı ve görsel kontrolü | ✅ GEÇTİ | Tanıtım sitesi: 11 görselin tamamı yüklendi, 404 yok, mobilde taşma yok | 4.57 sn |

### Hatalı veri

| No | Test | Sonuç | Gözlenen (gerçek çıktı) | Süre |
|---|---|:-:|---|--:|
| E07 | Boş, çok kısa ve 2000 karakter üstü girdi reddediliyor | ✅ GEÇTİ | Boş → “Lütfen analiz edilecek bir metin girin.” \| 2100 karakter → “Metin en fazla 2000 karakter olabilir (şu an 2100).” \| 2 karakter → “Metin çok kısa; en az 4 karakter girin.” | 0.26 sn |
| E13 | Kullanıcı adı doğrulaması (enjeksiyon kalıbı) | ✅ GEÇTİ | SQL enjeksiyonu kalıbı istemci doğrulamasında reddedildi: “Kullanıcı adı 3–32 karakter; yalnızca küçük harf, rakam, nokta ve alt çizgi içerebilir.” | 0.55 sn |

### Beklenmeyen durum

| No | Test | Sonuç | Gözlenen (gerçek çıktı) | Süre |
|---|---|:-:|---|--:|
| E11 | En uzun girdide performans | ✅ GEÇTİ | 2000 karakterlik metin ortalama 2.89 ms’de analiz edildi (20 tekrar) | 0.06 sn |
| E35 | Sunucusuz çalışma (file://) | ✅ GEÇTİ | Uygulama sunucusuz, doğrudan dosyadan (file://) açıldı; analiz ve giriş çalıştı; konsol hatası yok | 0.31 sn |

### Güvenlik kontrolü

| No | Test | Sonuç | Gözlenen (gerçek çıktı) | Süre |
|---|---|:-:|---|--:|
| E02 | CSP satır içi betiği engelliyor | ✅ GEÇTİ | Uygulamada: <script> metni → TypeError, onerror → TypeError (Trusted Types); tanıtım sitesinde öğeler eklendi ama CSP çalıştırmadı | 0.9 sn |
| E03 | Trusted Types innerHTML yazımını engelliyor | ✅ GEÇTİ | innerHTML ataması TypeError ile engellendi (Trusted Types) | 0.0 sn |
| E08 | XSS yükleri analiz alanında çalışmıyor (çıktı kaçışlama) | ✅ GEÇTİ | 5 XSS yükü düz metin olarak gösterildi, hiçbiri çalışmadı | 1.65 sn |
| E12 | Yetkisiz sayfa erişimi ve zararlı rota engelleniyor | ✅ GEÇTİ | Bilinmeyen/zararlı rota → analiz sayfası; #/operasyon girişsiz → giriş ekranı | 0.62 sn |
| E14 | Kaba kuvvet: 5 hatalı denemede kilitlenme | ✅ GEÇTİ | 1. hata: “Kullanıcı adı veya parola hatalı. Kalan deneme: 4.” · 5. hata: “Çok fazla hatalı deneme — giriş kilitlendi. 30 sn sonra tekrar deneyin.” · kilitliyken doğru parola bile reddedildi (“Çok fazla hatalı deneme. 30 sn sonra tekrar deneyin.”) · kilit sayfa yenilemede korundu | 1.14 sn |
| E15 | Kullanıcı adı tahmini engelleniyor (genel hata mesajı) | ✅ GEÇTİ | Bilinmeyen kullanıcı ve yanlış parola için aynı mesaj: “Kullanıcı adı veya parola hatalı.” (E14 içinde doğrulandı) | 0.0 sn |
| E16 | Rol tabanlı yetki: operatör kısıtlı | ✅ GEÇTİ | Operatör girişi 0.2 sn (PBKDF2 600.000 tur). Komut, uyarı yayını ve geri alma düğmeleri kapalı; konsoldan doğrudan çağrılar da reddedildi; oturumda parola yok | 2.6 sn |
| E18 | Oturum zaman aşımı (5 dk hareketsizlik) | ✅ GEÇTİ | 4. dakikada oturum açık; 5 dk hareketsizlik sonrası otomatik çıkış ve uyarı | 1.19 sn |
| E28 | Hash zincirli denetim kaydı kurcalamayı tespit ediyor | ✅ GEÇTİ | Önce: “✓ Zincir sağlam — 16 kaydın tamamı doğrulandı” → kurcalama sonrası: “✗ KURCALAMA TESPİT EDİLDİ — kayıt #8: Kayıt içeriği değiştirilmiş (özet tutmuyor)” | 2.16 sn |

### Veri doğrulama

| No | Test | Sonuç | Gözlenen (gerçek çıktı) | Süre |
|---|---|:-:|---|--:|
| E09 | Görünmez karakter hilesi tespit ediliyor | ✅ GEÇTİ | Sıfır genişlikli karakterler temizlendi ve raporlandı | 1.22 sn |
| E29 | Yerel depolama AES-GCM ile şifreli ve bütünlüğü korunuyor | ✅ GEÇTİ | Denetim ve olay kayıtları yalnızca {v, iv, ct} olarak saklanıyor; bozulmuş şifreli veri AES-GCM tarafından reddedildi | 0.01 sn |

### Sistem hataları

| No | Test | Sonuç | Gözlenen (gerçek çıktı) | Süre |
|---|---|:-:|---|--:|
| E38 | Simülasyon ve mobil oturumlarında konsol hatası yok | ✅ GEÇTİ | Konsol hatası yok | 0 sn |

### İnternet kesintisi

| No | Test | Sonuç | Gözlenen (gerçek çıktı) | Süre |
|---|---|:-:|---|--:|
| E31 | Çevrimdışı mod ve bildirim kuyruğu | ✅ GEÇTİ | Bağlantı kesildi → bant göründü, analiz çalıştı, bildirim kuyruğa alındı; bağlantı gelince kuyruk iletildi | 4.53 sn |
| E32 | Çevrimdışı yeniden yükleme (PWA önbelleği) | ✅ GEÇTİ | İnternet tamamen kesikken sayfa yenilendi; uygulama Service Worker önbelleğinden açıldı | 0.14 sn |

### Kurgusal tehdit

| No | Test | Sonuç | Gözlenen (gerçek çıktı) | Süre |
|---|---|:-:|---|--:|
| E06 | Homoglif (benzer karakter) adres tespiti | ✅ GEÇTİ | Kiril “у” (U+0443) ve punycode karşılığı gösterildi | 0.38 sn |
| E10 | QR içeriği analizi (quishing) | ✅ GEÇTİ | javascript: QR → Kritik; şifresiz Wi-Fi QR → uyarı | 0.73 sn |
| E20 | Sensör sahteciliği → tespit, izolasyon, dijital ikiz | ✅ GEÇTİ | OLY-0001: tespit 46 ms; SU-01 izole; sahte değer yerine dijital ikiz tahmini 4.20 bar | 2.97 sn |
| E21 | Yetkisiz (sahte imzalı) komut reddediliyor | ✅ GEÇTİ | OLY-0002: sahte HMAC imzası reddedildi (1 ms); kavşak sarı flaşöre alındı, 60 sn komut kilidi | 0.07 sn |
| E23 | Tekrar (replay) saldırısı reddediliyor | ✅ GEÇTİ | OLY-0003: yakalanmış geçerli komutun tekrarı reddedildi — Nonce daha önce kullanılmış (tekrar saldırısı) · Komut: BAKIM_MODU | 0.06 sn |
| E24 | DDoS benzeri istek seli: hız sınırlama ve tek olay | ✅ GEÇTİ | OLY-0004: tespit 546 ms; 3158 sahte mesaj hız sınırlayıcıda düşürüldü; tek olay kaydı; sel bitince ağ geçidi normale döndü | 11.69 sn |
| E25 | Yavaş kayma (veri zehirleme) CUSUM ile yakalanıyor | ✅ GEÇTİ | OLY-0005: yavaş kayma 11.9 sn’de CUSUM ile yakalandı (Yavaş kayma (CUSUM 10.7 > 10)) | 12.01 sn |

## Birim test sonuçları

| No | Test | Sonuç | Süre |
|---|---|:-:|--:|
| U01 | Sahte e-Devlet iadesi SMS’i kritik risk alır | ✅ GEÇTİ | 11.6 ms |
| U02 | Gerçek belediye duyurusu (resmî alan adı) düşük risk alır | ✅ GEÇTİ | 3.2 ms |
| U03 | Kiril “у” içeren homoglif adres yakalanır ve punycode gösterilir | ✅ GEÇTİ | 4.0 ms |
| U04 | Yazım taklidi (z1raatbank) benzer alan adı olarak işaretlenir | ✅ GEÇTİ | 0.5 ms |
| U05 | Kısaltılmış bağlantı, IP adresi ve “@” hilesi tespit edilir | ✅ GEÇTİ | 0.5 ms |
| U06 | Resmî alan adının alt alan adları resmî sayılır | ✅ GEÇTİ | 1.2 ms |
| U07 | QR: javascript: şeması kritik, şifresiz Wi-Fi uyarı verir | ✅ GEÇTİ | 2.7 ms |
| U08 | E-posta: gönderen ve yanıt adresi farklı alan adındaysa işaretlenir | ✅ GEÇTİ | 0.8 ms |
| U09 | Boş, çok kısa ve 2000 karakteri aşan girdiler reddedilir | ✅ GEÇTİ | 11.5 ms |
| U10 | Görünmez (sıfır genişlikli) karakterler temizlenir ve raporlanır | ✅ GEÇTİ | 0.4 ms |
| U11 | XSS yükü analiz edilir ama metin olduğu gibi döner (yorumlanmaz) | ✅ GEÇTİ | 0.3 ms |
| U12 | Türkçe normalizasyon uzunluğu korur (vurgulama indeksleri için) | ✅ GEÇTİ | 0.1 ms |
| U13 | En fazla 20 bağlantı incelenir (DoS önlemi) | ✅ GEÇTİ | 0.2 ms |
| U14 | 2000 karakterlik metnin analizi 50 ms altında | ✅ GEÇTİ | 4.7 ms |
| U15 | Dedektör: 30 simüle saatte normal gürültüde hiç yanlış alarm yok | ✅ GEÇTİ | 39.4 ms |
| U16 | Dedektör: ani düşüş (sahte veri) z-skoru ve değişim hızıyla yakalanır | ✅ GEÇTİ | 0.3 ms |
| U17 | Dedektör: fiziksel aralık dışı ve NaN değer reddedilir | ✅ GEÇTİ | 0.1 ms |
| U18 | Dedektör: yavaş kaymayı z-skoru kaçırır, CUSUM yakalar | ✅ GEÇTİ | 0.3 ms |
| U19 | Dedektör: anomali değerleri referans pencereye eklenmez (zehirleme önlemi) | ✅ GEÇTİ | 0.1 ms |
| U20 | Hız sınırlayıcı: pencere içinde sınır aşılınca reddeder, pencere geçince sıfırlanır | ✅ GEÇTİ | 0.2 ms |
| U21 | CSV enjeksiyonu: = + - @ ile başlayan hücreler etkisizleştirilir | ✅ GEÇTİ | 0.3 ms |
| U22 | Kullanıcı adı beyaz listesi SQL/komut enjeksiyonu kalıplarını reddeder | ✅ GEÇTİ | 0.1 ms |
| U23 | Radar zamanı saate yuvarlanır (veri minimizasyonu) | ✅ GEÇTİ | 0.8 ms |
| U24 | cleanText kontrol karakterlerini temizler ve uzunluğu sınırlar | ✅ GEÇTİ | 0.2 ms |

## Test sırasında bulunan hatalar ve yapılan düzeltmeler

Testler yalnızca “geçti” demek için değil, hata bulmak için yazıldı. Geliştirme sırasında **gerçekten** yakalanan sorunlar:

| # | Nerede bulundu? | Sorun | Düzeltme |
|---|---|---|---|
| H1 | Dedektör ön testi (1 saatlik simülasyon × 20 tekrar) | Su basıncı sensörü, simülasyondaki yavaş sinüs dalgası yüzünden CUSUM ile **64.111 yanlış alarm** üretti; enerji sensöründe 2 yanlış alarm | Basınç regüle edilen bir hat olduğu için sinüs kaldırıldı, CUSUM için standart sapma tabanı (`sdFloor 0.08`) eklendi, alarm sonrası CUSUM sıfırlanıyor; enerji/trafik/hava için pencere 20, eşik 5. Sonuç: 30 saatte 0 yanlış alarm (U15, E19) |
| H2 | Analizör ilk çalıştırması | “Ücretsiz Belediye Wi-Fi” QR’ı, `ucret` kelimesi `ucretsiz` içinde eşleştiği için “ödeme talebi” sayıldı | Anahtar kelime `ucreti / ucretini` olarak daraltıldı |
| H3 | Analizör ilk çalıştırması | `javascript:` QR’ı yalnızca 45 puan (“Dikkat”) aldı | Puan 80’e çıkarıldı → “Kritik” (U07, E10) |
| H4 | Tarayıcı konsolu | Trusted Types, Service Worker kaydını da engelledi (`TrustedScriptURL` hatası) | Yalnızca sabit `sw.js` adresine izin veren dar kapsamlı tek bir Trusted Types politikası eklendi |
| H5 | Ekran görüntüsü incelemesi | DDoS simülasyonu bitişinde aynı saldırı için **ikinci bir olay** açılıyordu | Sel bitiş kontrolü mesaj üretiminden önceye alındı; ağ geçidi ancak ölçüm normale dönünce “çevrimiçi” oluyor (E24: tek olay) |
| H6 | Ekran görüntüsü incelemesi | Mobilde üst çubuk taşıyordu; masaüstünde menü düğmesi görünüyordu (CSS öncelik hatası) | Mobilde etiketler gizlendi, `.topbar .menu-btn` seçicisi düzeltildi |
| H7 | E2E E36 (ilk çalıştırma) | Güvenlik Şeffaflığı sayfası 390 px ekranda **417 px**’e taşıyordu (uzun kod yolları) | `overflow-wrap:anywhere`, mobilde 2 sütunlu düzen |
| H8 | E2E E14 (ilk çalıştırma) | Kilit mesajı, geri sayım metniyle hemen üzerine yazılıyordu; “kilitlendi” bilgisi kayboluyordu | Geri sayım metni “giriş kilitlendi — N sn” olarak birleştirildi |
| H9 | Ekran görüntüsü incelemesi | Bulunan kelimeler normalize hâliyle (“odeme”, “gumruk”) gösteriliyordu | Kullanıcıya metindeki orijinal yazım (“ödeme”, “gümrük”) gösteriliyor |
| H10 | Kod incelemesi | Uyarı yayını ve cihaz geri alma yalnızca düğme kapatılarak engelleniyordu | Yetki kontrolü işlevlerin içine de eklendi; E16 konsoldan doğrudan çağrıyı test ediyor |

Testlerin kendi hataları da oldu (dürüstlük için): Playwright `wait_for_function` çağrısı uygulamanın CSP’si (`unsafe-eval` yasağı) tarafından engellendi — bu, CSP’nin çalıştığının ek kanıtı oldu ve test, Python tarafında yoklamaya çevrildi. `text=Temizle` seçicisi yardım metnindeki “temizlenir” kelimesine tıklıyordu; `button:text-is("Temizle")` ile düzeltildi. İlk denemede CSP testi, Trusted Types `<script>` metin atamasını daha önce engellediği için hata verdi; test her iki katmanı ayrı ayrı ölçecek şekilde yeniden yazıldı.

## Elle yapılması önerilen testler (takım dolduracak)

Aşağıdakiler otomatik testlerde **yapılmadı**; sunumdan önce kendi cihazlarınızda deneyip sonucu yazın:

| Test | Cihaz / tarayıcı | Sonuç | Not |
|---|---|---|---|
| Telefonda GitHub Pages adresini açma | | | |
| Telefona “Ana ekrana ekle” (PWA) | | | |
| Firefox / Safari’de temel akış | | | |
| Uçak modunda uygulamayı yeniden açma | | | |
| Projeksiyonda 5 dk demo provası | | | |
