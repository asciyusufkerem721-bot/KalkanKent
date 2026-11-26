# 🤖 KalkanKent — Yapay Zekâ Kullanım Kayıtları (PROMPTS.md)

> Yarışma yönergesi (Bölüm G) gereği, proje geliştirilirken kullanılan önemli promptlar; amaçları, alınan sonucun değerlendirmesi, tespit edilen hatalar ve yapılan değişikliklerle birlikte kaydedilmiştir.
> **Dürüstlük notu:** Bu kayıtlar gerçekte olanı anlatır. Kodun büyük bölümü yapay zekâ asistanı tarafından üretildi; takımın görevi yönlendirmek, çıktıları test etmek, hataları yakalatıp düzeltmek ve kodu anlayıp savunabilmektir. Takımın kendi yazacağı promptlar için en altta boş şablon vardır — **orayı kendiniz doldurun, uydurma kayıt eklemeyin.**

## Kullanılan yapay zekâ araçları

| Araç | Ne için kullanıldı? |
|---|---|
| **Grok Bot** (sohbet tabanlı yapay zekâ asistanı; kod yazma, terminal, başsız tarayıcı araçlarıyla) | Yönergenin okunması, fikir ve mimari, tüm kaynak kod, marka görselleri (SVG kodla), ekran görüntüleri, testler, dokümantasyon |
| Başka araç | Kullanılmadı (görseller bir görsel üretme modeliyle değil, SVG kodu olarak yazılıp tarayıcıda PNG’ye çevrildi) |

---

## Prompt 1 — Görevin verilmesi (takımın gerçek promptu)

| Alan | İçerik |
|---|---|
| **Araç** | Grok Bot |
| **Verilen prompt** | *(Yarışma yönergesi `.docx` dosyası eklendi)* “ben bısı anlamadım sen hazırla ama cok ıyı yap kesın 1 ncı olalım” |
| **Amaç** | Yönergeyi anlamak ve eksiksiz bir yarışma projesi hazırlatmak |
| **Sonucun değerlendirmesi** | Prompt çok kısa ve belirsizdi; yapay zekâ önce yönergenin tamamını okuyup gereksinimleri (çalışan ürün, siber güvenlik boyutu, 15 teslim kalemi, puanlama, jüri soruları) kendisi çıkarmak zorunda kaldı. |
| **Tespit edilen sorun** | Belirsiz prompt → yapay zekâ birçok kararı (ürün fikri, teknoloji, takım rolleri) kendisi verdi. Bu, takımın projeye hâkimiyetini zayıflatma riski taşır. |
| **Takımın yapması gereken** | Kararları sahiplenmek: JURI_HAZIRLIK.md’yi çalışmak, her modülü açıp okumak, aşağıdaki şablona kendi inceleme promptlarınızı eklemek. |
| **Ders** | İyi prompt; hedef, kısıtlar, teslimler ve başarı ölçütünü içerir. Aşağıdaki Prompt 2 bunun örneğidir. |

## Prompt 2 — Yapay zekânın görevi kendine ayrıntılı tanımlaması

Grok Bot, kısa isteği alt görevlere bölmek için kendi içinde ayrıntılı bir görev tanımı yazdı (özetlenmiştir):

> “Yönergeyi baştan sona oku. Gelecek şehirleri için **siber güvenlik boyutu gerçek olan**, statik olmayan, çalışan bir ürün yap. Puanlama: problem 20, özgünlük 20, çalışırlık 20, yapay zekâ kullanımı 15, kodu anlama 15, sunum 10. Kurallar: yalnızca kurgusal veri, zararlı yazılım yok, **çalışmayan özellik çalışıyormuş gibi gösterilmeyecek, uydurma ölçüm olmayacak**. Her şey Türkçe. Saf HTML/CSS/JS, derleme yok, GitHub Pages’te ve çevrimdışı çalışsın. Vatandaş tarafı: SMS/e-posta/bağlantı/QR analizörü (e-Devlet/kargo/banka kalıpları, homoglif, kısaltıcı, aciliyet), hijyen skoru, test. Belediye tarafı: simüle IoT akışı, anomali tespiti, saldırı simülasyonu, otomatik müdahale, olay kaydı. Görünür güvenlik: girdi doğrulama, çıktı kaçışlama, CSP, PBKDF2’li rol tabanlı giriş, kilit, oturum zaman aşımı, hash zincirli denetim kaydı, şifreli depolama, çevrimdışı bandı. Marka, afiş, tanıtım sitesi, gerçek ekran görüntüleri, README/SECURITY/TESTS/PROMPTS, NotebookLM kaynakları. Bitirmeden önce her şeyi başsız tarayıcıda doğrula.”

