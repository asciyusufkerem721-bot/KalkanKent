# 🎨 KalkanKent — Marka Rehberi

## Ad, slogan, ses
- **Ad:** KalkanKent — *Kalkan* + *Kent*. Tek kelime, iki büyük K: **K**alkan**K**ent (ikinci K, kelimenin iki parçasını ayırır). Alan adlarında ve dosya adlarında küçük harf: `kalkankent`.
- **Slogan:** “Şehrin görünmez kalkanı.”
- **İkincil satır (isteğe bağlı):** Vatandaşı ve altyapıyı birlikte koruyan akıllı şehir güvenliği
- **İsmin hikâyesi:** Kalkan, saldırıyı karşılayan ama kendisi saldırmayan bir korumadır. KalkanKent bu kalkanı tek bir kişiye değil, bütün şehre — cebindeki telefondan kavşaktaki trafik ışığına kadar — gerer. “Görünmez” çünkü vatandaş onu fark etmez: veri toplamaz, yormaz, yalnızca gerektiğinde uyarır.
- **Takım:** Takım Kalkan · Kurgusal şehir: Yenikent
- **Ses tonu:** Sakin, net, korkutmadan uyaran. “Tehlikedesiniz!” değil, “Bu bağlantı resmî adres değil; açmayın.”

## Logo
| Dosya | Kullanım |
|---|---|
| `logo-yatay.svg` / `logo-yatay.png` | Koyu zeminde ana logo |
| `logo-yatay-seffaf.png` | Şeffaf arka planlı (koyu zemin) |
| `logo-yatay-acik.svg` / `logo-yatay-acik.png` | Açık (beyaz) zeminde |
| `icon.svg`, `logo-isaret-1024.png` | Yalnız işaret (kalkan + şehir silueti + kesikli “görünmez kalkan” kubbesi) |
| `favicon.svg`, `favicon-32.png`, `favicon-16.png`, `/favicon.ico` | Tarayıcı sekmesi |
| `icon-192.png`, `icon-512.png`, `icon-180.png`, `icon-maskable-*.{svg,png}` | PWA / ana ekran simgesi |

Logodaki yazı vektöre çevrilmiştir; yazı tipi yüklü olmayan bilgisayarda da aynı görünür. Logo çevresinde en az işaret yüksekliğinin ¼’ü kadar boşluk bırakın; logoyu esnetmeyin, döndürmeyin, renklerini değiştirmeyin.

## Renk paleti
| Ad | HEX | Kullanım |
|---|---|---|
| Derin Gece | `#07111F` | Ana arka plan |
| Kent Laciverti | `#0E1C30` | Kartlar |
| Kart üstü | `#14263F` | Kart içi yüzeyler |
| Çizgi | `#1F3556` | Kenarlıklar |
| **Kalkan Turkuazı** | `#19D3C5` | Ana vurgu, güvenli eylemler, logo |
| Sinyal Mavisi | `#3D8BFF` | Bilgi, bağlantılar, logo geçişi |
| Uyarı Amberi | `#FFB020` | “Dikkat” seviyesi |
| Turuncu | `#FF7A45` | “Yüksek” seviyesi |
| Tehdit Kırmızısı | `#FF4D5E` | “Kritik”, saldırı |
| Güven Yeşili | `#2ED47A` | Normal, doğrulandı |
| Bulut Beyazı | `#EAF2FF` | Ana metin |
| Metin 2 / Metin 3 | `#9DB0CC` / `#6B809F` | İkincil metin |

Risk renkleri her zaman metin ve simgeyle birlikte kullanılır (renk körlüğü için yalnız renge güvenilmez). Bulut Beyazı metnin Derin Gece üzerindeki kontrastı WCAG AA’nın çok üstündedir.

## Yazı tipleri (SIL Open Font License, yerel olarak paketlendi)
- **Space Grotesk** — başlıklar, logo
- **Inter** — gövde metni
- **JetBrains Mono** — kod, ölçüm değerleri, alan adları
Türkçe karakter alt kümeleri `assets/fonts/` içinde; lisanslar `OFL-*.txt`.

## Afiş
`afis.svg` (vektör) ve `afis.png` (A3, 2480×3508 px, 300 dpi’ye uygun). Yeniden üretmek: `python3 tools/build_poster.py && python3 tools/render_png.py poster`.
