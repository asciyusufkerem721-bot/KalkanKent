# 🧑‍⚖️ KalkanKent — Jüri Hazırlık Dosyası

> Yönergedeki 16 jüri sorusuna önerilen cevaplar ve en önemli fonksiyonların basit anlatımı. **Ezberlemeyin, anlayın:** her cevabı kendi cümlelerinizle söyleyebilmeli ve ilgili kodu açıp gösterebilmelisiniz. Yönerge kuralı 10: *Her iki takım üyesi de projeye ve kaynak kodlara hâkim olmalıdır.*
> 💡 Tavsiye: Her soruya **1 cümle cevap + 1 kanıt** (ekran, kod satırı veya test numarası) verin.

---

## A. Jüri soruları ve cevaplar

### 1. Neden bu problemi seçtiniz?
Şehirler akıllandıkça iki tarafta risk büyüyor: vatandaş sahte e-Devlet, kargo ve banka mesajlarıyla dolandırılıyor; belediye ise sensörlerine sahte veri ve yetkisiz komut gönderilmesi tehlikesiyle karşı karşıya. Çevremizde (aile büyüklerimiz gibi) bu tür mesajları alan çok kişi var. Bu iki problemi tek bir üründe birleştirmek istedik.

### 2. Projeniz mevcut çözümlerden nasıl ayrılıyor?
- **Açıklanabilir:** “%87 tehlikeli” deyip geçmiyor; her puanın nedenini ve metnin hangi kısmının şüpheli olduğunu gösteriyor. Vatandaş bir dahaki sefere kendisi fark edebiliyor.
- **Gizlilik öncelikli:** analiz tamamen cihazda yapılıyor; mesaj hiçbir sunucuya gitmiyor.
- **Döngü:** vatandaş tarafı ile belediye tarafı Dolandırıcılık Radarı ile bağlı (yalnızca kategori + mahalle + yuvarlanmış saat).
- **Güvenlik Şeffaflığı ekranı:** uygulama kendi güvenlik önlemlerini jürinin önünde canlı test ediyor.
- **Türkiye’ye özgü:** e-Devlet, PTT, Türkçe karakter homoglifleri, IBAN/TC kimlik isteme kalıpları.

### 3. Bir belediye neden sizin ürününüzü tercih etmeli?
Hem vatandaşı koruyor hem altyapıyı izliyor; kişisel veri toplamadığı için KVKK yükü çok az; bağımlılığı olmadığı için ucuz ve kolay barındırılır (statik site); her müdahale değiştirilemez denetim kaydına yazıldığı için hesap verebilirlik sağlıyor.

### 4. Uygulamanız hangi verileri kullanıyor?
**Tümü kurgusal.** Kurgusal şehir Yenikent, kurgusal alan adı `yenikent.bel.tr`, 10 simüle IoT cihazı, kurgusal kullanıcılar (`operator`, `yonetici`). Gerçek kişisel veri yok.
| Veri | Nerede? | Korunma |
|---|---|---|
| Vatandaşın yapıştırdığı mesaj | Yalnızca bellekte | Hiç kaydedilmez, gönderilmez |
| Radar bildirimi | localStorage | Sadece 4 alan (kategori, mahalle, saat yuvarlanmış, test bayrağı); 7 gün sonra silinir |
| Olay kayıtları, denetim kaydı | localStorage | AES-GCM ile şifreli; anahtar dışarı aktarılamaz |
| Oturum | sessionStorage | Parola içermez; sekme kapanınca silinir; 5 dk hareketsizlikte kapanır |
| Parolalar | Kodda | Düz metin yok; yalnızca PBKDF2 özeti + tuz |