| Alan | İçerik |
|---|---|
| **Amaç** | Belirsiz isteği ölçülebilir teslimlere dönüştürmek |
| **Değerlendirme** | Yönergedeki 15 teslim kalemi ve 13 sunum başlığıyla eşleştirildi; eksik kalan yok. |
| **Takımın değişikliği** | — (takım bu aşamaya katılmadı; bundan sonra kendi promptlarınızı ekleyin) |

## Prompt 3 — Ürün fikri ve marka

| Alan | İçerik |
|---|---|
| **İstek (özet)** | “Benzerlerinden ayrılan özgün bir fikir ve Türkçe marka adı bul.” |
| **Sonuç** | İlk öneri, “kent” ile İngilizce *sentinel* (nöbetçi) kelimesinin birleşimi olan bir ad ve yönergedeki “Bir şehrin akıllı olması artık tek başına yeterli değildir” cümlesinden türetilmiş bir slogandı. Takım bu markayı beğenmedi; bkz. **Prompt 9** (yeniden markalama → **KalkanKent**). Fikir tarafında özgünlük: vatandaş analizörü ile belediye operasyon merkezini **anonim tehdit istihbaratı döngüsü** (Dolandırıcılık Radarı) ile bağlamak; “Güvenlik Şeffaflığı” ekranı. Özgünlük: vatandaş analizörü ile belediye operasyon merkezini **anonim tehdit istihbaratı döngüsü** (Dolandırıcılık Radarı) ile bağlamak; “Güvenlik Şeffaflığı” ekranı. |
| **Değerlendirme** | Logo, yazı tipi olmayan bilgisayarlarda bozulmasın diye yazı fontTools ile vektöre çevrildi (bu yöntem yeni markada da kullanıldı). Ad takım tarafından beğenilmedi → Prompt 9. |

## Prompt 4 — Şüpheli mesaj analizörü

| Alan | İçerik |
|---|---|
| **İstek (özet)** | “Açıklanabilir, kural tabanlı bir analizör yaz: her kural puanını ve nedenini söylesin; Türkçe karakterlerde vurgulama indeksleri kaymasın; metin hiçbir yere kaydedilmesin; Node’da da test edilebilsin.” |
| **Sonuç** | `app/js/analyzer.js` — 36 kural, Levenshtein, homoglif iskeleti, punycode gösterimi, UMD kalıbı. |
| **Doğrulama** | 7 örnek mesajla elle denendi, ardından 14 birim testi yazıldı. |
| **Bulunan hatalar** | (H2) “Ücretsiz Wi-Fi” QR’ı `ucret ⊂ ucretsiz` eşleşmesiyle ödeme talebi sayıldı. (H3) `javascript:` QR’ı yalnızca 45 puan aldı. (H9) Bulunan kelimeler “odeme/gumruk” gibi normalize hâliyle gösteriliyordu. |
| **Değişiklikler** | Anahtar kelime daraltıldı; QR şeması 80 puana çıkarıldı; kullanıcıya orijinal yazım gösteriliyor. |

## Prompt 5 — IoT anomali dedektörü ve simülasyon

