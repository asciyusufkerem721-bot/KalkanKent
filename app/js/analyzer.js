/*
 * KalkanKent — Şüpheli Mesaj Analizörü (kural tabanlı, açıklanabilir)
 * ---------------------------------------------------------------
 * Bu modül SMS / e-posta / bağlantı / QR içeriği metnini inceler ve
 * her kuralın neden puan verdiğini açıklayan bir risk raporu üretir.
 * Saf (pure) fonksiyonlardan oluşur: DOM'a dokunmaz, ağ isteği yapmaz,
 * girilen metni hiçbir yere kaydetmez. Hem tarayıcıda hem Node.js
 * testlerinde çalışır (UMD kalıbı).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else { root.KK = root.KK || {}; root.KK.analyzer = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MAX_LEN = 2000;

  /* ---------- 1) Türkçe normalizasyon (uzunluk korunur) ---------- */
  var DEACCENT = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u' };
  function normalize(text) {
    var out = '';
    for (var i = 0; i < text.length; i++) {
      var c = text[i].toLocaleLowerCase('tr-TR');
      c = c.length ? c[0] : text[i];
      out += DEACCENT[c] || c;
    }
    return out; // out.length === text.length (vurgulama için indeksler korunur)
  }

  /* ---------- 2) Girdi doğrulama ---------- */
  function validateInput(raw) {
    if (typeof raw !== 'string') return { ok: false, error: 'Geçersiz veri türü.' };
    // Kontrol karakterlerini temizle (sekme ve satır sonu hariç)
    var cleaned = raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200D\u2060\uFEFF]/g, '');
    if (!cleaned.trim().length) return { ok: false, error: 'Lütfen analiz edilecek bir metin girin.' };
    if (cleaned.length > MAX_LEN) return { ok: false, error: 'Metin en fazla ' + MAX_LEN + ' karakter olabilir (şu an ' + cleaned.length + ').' };
    if (cleaned.trim().length < 4) return { ok: false, error: 'Metin çok kısa; en az 4 karakter girin.' };
    var hiddenRemoved = raw.length - cleaned.length;
    return { ok: true, value: cleaned, hiddenRemoved: hiddenRemoved };
  }

  /* ---------- 3) Bilgi tabanı ---------- */
  var BRANDS = [
    { name: 'e-Devlet', keys: ['turkiye', 'edevlet', 'turkiyegov'], official: ['turkiye.gov.tr'], cat: 'kamu' },
    { name: 'PTT', keys: ['ptt', 'pttkargo'], official: ['ptt.gov.tr', 'pttavm.com'], cat: 'kargo' },
    { name: 'Yurtiçi Kargo', keys: ['yurtici', 'yurticikargo'], official: ['yurticikargo.com'], cat: 'kargo' },
    { name: 'Aras Kargo', keys: ['araskargo'], official: ['araskargo.com.tr'], cat: 'kargo' },
    { name: 'MNG Kargo', keys: ['mngkargo'], official: ['mngkargo.com.tr'], cat: 'kargo' },
    { name: 'Ziraat Bankası', keys: ['ziraat', 'ziraatbank'], official: ['ziraatbank.com.tr'], cat: 'banka' },
    { name: 'Garanti BBVA', keys: ['garanti', 'garantibbva'], official: ['garantibbva.com.tr'], cat: 'banka' },
    { name: 'İş Bankası', keys: ['isbank'], official: ['isbank.com.tr'], cat: 'banka' },
    { name: 'Akbank', keys: ['akbank'], official: ['akbank.com'], cat: 'banka' },
    { name: 'Yapı Kredi', keys: ['yapikredi'], official: ['yapikredi.com.tr'], cat: 'banka' },
    { name: 'Gelir İdaresi', keys: ['gib', 'ivd'], official: ['gib.gov.tr'], cat: 'kamu' },
    { name: 'SGK', keys: ['sgk'], official: ['sgk.gov.tr'], cat: 'kamu' },
    { name: 'Trendyol', keys: ['trendyol'], official: ['trendyol.com'], cat: 'alisveris' },
    { name: 'Hepsiburada', keys: ['hepsiburada'], official: ['hepsiburada.com'], cat: 'alisveris' },
    { name: 'Yenikent Belediyesi (kurgusal)', keys: ['yenikent'], official: ['yenikent.bel.tr'], cat: 'kamu' }
  ];
  var SHORTENERS = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'cutt.ly', 'shorturl.at', 'rebrand.ly', 't.ly', 's.id', 'ow.ly', 'rb.gy', 'tiny.cc', 'v.gd', 'bl.ink', 'shorte.st', 'clck.ru', 'qr.link'];
  var RISKY_TLDS = ['xyz', 'top', 'click', 'live', 'icu', 'online', 'site', 'shop', 'rest', 'cfd', 'sbs', 'buzz', 'tk', 'ml', 'ga', 'cf', 'gq', 'vip', 'support', 'help', 'pw', 'cc', 'ws', 'link', 'club', 'info'];
  var SECOND_LEVEL_TR = ['gov', 'com', 'bel', 'org', 'edu', 'k12', 'net', 'gen', 'av', 'tsk', 'pol', 'web', 'biz', 'info', 'tv'];
  // Sık görülen sahte karakterler (homoglif) → Latin karşılıkları
  var CONFUSABLES = {
    'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x', 'і': 'i', 'ј': 'j', 'ԁ': 'd', 'ѕ': 's', 'һ': 'h', 'ӏ': 'l', 'к': 'k', 'м': 'm', 'т': 't', 'в': 'b', 'н': 'h',
    'ο': 'o', 'α': 'a', 'ν': 'v', 'ι': 'i', 'κ': 'k', 'ρ': 'p', 'τ': 't', 'ε': 'e', 'υ': 'u',
    'ɡ': 'g', 'ı': 'i', 'ℓ': 'l', 'ｏ': 'o', 'ａ': 'a', 'ｅ': 'e'
  };
  var DIGIT_SWAP = { '0': 'o', '1': 'l', '3': 'e', '4': 'a', '5': 's', '7': 't' };

  // Anahtar kelime kuralları: normalize edilmiş metin üzerinde aranır
  var KEYWORD_RULES = [
    { id: 'urgency', label: 'Aciliyet / panik dili', points: 12, max: 20, sev: 'orta',
      words: ['acil', 'hemen', 'derhal', 'son gun', 'son uyari', '24 saat', '48 saat', 'askiya', 'bloke', 'iptal edilecek', 'kapatilacak', 'son firsat', 'bugun icinde', 'aksi takdirde', 'gecikme'],
      why: 'Dolandırıcılar düşünmenizi engellemek için zaman baskısı kurar.' },
    { id: 'credentials', label: 'Kişisel / finansal bilgi talebi', points: 22, max: 30, sev: 'yuksek',
      words: ['sifre', 'parola', 'tc kimlik', 'kimlik no', 'kart numara', 'kart bilgi', 'cvv', 'cvc', 'son kullanma', 'dogrulama kodu', 'sms kodu', 'onay kodu', 'tek kullanimlik', 'iban', 'musteri numara', 'internet bankacilig'],
      why: 'Kurumlar şifre, kart bilgisi veya doğrulama kodunu SMS/e-posta ile asla istemez.' },
    { id: 'payment', label: 'Ödeme / ücret talebi', points: 12, max: 18, sev: 'orta',
      words: ['odeme', 'ucreti', 'ucretini', 'gumruk', 'borcunuz', 'borc', 'tahsil', 'tl yatir', 'iade', 'aidat', 'fatura', 'vergi borcu', 'trafik cezasi', 'tl odeyin'],
      why: 'Küçük “gümrük/kargo/iade” ödemeleri kart bilgisini çalmak için kullanılan klasik yemdir.' },
    { id: 'lure', label: 'Ödül / hediye yemi', points: 14, max: 18, sev: 'orta',
      words: ['kazandiniz', 'tebrikler', 'hediye', 'odul', 'cekilis', 'ucretsiz', 'bedava', 'puan kazan', 'bonus', 'sizi sectik'],
      why: 'Beklenmedik ödül vaatleri, tıklatmak için kullanılan duygusal yemdir.' },
    { id: 'impersonation', label: 'Kurum adı kullanımı', points: 8, max: 12, sev: 'dusuk',
      words: ['e-devlet', 'edevlet', 'ptt', 'kargo', 'banka', 'vergi', 'sgk', 'emniyet', 'polis', 'savcilik', 'masak', 'belediye', 'gelir idaresi', 'hgs', 'ogs', 'turkcell', 'vodafone'],
      why: 'Mesaj güvenilir bir kurum gibi görünmeye çalışıyor; kurum adını kullanmak tek başına suç değildir ama bağlantıyla birleşince risklidir.' },
    { id: 'threat', label: 'Tehdit / yasal korkutma', points: 14, max: 18, sev: 'orta',
      words: ['yasal islem', 'icra', 'dava', 'haciz', 'ceza', 'gozalti', 'sorusturma', 'tutuklama', 'mahkeme'],
      why: 'Yasal işlem tehdidi, kurbanı korkutarak hızlı hareket ettirmeye yöneliktir.' },
    { id: 'offchannel', label: 'Resmî olmayan kanala yönlendirme', points: 10, max: 12, sev: 'orta',
      words: ['whatsapp', 'telegram', 'bu numaraya yaz', 'bizi arayin', 'apk', 'uygulamayi indir', 'linke tikla', 'linke tiklayin', 'baglantiya tiklayin', 'tiklayiniz'],
      why: 'Resmî kurumlar sizi WhatsApp/Telegram’a veya bilinmeyen uygulama (APK) indirmeye yönlendirmez.' },
    { id: 'dangerous_file', label: 'Tehlikeli dosya türü', points: 25, max: 25, sev: 'yuksek',
      words: ['.apk', '.exe', '.scr', '.bat', '.js ', '.vbs', '.jar', '.msi', '.zip', '.rar', '.iso'],
      why: 'Bu dosya türleri cihazınıza zararlı yazılım kurabilir.' }
  ];

  /* ---------- 4) Yardımcılar ---------- */
  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length; if (!b.length) return a.length;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[b.length];
  }

  // Alan adının "iskeleti": homoglif ve rakam hilelerini Latin harfe çevirir
  function skeleton(label) {
    var s = '';
    for (var i = 0; i < label.length; i++) {
      var c = label[i];
      s += CONFUSABLES[c] || DIGIT_SWAP[c] || c;
    }
    return s.replace(/rn/g, 'm').replace(/vv/g, 'w').replace(/-/g, '');
  }

  function registrableDomain(host) {
    var parts = host.split('.').filter(Boolean);
    if (parts.length >= 3 && parts[parts.length - 1] === 'tr' && SECOND_LEVEL_TR.indexOf(parts[parts.length - 2]) >= 0) {
      return parts.slice(-3).join('.');
    }
    return parts.slice(-2).join('.');
  }

  function isOfficial(host, off) { return host === off || host.slice(-(off.length + 1)) === '.' + off; }

  function toPunycode(host) {
    try {
      if (typeof URL === 'function') return new URL('http://' + host).hostname;
    } catch (e) { /* geçersiz alan adı */ }
    return null;
  }

  var URL_RE = /(?:(?:https?|hxxps?|ftp):\/\/[^\s<>"'`]+)|(?:www\.[^\s<>"'`]+)|(?:(?<![\p{L}\p{N}@.\-\/])(?:[\p{L}\p{N}-]+\.)+(?:com|net|org|info|biz|xyz|top|click|live|icu|online|site|shop|rest|cfd|link|club|tk|ml|ga|cf|gq|ru|cn|io|co|me|ly|gl|gd|at|id|tr|app|dev|sbs|buzz|support|help|vip|cc|ws|pw)(?![\p{L}\p{N}-])(?:\/[^\s<>"'`]*)?)/giu;
  var EMAIL_RE = /[\p{L}\p{N}._%+-]+@((?:[\p{L}\p{N}-]+\.)+[\p{L}]{2,})/giu;
  var IPV4_RE = /^\d{1,3}(?:\.\d{1,3}){3}$/;

  function extractUrls(text) {
    var res = [], m;
    URL_RE.lastIndex = 0;
    while ((m = URL_RE.exec(text)) !== null) {
      var raw = m[0].replace(/[.,;:!?)\]}'"»]+$/, '');
      res.push({ raw: raw, index: m.index });
      if (res.length >= 20) break; // DoS önlemi: en fazla 20 bağlantı incelenir
    }
    return res;
  }

  function parseUrl(raw) {
    var s = raw.trim();
    var scheme = '';
    var sm = /^([a-z][a-z0-9+.-]*):\/\//i.exec(s);
    if (sm) { scheme = sm[1].toLowerCase(); s = s.slice(sm[0].length); }
    var slash = s.search(/[\/?#]/);
    var authority = slash >= 0 ? s.slice(0, slash) : s;
    var path = slash >= 0 ? s.slice(slash) : '';
    var userinfo = '';
    var at = authority.lastIndexOf('@');
    if (at >= 0) { userinfo = authority.slice(0, at); authority = authority.slice(at + 1); }
    var host = authority.replace(/:\d+$/, '').toLowerCase().replace(/\.$/, '');
    return { scheme: scheme, userinfo: userinfo, host: host, path: path };
  }

  /* ---------- 5) Bağlantı analizi ---------- */
  function analyzeUrl(raw) {
    var u = parseUrl(raw);
    var f = []; // bulgular
    var host = u.host;
    var reg = registrableDomain(host);
    var tld = host.split('.').pop();
    var officialBrand = null;

    BRANDS.forEach(function (b) { b.official.forEach(function (o) { if (isOfficial(host, o)) officialBrand = b; }); });

    if (u.scheme === 'hxxp' || u.scheme === 'hxxps') f.push(['defanged', 'Etkisizleştirilmiş bağlantı (hxxp)', 0, 'dusuk', 'Bağlantı güvenlik amacıyla bozulmuş yazılmış; tıklanamaz. Yine de içeriğine bakıyoruz.']);
    if (u.scheme === 'http') f.push(['no_tls', 'Şifrelenmemiş bağlantı (http)', 8, 'dusuk', 'Adres https yerine http kullanıyor; veriler açık metin gider.']);
    if (u.userinfo) f.push(['userinfo', 'Adreste “@” hilesi', 30, 'yuksek', '“' + u.userinfo + '@” kısmı sizi yanıltmak içindir; asıl gidilen adres: ' + host]);
    if (IPV4_RE.test(host)) f.push(['ip_host', 'Alan adı yerine IP adresi', 25, 'yuksek', 'Meşru kurumlar sizi çıplak IP adresine yönlendirmez.']);
    if (SHORTENERS.indexOf(reg) >= 0 || SHORTENERS.indexOf(host) >= 0) f.push(['shortener', 'Kısaltılmış bağlantı', 18, 'orta', reg + ' gerçek hedefi gizler. Açmadan önce hedefi bilmek mümkün değil.']);
    if (/(^|\.)xn--/.test(host)) f.push(['punycode', 'Punycode (xn--) alan adı', 25, 'yuksek', 'Alan adı Latin olmayan karakterler içeriyor; görünüşte tanıdık bir adresi taklit ediyor olabilir.']);

    // Homoglif: Latin olmayan ama Latin harfe benzeyen karakterler
    var confusableChars = [];
    for (var i = 0; i < host.length; i++) {
      var ch = host[i];
      if (ch.charCodeAt(0) > 127 && CONFUSABLES[ch] && confusableChars.indexOf(ch) < 0) confusableChars.push(ch);
    }
    if (confusableChars.length) {
      var puny = toPunycode(host);
      f.push(['homoglyph', 'Benzer karakter (homoglif) saldırısı', 40, 'kritik',
        'Adreste Latin harfi gibi görünen farklı alfabe karakterleri var (' + confusableChars.map(function (c) { return '“' + c + '” U+' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'); }).join(', ') + ').' + (puny && puny !== host ? ' Tarayıcı bu adresi gerçekte “' + puny + '” olarak görür.' : '')]);
    } else if (/[^\x00-\x7F]/.test(host)) {
      f.push(['idn', 'Uluslararası karakterli alan adı', 10, 'dusuk', 'Alan adında Türkçe/özel karakter var; meşru olabilir ama dikkatle kontrol edin.']);
    }

    if (!officialBrand) {
      var regLabel = reg.split('.')[0];
      var hostSkel = skeleton(host.replace(/\./g, ' '));
      var regSkel = skeleton(regLabel);
      var hit = null;
      BRANDS.forEach(function (b) {
        if (hit) return;
        b.official.forEach(function (o) {
          if (hit) return;
          var oLabel = o.split('.')[0];
          // a) resmî alan adı, sahte alan adının alt alan adı olarak gizlenmiş
          if (host.indexOf(o + '.') === 0 || host.indexOf('.' + o + '.') >= 0 || host.indexOf(o.replace(/\./g, '-')) >= 0) {
            hit = ['subdomain_trick', 'Resmî adres alt alan adına gizlenmiş', 35, 'kritik', '“' + o + '” yazısı adresin başında görünüyor ama asıl site “' + reg + '”. Bu, ' + b.name + ' taklididir.'];
            return;
          }
          // b) yazım hatası / benzer alan adı (typosquatting)
          var d = levenshtein(regSkel, oLabel);
          if (regLabel !== oLabel && oLabel.length >= 4 && (d <= 2 || regSkel === oLabel)) {
            hit = ['lookalike', 'Benzer alan adı (yazım taklidi)', 35, 'kritik', '“' + reg + '” resmî “' + o + '” adresine çok benziyor (fark: ' + Math.max(d, 1) + ' karakter). ' + b.name + ' taklidi olabilir.'];
          }
        });
        if (hit) return;
        // c) marka adı geçiyor ama alan adı resmî değil
        b.keys.forEach(function (k) {
          if (hit || k.length < 4) return;
          if (hostSkel.indexOf(k) >= 0) hit = ['brand_in_domain', 'Marka adı içeren resmî olmayan alan adı', 28, 'yuksek', 'Adreste “' + k + '” geçiyor ama ' + b.name + ' kurumunun resmî adresi ' + b.official.join(' / ') + '.'];
        });
      });
      if (hit) f.push(hit);
      if (RISKY_TLDS.indexOf(tld) >= 0) f.push(['risky_tld', 'Riskli uzantı (.' + tld + ')', 12, 'orta', '.' + tld + ' uzantısı ucuz ve kolay alındığı için oltalamada sık kullanılır.']);
      if (host.split('.').length >= 5) f.push(['deep_subdomain', 'Çok katmanlı alt alan adı', 8, 'dusuk', 'Uzun alt alan adı zinciri gerçek adresi gizlemek için kullanılabilir.']);
      if ((host.match(/-/g) || []).length >= 3) f.push(['many_hyphens', 'Çok sayıda tire', 6, 'dusuk', 'Örn. “odeme-sorgu-guvenli-giris” gibi adresler sahte sitelerde yaygındır.']);
    }
    if (raw.length > 120) f.push(['long_url', 'Çok uzun bağlantı', 5, 'dusuk', 'Uzun adresler asıl hedefi gizleyebilir.']);
    if (/%[0-9a-f]{2}/i.test(u.path) && (u.path.match(/%/g) || []).length > 4) f.push(['encoded', 'Kodlanmış karakterler', 6, 'dusuk', 'Adreste çok sayıda %xx kodu var; içerik gizleniyor olabilir.']);

    var findings = f.map(function (x) { return { id: x[0], label: x[1], points: x[2], severity: x[3], detail: x[4] }; });
    var score = findings.reduce(function (s, x) { return s + x.points; }, 0);
    return { raw: raw, host: host, registrable: reg, scheme: u.scheme, official: officialBrand ? officialBrand.name : null, findings: findings, score: Math.min(100, score) };
  }

  /* ---------- 6) QR içeriğine özel kontroller ---------- */
  function analyzeQrPayload(text) {
    var t = text.trim();
    var low = t.toLowerCase();
    var f = [];
    if (/^(javascript|data|file|vbscript|intent):/i.test(t)) f.push(['qr_scheme', 'Tehlikeli QR şeması', 80, 'kritik', 'QR kod “' + low.split(':')[0] + ':” ile başlıyor; tarayıcıda kod çalıştırmaya veya dosya açmaya çalışabilir.']);
    if (/^wifi:/i.test(t)) {
      if (/t:nopass/i.test(t) || /t:;/i.test(t)) f.push(['qr_wifi_open', 'Şifresiz Wi-Fi ağı', 18, 'orta', 'QR sizi şifresiz bir ağa bağlıyor; trafiğiniz izlenebilir (sahte erişim noktası riski).']);
      else if (/t:wep/i.test(t)) f.push(['qr_wifi_wep', 'Zayıf Wi-Fi şifrelemesi (WEP)', 12, 'orta', 'WEP dakikalar içinde kırılabilen eski bir yöntemdir.']);
    }
    if (/^(tel|sms|smsto):/i.test(t)) {
      if (/(tel|sms|smsto):\+?(90)?0?900/i.test(t)) f.push(['qr_premium', 'Ücretli hat (0900) yönlendirmesi', 30, 'yuksek', 'QR sizi yüksek ücretli bir numarayı aramaya/mesaj atmaya yönlendiriyor.']);
      else f.push(['qr_call', 'Arama / SMS başlatan QR', 6, 'dusuk', 'QR otomatik arama veya SMS başlatıyor; numarayı kontrol edin.']);
    }
    return f.map(function (x) { return { id: x[0], label: x[1], points: x[2], severity: x[3], detail: x[4] }; });
  }

  /* ---------- 7) E-postaya özel kontroller ---------- */
  function analyzeEmailHeaders(text) {
    var f = [];
    var from = /^(?:kimden|from|g[öo]nderen)\s*:\s*(.+)$/im.exec(text);
    var reply = /^(?:yan[ıi]tla|reply-to)\s*:\s*(.+)$/im.exec(text);
    function dom(line) { var m = /@([\w.-]+)/.exec(line || ''); return m ? m[1].toLowerCase() : null; }
    var fd = from ? dom(from[1]) : null, rd = reply ? dom(reply[1]) : null;
    if (fd && rd && registrableDomain(fd) !== registrableDomain(rd)) {
      f.push({ id: 'reply_mismatch', label: 'Yanıt adresi farklı', points: 28, severity: 'yuksek', detail: 'Gönderen “' + fd + '” ama yanıtlar “' + rd + '” adresine gidiyor.' });
    }
    return f;
  }

  /* ---------- 8) Ana analiz ---------- */
  function analyze(rawText, mode) {
    var v = validateInput(rawText);
    if (!v.ok) return { ok: false, error: v.error };
    var text = v.value;
    mode = mode || 'sms';
    var norm = normalize(text);
    var findings = [];
    var highlights = []; // {start,end,ruleId}
    var categories = {};

    if (v.hiddenRemoved > 0) findings.push({ id: 'hidden_chars', label: 'Görünmez karakterler', points: 10, severity: 'orta', detail: v.hiddenRemoved + ' adet görünmez/kontrol karakteri temizlendi. Filtreleri atlatmak için kullanılabilir.' });

    // Anahtar kelime kuralları
    KEYWORD_RULES.forEach(function (rule) {
      var matched = [], seen = [];
      rule.words.forEach(function (w) {
        var idx = norm.indexOf(w);
        while (idx >= 0) {
          highlights.push({ start: idx, end: idx + w.trim().length, rule: rule.id });
          // Kullanıcıya metindeki ORİJİNAL yazımı göster (ör. “ödeme”, “gümrük”)
          if (seen.indexOf(w.trim()) < 0) { seen.push(w.trim()); matched.push(text.substr(idx, w.trim().length)); }
          idx = norm.indexOf(w, idx + w.length);
        }
      });
      if (matched.length) {
        var pts = Math.min(rule.max, rule.points + (matched.length - 1) * 3);
        var shown = matched.slice(0, 4).map(function (w) { return '“' + w + '”'; }).join(', ');
        findings.push({ id: rule.id, label: rule.label, points: pts, severity: rule.sev, detail: rule.why + ' Bulunan: ' + shown + (matched.length > 4 ? ' …' : '') });
      }
    });

    // Kategori tahmini (raporlama ve belediye radarı için)
    if (/kargo|ptt|gumruk|teslimat|paket|gonderi/.test(norm)) categories.kargo = 1;
    if (/banka|kart|iban|hesab|kredi|bankacilig/.test(norm)) categories.banka = 1;
    if (/e-devlet|edevlet|vergi|sgk|ceza|emniyet|savcilik|belediye|hgs|gib/.test(norm)) categories.kamu = 1;
    if (/kazandiniz|hediye|odul|cekilis|bonus/.test(norm)) categories.odul = 1;

    // Büyük harf ve ünlem yoğunluğu
    var letters = text.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü]/g, '');
    var upper = text.replace(/[^A-ZÇĞİÖŞÜ]/g, '');
    if (letters.length >= 20 && upper.length / letters.length > 0.6) findings.push({ id: 'shouting', label: 'Büyük harfle bağırma', points: 6, severity: 'dusuk', detail: 'Metnin %' + Math.round(upper.length / letters.length * 100) + '’i büyük harf; panik yaratma taktiği.' });
    if (/!{3,}/.test(text)) findings.push({ id: 'exclaim', label: 'Aşırı ünlem', points: 4, severity: 'dusuk', detail: 'Art arda ünlem işaretleri baskı kurmak için kullanılır.' });

    // Bağlantılar
    var urls = extractUrls(text).map(function (u) { var a = analyzeUrl(u.raw); a.index = u.index; return a; });
    // E-posta adresleri (gönderen alan adı kontrolü)
    EMAIL_RE.lastIndex = 0; var em, emailDomains = [];
    while ((em = EMAIL_RE.exec(text)) !== null && emailDomains.length < 10) emailDomains.push(em[1].toLowerCase());
    emailDomains.forEach(function (d) {
      if (urls.some(function (u) { return u.host === d; })) return;
      var a = analyzeUrl('mailto://' + d);
      a.raw = d; a.isEmail = true;
      if (a.findings.length || a.official) urls.push(a);
    });

    var urlPoints = 0, worstUrl = null;
    urls.forEach(function (u) { if (!worstUrl || u.score > worstUrl.score) worstUrl = u; });
    if (worstUrl && worstUrl.score > 0) {
      urlPoints = worstUrl.score;
      worstUrl.findings.forEach(function (x) { findings.push({ id: 'url_' + x.id, label: x.label, points: x.points, severity: x.severity, detail: x.detail, url: worstUrl.raw }); });
      if (urls.length > 1) {
        var others = urls.filter(function (u) { return u !== worstUrl && u.score >= 25; }).length;
        if (others) findings.push({ id: 'multi_bad_urls', label: 'Birden fazla şüpheli bağlantı', points: 8, severity: 'orta', detail: others + ' ek şüpheli bağlantı bulundu.' });
      }
    }
    if (mode === 'qr') analyzeQrPayload(text).forEach(function (x) { findings.push(x); });
    if (mode === 'eposta') analyzeEmailHeaders(text).forEach(function (x) { findings.push(x); });

    // Kombinasyon kuralı: klasik oltalama kalıbı
    var has = function (id) { return findings.some(function (x) { return x.id === id; }); };
    var hasLink = urls.length > 0;
    var riskyLink = urls.some(function (u) { return u.score >= 18; });
    if ((has('impersonation') || urls.some(function (u) { return u.findings.some(function (x) { return /lookalike|brand_in_domain|subdomain_trick|homoglyph/.test(x.id); }); })) && hasLink && (has('urgency') || has('credentials') || has('payment'))) {
      findings.push({ id: 'combo_phishing', label: 'Klasik oltalama kalıbı', points: 15, severity: 'yuksek', detail: 'Kurum taklidi + bağlantı + baskı/ödeme/bilgi talebi birlikte görülüyor. Bu üçlü, dolandırıcılık SMS’lerinin en tipik imzasıdır.' });
    }

    // Güven sinyali: tüm bağlantılar resmî ve bilgi talebi yok
    var allOfficial = hasLink && urls.every(function (u) { return !!u.official && u.findings.every(function (x) { return x.points < 10; }); });
    if (allOfficial && !has('credentials') && !has('dangerous_file')) {
      findings.push({ id: 'official_domain', label: 'Resmî alan adı doğrulandı', points: -20, severity: 'guven', detail: 'Bağlantı(lar) ' + urls.map(function (u) { return u.official; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).join(', ') + ' resmî adresine gidiyor. Yine de adresi tarayıcıya kendiniz yazmak en güvenlisidir.' });
    }

    var score = findings.reduce(function (s, x) { return s + x.points; }, 0);
    score = Math.max(0, Math.min(100, Math.round(score)));
    var level = scoreToLevel(score);
    var cat = Object.keys(categories)[0] || 'genel';
    findings.sort(function (a, b) { return b.points - a.points; });

    return {
      ok: true, mode: mode, score: score, level: level, findings: findings, urls: urls,
      category: cat, categories: Object.keys(categories), highlights: mergeRanges(highlights),
      text: text, advice: buildAdvice(level, findings, cat, riskyLink)
    };
  }

  function mergeRanges(r) {
    r.sort(function (a, b) { return a.start - b.start; });
    var out = [];
    r.forEach(function (x) {
      var last = out[out.length - 1];
      if (last && x.start <= last.end) { last.end = Math.max(last.end, x.end); }
      else out.push({ start: x.start, end: x.end, rule: x.rule });
    });
    return out;
  }

  function scoreToLevel(score) {
    if (score >= 75) return { id: 'kritik', label: 'Kritik risk', short: 'KRİTİK', color: '#FF4D5E' };
    if (score >= 50) return { id: 'yuksek', label: 'Yüksek risk', short: 'YÜKSEK', color: '#FF7A45' };
    if (score >= 25) return { id: 'orta', label: 'Dikkat', short: 'DİKKAT', color: '#FFB020' };
    return { id: 'dusuk', label: 'Düşük risk', short: 'DÜŞÜK', color: '#2ED47A' };
  }

  function buildAdvice(level, findings, cat, riskyLink) {
    var a = [];
    var has = function (id) { return findings.some(function (x) { return x.id === id || x.id === 'url_' + id; }); };
    if (level.id === 'dusuk') a.push('Belirgin bir dolandırıcılık izi bulunmadı. Yine de beklemediğiniz bir mesajsa kurumu resmî kanaldan doğrulayın.');
    if (riskyLink) a.push('Bağlantıya tıklamayın. Kuruma ait adresi tarayıcıya kendiniz yazarak girin.');
    if (has('credentials')) a.push('Şifre, kart bilgisi veya SMS doğrulama kodunu kimseyle paylaşmayın — banka ve kamu kurumları bunu asla istemez.');
    if (has('payment') && cat === 'kargo') a.push('Kargo durumunu yalnızca firmanın resmî uygulaması/sitesi üzerinden takip numarasıyla sorgulayın.');
    if (cat === 'kamu') a.push('Kamu işlemleri için yalnızca turkiye.gov.tr adresini veya e-Devlet uygulamasını kullanın.');
    if (cat === 'banka') a.push('Şüphe varsa kartınızın arkasındaki numaradan bankanızı arayın.');
    if (has('dangerous_file') || has('offchannel')) a.push('Bilinmeyen kaynaklardan uygulama (APK) veya dosya indirmeyin.');
    if (has('homoglyph') || has('lookalike') || has('subdomain_trick')) a.push('Adres tanıdık görünse de sahte. Yer imlerinizdeki resmî adresi kullanın.');
    if (level.id === 'kritik' || level.id === 'yuksek') a.push('Mesajı silin, numarayı engelleyin ve “Belediyeye anonim bildir” ile diğer vatandaşları koruyun. Bilgi verdiyseniz hemen bankanızı arayıp kartınızı kapattırın.');
    return a;
  }

  return {
    MAX_LEN: MAX_LEN, analyze: analyze, analyzeUrl: analyzeUrl, extractUrls: extractUrls, parseUrl: parseUrl,
    normalize: normalize, validateInput: validateInput, levenshtein: levenshtein, skeleton: skeleton,
    registrableDomain: registrableDomain, scoreToLevel: scoreToLevel, BRANDS: BRANDS
  };
});