### 5. Geliştirdiğiniz algoritma nasıl çalışıyor?
**Mesaj analizörü (`analyzer.js → analyze`)**: Metni küçük harfe çevirip Türkçe karakterleri sadeleştiriyor, 36 kurala bakıyor (aciliyet, ödeme, kimlik isteme, kurum taklidi, bağlantı özellikleri…). Her kural puan ekliyor; resmî alan adı puan düşürüyor. Toplam puan 0–100 arasına sıkıştırılıp seviyeye çevriliyor (≥75 Kritik, ≥50 Yüksek, ≥25 Dikkat).
**Anomali dedektörü (`detector.js → check`)**: Her sensör ölçümünü 4 testten geçiriyor: (1) fiziksel aralık, (2) z-skoru — son ölçümlerin ortalamasından kaç standart sapma uzakta, (3) değişim hızı — bir öncekine göre ani sıçrama, (4) CUSUM — küçük sapmaları biriktirip yavaş kaymayı yakalıyor. Anomali sayılan değer ortalamaya eklenmiyor, böylece saldırgan “normali” yavaşça kaydıramıyor.

### 6. Sisteminizin en önemli güvenlik riski nedir?
**Dürüst cevap:** Bu bir statik demo olduğu için giriş kontrolü tarayıcıda yapılıyor. Kodu bilen biri tarayıcı konsolunda yetki kontrolünü atlatabilir. Gerçek kullanımda kimlik doğrulama ve yetki kontrolü sunucuda yapılmalı (SECURITY.md §10). İkinci risk: kural tabanlı analizör yeni dolandırıcılık kalıplarını kaçırabilir → kurallar güncellenmeli.

### 7. Kötü niyetli bir kullanıcı uygulamanızı nasıl kötüye kullanabilir?
SECURITY.md §5’te 16 senaryo (K1–K16) var. Örnekler:
- Analiz kutusuna zararlı kod (XSS) yapıştırmak → metin olarak gösterilir, çalışmaz (Güvenlik ekranında “Canlı XSS denemesi”, test E08).
- Parola tahmini → 5 hatada kilit, süre her kilitte ikiye katlanır (E14).
- Radarı sahte bildirimle doldurmak → hız sınırı ve test verisi işaretlemesi; gerçekte sunucu tarafında oran sınırı gerekir.
- Olay kaydını CSV olarak dışa aktarıp Excel’de formül çalıştırmak → `=`, `+`, `-`, `@` ile başlayan hücreler etkisizleştiriliyor (U21).

### 8. Bir siber saldırı gerçekleşirse sisteminiz nasıl tepki verir?
**Tespit → Sınırla → Kayıt → Kurtar.** Örneğin sahte trafik verisinde: dedektör anomaliyi yakalar → cihaz izole edilir → kavşak dijital ikizin tahmini verisiyle güvenli moda geçer → olay kaydı otomatik açılır, denetim kaydına yazılır → yönetici inceleyip cihazı geri alır. Sahte imzalı komut reddedilir, tekrar saldırısında cihaz komut kilidine alınır, istek selinde hız sınırlama devreye girer. Ayrıntılı plan: SECURITY.md §8.

### 9. Uyguladığınız güvenlik önlemlerinden birini gösterebilir misiniz?
**En etkileyici canlı gösterim (30 sn):** Yönetici olarak giriş → *Denetim Kaydı* → “Kurcalama demosu” → “Zinciri doğrula”: sistem hangi kaydın değiştirildiğini numarasıyla bulur. Alternatifler: *Güvenlik* ekranındaki “Canlı XSS denemesi”; giriş ekranında 5 yanlış parola ile kilit.

### 10. Kullanıcı verilerini nasıl koruyorsunuz?
En iyi koruma **toplamamak**: mesaj hiç kaydedilmiyor. Saklanan olay ve denetim kayıtları AES-GCM ile şifreli; şifre anahtarı tarayıcının IndexedDB’sinde “dışa aktarılamaz” olarak tutuluyor. Radar bildirimleri anonim ve saat yuvarlanmış; 7 günde siliniyor. Parolalar özet olarak tutuluyor.