| Alan | İçerik |
|---|---|
| **İstek (özet)** | “Her sensör için aralık, z-skoru ve değişim hızı kontrolü; z-skorunun kaçırdığı yavaş kaymayı yakalayacak bir yöntem; saldırgan referansı zehirleyemesin; normal çalışmada yanlış alarm olmasın.” |
| **Sonuç** | `app/js/detector.js` (RollingStats, AnomalyDetector + CUSUM, RateLimiter); `app/js/ops.js` simülasyonu. |
| **Doğrulama** | Yapay zekânın ilk ayarları **kabul edilmeden önce** her sensör türü için 20 × 3600 örneklik (20 simüle saat) yanlış alarm testi çalıştırıldı. |
| **Bulunan hata** | (H1) Su basıncında **64.111 yanlış alarm** (simülasyondaki yavaş sinüs dalgası CUSUM referansından uzaklaşıyordu), enerjide 2 yanlış alarm. |
| **Değişiklikler** | Sinüs kaldırıldı, `sdFloor` eklendi, alarm sonrası CUSUM sıfırlanıyor, eşikler ayarlandı → 30 simüle saatte 0 yanlış alarm (U15). |
| **Ders** | Yapay zekânın önerdiği eşikler “mantıklı görünüyordu” ama ölçünce ciddi biçimde yanlıştı. **Ölçmeden güvenme.** |

## Prompt 6 — Güvenlik mekanizmaları

| Alan | İçerik |
|---|---|
| **İstek (özet)** | “PBKDF2 ile rol tabanlı giriş, kilit, oturum zaman aşımı, hash zincirli denetim kaydı, AES-GCM şifreli depo, HMAC imzalı komut + replay koruması; innerHTML hiç kullanılmasın ve bunu tarayıcı zorlasın.” |
| **Sonuç** | `auth.js`, `core.js` (secureStore, audit), `ops.js → verifyCommand()`, CSP + Trusted Types. |
| **Bulunan hatalar** | (H4) Trusted Types, Service Worker kaydını da engelledi (konsol hatası). (H10) Kod incelemesinde uyarı yayını / cihaz geri almanın yalnızca düğme kapatılarak engellendiği görüldü. |
| **Değişiklikler** | Yalnızca `sw.js` adresine izin veren tek Trusted Types politikası; yetki kontrolleri işlevlerin içine taşındı ve konsoldan çağrı testi (E16) eklendi. |
| **Bilinçli sınırlama** | Statik demo olduğu için kimlik doğrulama istemci tarafında; SECURITY.md §10’da açıkça yazıldı. |

## Prompt 7 — Testler

| Alan | İçerik |
|---|---|
| **İstek (özet)** | “Normal kullanım, hatalı veri, XSS, kilit, oturum zaman aşımı, çevrimdışı, saldırı senaryoları için gerçek tarayıcıda otomatik test yaz; sonuçları elle yazma, dosyadan üret.” |
| **Sonuç** | `tests/unit.test.js` (24), `tests/e2e_test.py` (38), `tools/tests_rapor.py` → TESTS.md |
| **İlk çalıştırma** | 38 E2E testinden **4’ü kaldı**: mobil taşma (H7, gerçek hata), kilit mesajı (H8, gerçek hata), ve testin kendi 2 hatası (seçici ve CSP/Trusted Types sırası). |
| **Değişiklikler** | Uygulama hataları düzeltildi; test hataları düzeltildi; son çalıştırma TESTS.md’de. |

## Prompt 8 — Görsel kontrol

| Alan | İçerik |
|---|---|
| **İstek (özet)** | “Ekran görüntülerini al ve kendin incele; göze batan sorunları düzelt.” |
| **Bulunan hatalar** | (H5) DDoS bitişinde ikinci olay açılıyordu; (H6) mobil üst çubuk taşması ve masaüstünde görünen menü düğmesi; SVG→PNG dönüşümünde ilk denemede boş görseller (yerel dosyaya `about:blank` sayfasından erişilemiyordu). |
| **Değişiklikler** | Olay mantığı, CSS ve dönüştürücü düzeltildi; görüntüler yeniden alındı. |

## Prompt 9 — Yeniden markalama (takımın isteği)

