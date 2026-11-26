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