### 11. Yapay zekânın yaptığı hangi hataları düzelttiniz?
En önemlisi: yapay zekânın önerdiği anomali ayarları su basıncı sensöründe **64.111 yanlış alarm** üretti. Ölçünce fark edildi; simülasyon ve eşikler düzeltildi, sonuç 0 yanlış alarm (U15). Diğerleri: “ücretsiz” kelimesinin ödeme talebi sanılması, `javascript:` QR’ın düşük puan alması, mobil ekranda taşma, DDoS’ta çift olay açılması, yetki kontrolünün yalnızca düğmede olması. Toplam 10 hata — TESTS.md ve PROMPTS.md.

### 12. Kaynak kodunuzdaki bir fonksiyonu açıklayabilir misiniz?
Aşağıdaki B bölümünden **en az ikisini** her iki üye de anlatabilmeli. Önerilen: `AnomalyDetector.check` ve `audit.verify`.

### 13. Projenizin en zayıf yönü nedir?
(1) Giriş ve yetki kontrolünün tarayıcıda olması (demo kısıtı). (2) IoT verisinin simülasyon olması — gerçek sensörle denenmedi. (3) Kural tabanlı analizör; yeni kalıpları öğrenmiyor, kural eklemek gerekiyor. Bunları saklamıyoruz; SECURITY.md §10’da yazılı.

### 14. Uygulamanızı bir milyon kişi kullanırsa ne olur?
Vatandaş tarafı **iyi ölçeklenir**: analiz her kullanıcının kendi cihazında yapılıyor, sunucuya yük binmiyor; statik site bir içerik dağıtım ağından (CDN) sunulabilir. Darboğaz Radar olur: bir milyon kişinin bildirimi için bir sunucu, veritabanı, kötüye kullanım için oran sınırı ve bot koruması gerekir. Operasyon merkezi tarafında gerçek sensör sayısı arttıkça veri akışı için mesaj kuyruğu (ör. MQTT) gerekir.

### 15. Projenizi gerçek hayata geçirmek için nelere ihtiyacınız var?
Belediyeyle iş birliği ve pilot mahalle; sunucu tarafı kimlik doğrulama (e-Devlet ile giriş, çok faktörlü doğrulama); gerçek sensörlerle güvenli bağlantı (karşılıklı TLS); KVKK uyum değerlendirmesi; bağımsız sızma testi; kurallar için USOM gibi güncel tehdit kaynakları.

### 16. Bir hafta daha süreniz olsaydı hangi özellikleri eklerdiniz?
Basit bir sunucu (Radar için oran sınırlı API), sesli okuma ile yaşlılar için erişilebilirlik, tarayıcı eklentisi olarak bağlantı kontrolü, kural setini dışarıdan güncellenebilir hâle getirmek, Radar’a diferansiyel gizlilik.

---

## B. Önemli fonksiyonların basit anlatımı