| Alan | İçerik |
|---|---|
| **Araç** | Grok Bot |
| **Verilen prompt (özet)** | Takım ilk marka adını ve sloganı beğenmedi. İstek: projenin tamamını **KalkanKent** adına ve **“Şehrin görünmez kalkanı.”** sloganına taşımak; logoyu kalkan + şehir silueti fikriyle yeniden çizmek; favicon, uygulama simgeleri, PWA adı, afiş, tanıtım sitesi, arayüz metinleri ve tüm dokümanları güncellemek; eski adı içeren depolama anahtarlarını da değiştirmek; GitHub yer tutucusunu gerçek kullanıcı adı `asciyusufkerem721-bot` ve depo adı `kalkankent` ile değiştirmek; eski adın hiçbir yerde kalmadığını aramayla doğrulamak; testleri yeniden çalıştırmak. |
| **Amaç** | Takımın kendini daha iyi ifade ettiği, Türkçe ve akılda kalıcı bir marka |
| **Yapılanlar** | Ad ve slogan tüm dosyalarda değiştirildi; logo yeniden çizildi (kalkanın içinde şehir silueti, üzerinde noktalı “görünmez kalkan” kubbesi, ortada belediye binası kubbesi); açık zemin logosunda “Kent” kelimesi okunurluk için koyu turkuaza (#0B9C91) alındı; IndexedDB adı, Service Worker önbellek adı, Trusted Types politika adı, dışa aktarma dosya adları ve JavaScript ad alanı (`KN` → `KK`, `kn_` → `kk_`) güncellendi; renk paleti korundu (turkuaz–mavi geçişi kalkan fikrine zaten uyuyordu). |
| **Doğrulama** | Dosya içeriklerinde ve dosya adlarında eski ad büyük/küçük harf duyarsız arandı: 0 sonuç (yalnızca git geçmişinde duruyor). Tüm birim ve uçtan uca testler yeniden çalıştırıldı (sonuçlar TESTS.md’de); ekran görüntüleri ve afiş yeniden üretilip gözle kontrol edildi. |
| **Tespit edilen sorunlar** | (1) İlk logo denemesinde şehir silueti kalkanın içinde çok küçük kaldı ve alt yarı boştu → siluet büyütüldü, kalkan şekliyle kırpıldı, altına yansıma çizgileri eklendi. (2) Kubbeden kopuk duran bir anten çizgisi tuhaf görünüyordu → kubbenin tepesine taşındı. (3) Yeni yatay logo eskisinden geniş olduğu için PNG’ler yanlış en-boy oranında kalabilirdi → çıktı boyutu 2298×600 yapıldı. (4) Tanıtım sitesindeki iki satırlı başlık eski sloganı `<br>` ile böldüğü için toplu değiştirmede atlanmıştı → aramada yakalanıp elle düzeltildi. |
| **Takımın yapması gereken** | Yeni logoyu ve slogan hikâyesini kendi cümlelerinizle anlatabilmek (SUNUM_KAYNAK.md Slayt 1, PALET.md “İsmin hikâyesi”). |

---

## Yapay zekâyı doğru yönlendirmek için çıkardığımız dersler

1. **Kısa prompt = yapay zekâ senin yerine karar verir.** Hedef, kısıt ve başarı ölçütü yaz.
2. **Ölç, sonra güven.** En büyük hata (64.111 yanlış alarm) yalnızca ölçülünce görüldü.
3. **Ekran görüntüsüne bak.** Kodu okuyarak bulunmayan 3 hata görüntüde hemen fark edildi.
4. **Testin de hatası olabilir.** Kalan bir test her zaman uygulama hatası değildir; nedenini oku.
5. **Güvenlik iddiasını test et.** “innerHTML kullanmıyoruz” demek yetmez; Trusted Types ile tarayıcıya zorlatıp test ettik (E03).

---

## 📝 Takımın kendi promptları (ŞABLON — kendiniz doldurun)

Kodu anlamak ve geliştirmek için kendi yazdığınız promptları buraya ekleyin. Önerilen başlangıç promptları (henüz **kullanılmadı**, örnek olarak duruyor):
- “`app/js/detector.js` içindeki `check()` fonksiyonunu 15 yaşındaki birine anlatır gibi satır satır açıkla.”
- “KalkanKent’in giriş sistemine bir saldırgan gözüyle bak: istemci tarafı olduğu için hangi yollarla atlatılabilir?”
- “Analizöre yeni bir dolandırıcılık kalıbı (ör. sahte HGS borcu) ekle ve bunun için bir birim testi yaz.”

| # | Araç | Verilen prompt (birebir) | Amaç | Sonucun değerlendirmesi | Tespit edilen hata | Takımın yaptığı değişiklik |
|---|---|---|---|---|---|---|
| T1 | | | | | | |
| T2 | | | | | | |
| T3 | | | | | | |