| Fonksiyon | Dosya | Bir cümleyle | Biraz daha detay |
|---|---|---|---|
| `analyze(text, mode)` | `app/js/analyzer.js` | Mesajı kurallardan geçirip risk puanı ve nedenlerini verir | Girdiyi doğrular (boş/kısa/2000 karakter üstü reddedilir), görünmez karakterleri temizler, anahtar kelime kurallarını uygular, en fazla 20 bağlantıyı `analyzeUrl` ile inceler, puanı toplar, seviye ve öneri üretir |
| `analyzeUrl(raw)` | `analyzer.js` | Tek bir bağlantının sahte olup olmadığına bakar | Kısaltıcı, IP adresi, `@` hilesi, şüpheli uzantı, resmî alan adı, benzer alan adı kontrolü |
| `skeleton(label)` | `analyzer.js` | Birbirine benzeyen harfleri aynı harfe çevirir | Kiril “а/у/о” → Latin “a/y/o”, “0” → “o”, “1” → “l”; böylece `turkıye.gov.tr` ile `turkiye.gov.tr` karşılaştırılabilir |
| `levenshtein(a, b)` | `analyzer.js` | İki kelime arasında kaç harf değiştirmek gerektiğini sayar | `z1raatbank` ile `ziraatbank` arası 1 → yazım taklidi |
| `AnomalyDetector.check(x)` | `app/js/detector.js` | Bir sensör ölçümü normal mi, değil mi? | Aralık + z-skoru + değişim hızı + CUSUM; anomali değeri ortalamaya eklenmez (zehirleme önlemi) |
| `RateLimiter.hit(now)` | `detector.js` | Son 1 saniyede kaç mesaj geldiğini sayar, sınırı aşanı reddeder | Kayan pencere: eski zamanları listeden atar, yenisini ekler, sayı > 80 ise reddeder |
| `verifyCommand(c)` | `app/js/ops.js` | Cihaza gelen komut gerçekten yetkili kişiden mi? | HMAC-SHA256 imzayı kontrol eder; zaman damgası 30 sn’den eskiyse veya nonce daha önce kullanıldıysa (tekrar saldırısı) reddeder |
| `audit.append()` / `audit.verify()` | `app/js/core.js` | Her işlemi zincir hâlinde kaydeder / zincirin bozulup bozulmadığını kontrol eder | Her kayıt bir öncekinin SHA-256 özetini içerir; bir kayıt değişirse ondan sonraki tüm özetler tutmaz ve ilk bozulan kayıt numarası bulunur (blokzincir fikrinin basit hâli) |
| `secureStore.set/get` | `core.js` | Verileri şifreleyerek saklar / açar | AES-GCM, her kayıtta rastgele IV; şifreli veri değiştirilirse GCM etiketi tutmaz ve veri reddedilir |
| `login()` / `fail()` | `app/js/auth.js` | Parolayı kontrol eder / hatalı denemeleri sayar | Parola + tuz → PBKDF2 600.000 tur → özet karşılaştırılır (sabit süreli). 5 hatada 30 sn kilit; her yeni kilitte süre 2 katına çıkar (en fazla 15 dk). Hata mesajı “kullanıcı adı veya parola hatalı” şeklinde genel |
| `el(tag, attrs, ...)` | `core.js` | Ekrana güvenli biçimde öğe ekler | Metni her zaman `textContent` ile yazar; HTML olarak yorumlanmaz → XSS olamaz. Trusted Types `innerHTML` kullanımını tarayıcı düzeyinde yasaklar |
| `csvCell(v)` | `app/js/safe.js` | CSV’ye yazılan hücreyi güvenli hâle getirir | `=`, `+`, `-`, `@` ile başlıyorsa başına `'` ekler → Excel formül çalıştırmaz |

### Kavramlar sözlüğü (jüri sorarsa)
- **Oltalama (phishing):** Güvenilir bir kurum gibi davranıp bilgi/para çalmaya çalışmak. SMS ile olana *smishing*, QR ile olana *quishing* denir.
- **Homoglif:** Görünüşü aynı, kodu farklı harf (Kiril “а” ile Latin “a”). **Punycode:** tarayıcının böyle adresleri gösterdiği `xn--` ile başlayan gerçek hâl.
- **Z-skoru:** Bir değerin ortalamadan kaç standart sapma uzakta olduğu.
- **CUSUM:** Küçük sapmaları toplayan birikimli toplam; tek tek normal görünen ama hep aynı yöne giden kaymayı yakalar.
- **HMAC:** Gizli anahtarla üretilen imza; anahtarı bilmeyen geçerli imza üretemez.
- **Nonce:** Bir kez kullanılan rastgele sayı; tekrar saldırısını engeller.
- **PBKDF2:** Parolayı yavaş ve tuzlu biçimde özetleyen yöntem; kaba kuvvet denemelerini çok yavaşlatır.
- **CSP / Trusted Types:** Tarayıcıya “yalnızca bu kaynaklardan kod çalıştır” ve “HTML’i doğrudan yazdırma” diyen güvenlik kuralları.
- **STRIDE:** Tehditleri 6 grupta düşünme yöntemi: kimlik sahteciliği, kurcalama, inkâr, bilgi sızıntısı, hizmet engelleme, yetki yükseltme.

### Takım görev dağılımı (README’deki ile aynı tutun)
Sunumda “kim ne yaptı?” sorusu gelebilir. README.md’deki görev dağılımını gerçeğe göre güncelleyin ve iki üye de *bütün* sistemi anlatabilsin.
