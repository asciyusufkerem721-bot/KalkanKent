/*
 * KalkanKent — Vatandaş Kalkanı ekranları
 *  1) Şüpheli mesaj analizi   2) Dijital hijyen skoru   3) Farkındalık testi
 * Gizlilik: Analiz edilen metin hiçbir yere kaydedilmez/gönderilmez. "Belediyeye
 * anonim bildir" seçilirse yalnızca {kategori, risk seviyesi, mahalle, saate yuvarlanmış zaman}
 * paylaşılır — mesaj metni, numara veya bağlantı paylaşılmaz.
 */
(function (root) {
  'use strict';
  var KK = root.KK, ui = KK.ui, el = ui.el;

  var MAHALLELER = ['Gül', 'Lale', 'Çınar', 'Martı', 'Yıldız', 'Liman', 'Teknopark', 'Eski Çarşı'];
  var CAT_LABEL = { kargo: 'Kargo / gümrük', banka: 'Banka / kart', kamu: 'Kamu kurumu taklidi', odul: 'Ödül / çekiliş', genel: 'Diğer' };

  // Kurgusal örnek mesajlar (gerçek kişi/numara içermez)
  var SAMPLES = [
    { label: 'e-Devlet iadesi', mode: 'sms', text: 'SAYIN VATANDAŞ, e-Devlet üzerinden 2.450 TL vergi iadeniz onaylandı. Son gün bugün! Hemen başvurun: https://turkiye-gov-tr.iade-sorgu.xyz/basvuru' },
    { label: 'Kargo gümrük', mode: 'sms', text: 'PTT: Kargonuz gümrükte bekliyor. 29,90 TL gümrük ücretini 24 saat içinde ödemezseniz paketiniz iade edilecek: bit.ly/3xKrg0' },
    { label: 'Banka bloke', mode: 'sms', text: 'Hesabınız güvenlik nedeniyle bloke edildi! Şifre ve SMS doğrulama kodunuzu girerek hemen açın: http://ziraatbank-guvenlik.com.tr.giris-dogrula.top/login' },
    { label: 'Homoglif adres', mode: 'baglanti', text: 'https://www.turki\u0443e.gov.tr/giris' },
    { label: 'QR otopark', mode: 'qr', text: 'https://yenikent-otopark-ode.click/qr?plaka=&tutar=150' },
    { label: 'Sahte e-posta', mode: 'eposta', text: 'Kimden: destek@garantibbva.com.tr\nYanıtla: garanti-destek-merkezi@ornek-posta.com\nKonu: Kartınız askıya alındı\n\nDeğerli müşterimiz, kart bilgilerinizi 48 saat içinde güncellemezseniz kartınız iptal edilecektir.' },
    { label: 'Gerçek duyuru', mode: 'sms', text: 'Yenikent Belediyesi: 28 Kasım Cumartesi Gül Mahallesi\'nde 10.00-14.00 arası planlı su kesintisi yapılacaktır. Ayrıntılar: https://www.yenikent.bel.tr/duyurular' }
  ];

  /* ---------------- Risk göstergesi (SVG) ---------------- */
  function gauge(score, level) {
    var r = 78, c = 2 * Math.PI * r, frac = score / 100;
    var svg = el('svg:svg', { viewBox: '0 0 190 190', role: 'img', 'aria-label': 'Risk puanı ' + score + ' / 100' },
      el('svg:circle', { cx: 95, cy: 95, r: r, fill: 'none', stroke: '#14263F', 'stroke-width': 14 }),
      el('svg:circle', { cx: 95, cy: 95, r: r, fill: 'none', stroke: level.color, 'stroke-width': 14, 'stroke-linecap': 'round', 'stroke-dasharray': (c * frac).toFixed(1) + ' ' + c.toFixed(1), transform: 'rotate(-90 95 95)' }),
      el('svg:text', { x: 95, y: 98, 'text-anchor': 'middle', fill: '#EAF2FF', 'font-size': 46, 'font-weight': 700, 'font-family': 'Space Grotesk, Inter, sans-serif', text: String(score) }),
      el('svg:text', { x: 95, y: 124, 'text-anchor': 'middle', fill: '#6B809F', 'font-size': 13, 'font-family': 'Inter, sans-serif', text: '/ 100 risk' })
    );
    return svg;
  }

  // Metni güvenli biçimde vurgular: yalnızca metin düğümleri ve <mark> öğeleri oluşturulur
  function highlighted(text, ranges, urls) {
    var all = ranges.slice();
    urls.forEach(function (u) { if (u.score >= 18 && typeof u.index === 'number') all.push({ start: u.index, end: u.index + u.raw.length }); });
    all.sort(function (a, b) { return a.start - b.start; });
    var merged = [];
    all.forEach(function (r) {
      var last = merged[merged.length - 1];
      if (last && r.start <= last.end) last.end = Math.max(last.end, r.end);
      else merged.push({ start: r.start, end: r.end });
    });
    var box = el('div', { class: 'marked', 'aria-label': 'Şüpheli ifadeler vurgulanmış metin' });
    var pos = 0;
    merged.forEach(function (r) {
      box.appendChild(document.createTextNode(text.slice(pos, r.start)));
      box.appendChild(el('mark', { text: text.slice(r.start, r.end) }));
      pos = r.end;
    });
    box.appendChild(document.createTextNode(text.slice(pos)));
    return box;
  }

  /* ---------------- 1) Mesaj analizi ---------------- */
  function renderAnalyze(view) {
    var mode = 'sms';
    var MODES = [['sms', 'SMS'], ['eposta', 'E-posta'], ['baglanti', 'Bağlantı'], ['qr', 'QR içeriği']];
    var ta = el('textarea', { class: 'input', id: 'msgInput', maxlength: String(KK.analyzer.MAX_LEN + 500), placeholder: 'Şüphelendiğiniz SMS, e-posta, bağlantı veya QR kod içeriğini buraya yapıştırın…', 'aria-describedby': 'msgHelp msgErr', spellcheck: 'false' });
    var counter = el('span', { text: '0 / ' + KK.analyzer.MAX_LEN });
    var err = el('div', { class: 'err', id: 'msgErr', role: 'alert' });
    var out = el('div', { id: 'analysisOut' });
    var seg = el('div', { class: 'seg', role: 'tablist', 'aria-label': 'İçerik türü' });
    MODES.forEach(function (m) {
      seg.appendChild(el('button', { type: 'button', role: 'tab', class: m[0] === mode ? 'on' : '', dataset: { mode: m[0] }, 'aria-selected': String(m[0] === mode), text: m[1], onclick: function () { setMode(m[0]); } }));
    });
    function setMode(m) { mode = m; ui.$all('button', seg).forEach(function (b) { var on = b.dataset.mode === m; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); }); }
    ta.addEventListener('input', function () {
      var n = ta.value.length; counter.textContent = n + ' / ' + KK.analyzer.MAX_LEN;
      var over = n > KK.analyzer.MAX_LEN; ta.classList.toggle('invalid', over); counter.classList.toggle('err', over);
    });
    var samples = el('div', { class: 'samples' }, el('span', { class: 'help', text: 'Kurgusal örnekler:' }));
    SAMPLES.forEach(function (s) {
      samples.appendChild(el('button', { type: 'button', class: 'btn btn-sm', text: s.label, onclick: function () { ta.value = s.text; setMode(s.mode); ta.dispatchEvent(new Event('input')); run(); } }));
    });
    function run() {
      err.textContent = '';
      var r = KK.analyzer.analyze(ta.value, mode);
      if (!r.ok) { err.textContent = r.error; ta.classList.add('invalid'); ui.clear(out); return; }
      ta.classList.remove('invalid');
      showResult(out, r);
    }
    view.appendChild(el('div', { class: 'grid' },
      el('section', { class: 'card hero-card' },
        el('div', { class: 'kicker', text: 'Vatandaş Kalkanı' }),
        el('h2', { text: 'Bu mesaj güvenli mi? 3 saniyede öğrenin.' }),
        el('p', { class: 'desc', text: 'KalkanKent; sahte e-Devlet, kargo ve banka mesajlarındaki dolandırıcılık kalıplarını, benzer karakterli (homoglif) sahte adresleri ve kısaltılmış bağlantıları tespit eder ve her kararın nedenini açıklar. Metniniz cihazınızdan çıkmaz, hiçbir yere kaydedilmez.' }),
        el('div', { class: 'row' }, seg),
        el('div', { class: 'grid' },
          el('div', {}, el('label', { class: 'lbl', for: 'msgInput', text: 'İncelenecek içerik' }), ta,
            el('div', { class: 'help', id: 'msgHelp' }, el('span', { text: 'En fazla 2000 karakter · görünmez karakterler otomatik temizlenir' }), counter), err),
          el('div', { class: 'row' },
            el('button', { type: 'button', class: 'btn btn-primary', id: 'analyzeBtn', onclick: run }, ui.icon('shield'), 'Analiz et'),
            el('button', { type: 'button', class: 'btn btn-ghost', text: 'Temizle', onclick: function () { ta.value = ''; ta.dispatchEvent(new Event('input')); ui.clear(out); err.textContent = ''; } })),
          samples)
      ),
      out));
    ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) run(); });
  }

  function showResult(out, r) {
    ui.clear(out);
    var findingsList = el('ul', { class: 'findings' });
    if (!r.findings.length) findingsList.appendChild(el('li', { class: 'finding' }, el('span', { class: 'badge b-guven', text: 'TEMİZ' }), el('div', {}, el('div', { class: 't', text: 'Bilinen bir dolandırıcılık kalıbı bulunamadı' }), el('div', { class: 'd', text: 'Kural tabanlı analiz %100 garanti vermez; beklemediğiniz mesajlarda kurumu resmî kanaldan doğrulayın.' })), el('span', { class: 'pts', text: '0' })));
    r.findings.forEach(function (f) {
      var sevLabel = { kritik: 'KRİTİK', yuksek: 'YÜKSEK', orta: 'ORTA', dusuk: 'DÜŞÜK', guven: 'GÜVEN' }[f.severity] || f.severity;
      findingsList.appendChild(el('li', { class: 'finding' },
        el('span', { class: 'badge b-' + f.severity, text: sevLabel }),
        el('div', {}, el('div', { class: 't', text: f.label }), el('div', { class: 'd', text: f.detail })),
        el('span', { class: 'pts', text: (f.points > 0 ? '+' : '') + f.points })));
    });
    var urlBlock = null;
    if (r.urls.length) {
      urlBlock = el('div', {}, el('h3', { text: 'İncelenen adresler' }));
      r.urls.forEach(function (u) {
        urlBlock.appendChild(el('div', { class: 'urlbox' },
          el('span', { class: 'badge ' + (u.official ? 'b-ok' : u.score >= 50 ? 'b-kritik' : u.score >= 18 ? 'b-orta' : 'b-gri'), text: u.official ? 'RESMÎ: ' + u.official : u.score >= 50 ? 'SAHTE OLABİLİR' : u.score >= 18 ? 'ŞÜPHELİ' : 'BİLİNMİYOR' }),
          ' ', u.raw, el('br'), el('span', { class: 'hash', text: 'Asıl alan adı: ' + u.registrable + (u.isEmail ? ' (e-posta)' : '') })));
      });
    }
    var reportBtn = null;
    if (r.score >= 50) {
      var sel = el('select', { class: 'input', id: 'mahalleSel', 'aria-label': 'Mahalleniz' });
      MAHALLELER.forEach(function (m) { sel.appendChild(el('option', { value: m, text: m + ' Mah.' })); });
      reportBtn = el('div', { class: 'card' },
        el('h3', { text: 'Belediyeye anonim bildir' }),
        el('p', { class: 'desc', text: 'Bildiriminiz Dolandırıcılık Radarı’na eklenir; aynı türden mesaj artarsa belediye tüm mahalleye uyarı yayınlar. Paylaşılan: kategori (' + (CAT_LABEL[r.category] || r.category) + '), risk seviyesi, mahalle ve saate yuvarlanmış zaman. Mesaj metni, numara ve bağlantı PAYLAŞILMAZ.' }),
        el('div', { class: 'row' }, el('div', { class: 'grow' }, sel),
          el('button', { type: 'button', class: 'btn btn-primary', id: 'reportBtn', onclick: function (e) {
            KK.radar.report({ category: r.category, level: r.level.id, mahalle: sel.value });
            e.currentTarget.disabled = true; e.currentTarget.textContent = 'Bildirildi ✓';
          } }, ui.icon('radar'), 'Anonim bildir')));
    }
    out.appendChild(el('section', { class: 'card', id: 'resultCard', 'aria-live': 'polite' },
      el('div', { class: 'result' },
        el('div', { class: 'gauge' }, gauge(r.score, r.level), el('div', { class: 'lvl', id: 'riskLevel', text: r.level.label }),
          el('div', { class: 'help', text: 'Kategori: ' + (CAT_LABEL[r.category] || 'Diğer') })),
        el('div', { class: 'grid' },
          el('div', {}, el('h3', { text: 'Neden bu sonuç? (' + r.findings.length + ' bulgu)' }), findingsList),
          el('div', {}, el('h3', { text: 'Ne yapmalıyım?' }), el('ul', { class: 'advice' }, r.advice.map(function (a) { return el('li', { text: a }); }))),
          el('div', {}, el('h3', { text: 'Vurgulanan ifadeler' }), highlighted(r.text, r.highlights, r.urls)),
          urlBlock))));
    if (reportBtn) out.appendChild(el('div', { class: 'grid' }, reportBtn));
    out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------------- 2) Dijital hijyen skoru ---------------- */
  var HYGIENE = [
    { q: 'Önemli hesaplarınızda (e-posta, e-Devlet, banka) iki adımlı doğrulama açık mı?', area: 'Hesap', o: [['Hepsinde', 10], ['Bazılarında', 5], ['Hayır / bilmiyorum', 0]], tip: 'Tüm önemli hesaplarda iki adımlı doğrulamayı açın.' },
    { q: 'Aynı parolayı birden fazla sitede kullanıyor musunuz?', area: 'Hesap', o: [['Hayır, hepsi farklı', 10], ['Birkaç sitede aynı', 4], ['Evet, çoğunda aynı', 0]], tip: 'Her hesaba farklı parola kullanın; bir parola yöneticisi işinizi kolaylaştırır.' },
    { q: 'Parolalarınızı nasıl saklıyorsunuz?', area: 'Hesap', o: [['Parola yöneticisinde', 10], ['Aklımda', 6], ['Not defterinde / telefonda düz metin', 1]], tip: 'Parolaları düz metin not yerine şifreli bir parola yöneticisinde saklayın.' },
    { q: 'Telefonunuzun ve uygulamalarınızın güncellemelerini ne zaman yaparsınız?', area: 'Cihaz', o: [['Otomatik güncellenir', 10], ['Hatırladıkça', 5], ['Pek güncellemem', 0]], tip: 'Otomatik güncellemeyi açın; güncellemeler bilinen açıkları kapatır.' },
    { q: 'Uygulamaları nereden yüklüyorsunuz?', area: 'Cihaz', o: [['Yalnızca resmî mağazadan', 10], ['Bazen APK / link ile', 2]], tip: 'Uygulamaları yalnızca resmî uygulama mağazasından yükleyin.' },
    { q: 'Telefonunuzda ekran kilidi (PIN / biyometrik) var mı?', area: 'Cihaz', o: [['Evet', 10], ['Hayır', 0]], tip: 'Cihazınızı güçlü bir PIN veya biyometrik kilitle koruyun.' },
    { q: 'Halka açık Wi-Fi’de (kafe, AVM) bankacılık işlemi yapar mısınız?', area: 'Ağ', o: [['Asla / mobil veri kullanırım', 10], ['Bazen', 4], ['Sık sık', 0]], tip: 'Halka açık Wi-Fi’de hassas işlem yapmayın; mobil veri veya güvenilir VPN kullanın.' },
    { q: 'Ev modeminizin varsayılan yönetici parolasını değiştirdiniz mi?', area: 'Ağ', o: [['Evet', 10], ['Bilmiyorum', 3], ['Hayır', 0]], tip: 'Modem yönetici parolasını değiştirin ve WPA2/WPA3 kullanın.' },
    { q: 'Uygulamalara verdiğiniz izinleri (konum, rehber, mikrofon) kontrol ediyor musunuz?', area: 'Mahremiyet', o: [['Düzenli kontrol ederim', 10], ['Ara sıra', 5], ['Hiç bakmadım', 0]], tip: 'Gereksiz konum, rehber ve mikrofon izinlerini kapatın.' },
    { q: 'Sosyal medya hesaplarınız kimlere açık?', area: 'Mahremiyet', o: [['Yalnızca tanıdıklarıma', 10], ['Bazı bilgiler herkese açık', 5], ['Tamamen herkese açık', 1]], tip: 'Doğum tarihi, okul, adres gibi bilgileri herkese açık paylaşmayın; dolandırıcılar bunları kullanır.' }
  ];

  function renderHygiene(view) {
    var answers = {};
    var resultBox = el('div');
    var form = el('div');
    HYGIENE.forEach(function (h, i) {
      var opts = el('div', { class: 'opts', role: 'radiogroup', 'aria-label': h.q });
      h.o.forEach(function (o, j) {
        opts.appendChild(el('button', { type: 'button', class: 'opt', role: 'radio', 'aria-checked': 'false', text: o[0], dataset: { q: String(i), o: String(j) }, onclick: function (e) {
          answers[i] = j;
          ui.$all('.opt', opts).forEach(function (b) { b.classList.remove('on'); b.setAttribute('aria-checked', 'false'); });
          e.currentTarget.classList.add('on'); e.currentTarget.setAttribute('aria-checked', 'true');
          bar.style.width = (Object.keys(answers).length / HYGIENE.length * 100) + '%';
          prog.textContent = Object.keys(answers).length + ' / ' + HYGIENE.length;
        } }));
      });
      form.appendChild(el('div', { class: 'q' }, el('p', { text: (i + 1) + '. ' + h.q }), opts));
    });
    var bar = el('i'); var prog = el('span', { text: '0 / ' + HYGIENE.length });
    var err = el('div', { class: 'err', role: 'alert' });
    function calc() {
      err.textContent = '';
      var missing = HYGIENE.length - Object.keys(answers).length;
      if (missing > 0) { err.textContent = 'Lütfen tüm soruları yanıtlayın (' + missing + ' soru kaldı).'; return; }
      var areas = {}, total = 0, tips = [];
      HYGIENE.forEach(function (h, i) {
        var pts = h.o[answers[i]][1];
        total += pts;
        areas[h.area] = areas[h.area] || { got: 0, max: 0 };
        areas[h.area].got += pts; areas[h.area].max += 10;
        if (pts < 6) tips.push({ pts: pts, tip: h.tip });
      });
      tips.sort(function (a, b) { return a.pts - b.pts; });
      var score = Math.round(total / (HYGIENE.length * 10) * 100);
      var lvl = score >= 80 ? { l: 'Dijital kalkanınız güçlü', c: '#2ED47A' } : score >= 55 ? { l: 'Orta seviye — birkaç açık var', c: '#FFB020' } : { l: 'Riskli — hemen önlem alın', c: '#FF4D5E' };
      ui.clear(resultBox);
      var areaBars = el('div', { class: 'bars' });
      Object.keys(areas).forEach(function (a) {
        var pct = Math.round(areas[a].got / areas[a].max * 100);
        var fill = el('div', { class: 'fill' }); fill.style.width = pct + '%';
        fill.style.background = pct >= 80 ? 'linear-gradient(90deg,#19D3C5,#2ED47A)' : pct >= 55 ? 'linear-gradient(90deg,#FFB020,#FF7A45)' : 'linear-gradient(90deg,#FF7A45,#FF4D5E)';
        areaBars.appendChild(el('div', { class: 'bar' }, el('span', { text: a + ' güvenliği' }), el('div', { class: 'track' }, fill), el('b', { text: String(pct) })));
      });
      resultBox.appendChild(el('section', { class: 'card', id: 'hygieneResult' },
        el('div', { class: 'result' },
          el('div', { class: 'gauge' }, gauge(score, { color: lvl.c }), el('div', { class: 'lvl', text: lvl.l })),
          el('div', { class: 'grid' },
            el('div', {}, el('h3', { text: 'Alan bazında puanınız' }), areaBars),
            el('div', {}, el('h3', { text: tips.length ? 'Öncelikli 3 adım' : 'Harika!' }),
              el('ol', { class: 'advice' }, (tips.length ? tips.slice(0, 3).map(function (t) { return t.tip; }) : ['Alışkanlıklarınız örnek nitelikte. Ailenize de bu testi önerin.']).map(function (t) { return el('li', { text: t }); }))),
            el('p', { class: 'help', text: 'Puan 10 sorunun ağırlıklı toplamıdır (her soru 0–10). Yanıtlarınız kaydedilmez; sayfa yenilenince silinir.' })))));
      resultBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    view.appendChild(el('div', { class: 'grid' },
      el('section', { class: 'card hero-card' }, el('div', { class: 'kicker', text: 'Vatandaş Kalkanı' }), el('h2', { text: 'Dijital Hijyen Skorunuz' }),
        el('p', { class: 'desc', text: '10 kısa soruyla hesap, cihaz, ağ ve mahremiyet alışkanlıklarınızı ölçün; size özel öncelikli adımları alın. Yanıtlarınız cihazınızdan çıkmaz.' }),
        el('div', { class: 'row' }, el('div', { class: 'progress', id: 'hygProgress' }, bar), prog)),
      el('section', { class: 'card' }, form, err, el('div', { class: 'row' }, el('button', { type: 'button', class: 'btn btn-primary', id: 'hygieneBtn', onclick: calc }, ui.icon('heart'), 'Skorumu hesapla'))),
      resultBox));
    ui.$('.progress', view).style.flex = '1';
  }

  /* ---------------- 3) Farkındalık testi ---------------- */
  var QUIZ = [
    { s: '“Kargonuz adrese teslim edilemedi. Yeniden gönderim için 12 TL ödeyin: kargo-takip-tr.top” şeklinde bir SMS aldınız.', q: 'Ne yaparsınız?', o: ['Bağlantıya tıklayıp öderim, tutar küçük', 'Kargo firmasının resmî uygulamasından takip numarasıyla kontrol ederim', 'SMS’i yanıtlayıp bilgi isterim'], a: 1, e: 'Küçük tutarlı ödeme istekleri kart bilgisi çalmak içindir. “.top” uzantılı adres resmî değildir; kontrolü resmî kanaldan yapın.' },
    { s: 'Bankanızdan aradığını söyleyen biri, “hesabınızı korumak için” telefonunuza gelen 6 haneli kodu istiyor.', q: 'Doğru davranış hangisi?', o: ['Kodu söylerim, bankadan arıyorlar', 'Telefonu kapatır, kartımın arkasındaki numaradan bankayı ararım', 'Kodun yarısını söylerim'], a: 1, e: 'Bankalar doğrulama kodunu asla istemez. Kod, hesabınızın anahtarıdır.' },
    { s: 'Aşağıdaki adreslerden hangisi gerçek e-Devlet adresidir?', q: 'Seçin:', o: ['turkiye-gov.tr', 'www.turkiye.gov.tr', 'turkiye.gov.tr.giris-yap.com'], a: 1, e: 'Alan adı sağdan okunur: “turkiye.gov.tr.giris-yap.com” aslında “giris-yap.com” sitesidir.' },
    { s: 'Otoparktaki park sayacının üzerinde “Hızlı ödeme için okutun” yazan bir QR çıkartma var.', q: 'En güvenli yaklaşım?', o: ['Okutup açılan sayfada kart bilgilerimi girerim', 'Okutmadan önce çıkartmanın sonradan yapıştırılıp yapıştırılmadığına bakar, ödemeyi belediyenin resmî uygulamasından yaparım', 'QR’ı arkadaşlarıma da gönderirim'], a: 1, e: 'Sahte QR çıkartmaları (“quishing”) gerçek QR’ın üzerine yapıştırılabilir. KalkanKent’de QR içeriğini analiz edebilirsiniz.' },
    { s: '“www.garantibbva.com.tr” ile “www.garantıbbva.com.tr” adreslerine bakın.', q: 'Fark nedir?', o: ['Aynı adres', 'İkincisinde noktasız “ı” var; bu farklı, sahte bir adres olabilir', 'İkincisi daha güvenli'], a: 1, e: 'Benzer karakter (homoglif) saldırısında tek bir harf değiştirilir. KalkanKent bu karakterleri tespit edip Unicode kodunu gösterir.' },
    { s: 'Sosyal medyada “Belediyeden herkese 5.000 TL kira yardımı! Başvuru için tıklayın” paylaşımı görüyorsunuz.', q: 'Ne yaparsınız?', o: ['Hemen başvururum', 'Belediyenin resmî sitesinden veya ALO 153’ten doğrularım', 'Paylaşarak herkese duyururum'], a: 1, e: 'Sahte yardım duyuruları kişisel veri toplamak için kullanılır. Doğrulamadan paylaşmak da dolandırıcılığa yardım eder.' },
    { s: 'Kafede “Ucretsiz_WiFi” adlı şifresiz bir ağ var.', q: 'Bu ağda ne yapmamalısınız?', o: ['Haber okumak', 'İnternet bankacılığına giriş yapmak', 'Hava durumuna bakmak'], a: 1, e: 'Şifresiz ağlarda saldırgan trafiği izleyebilir veya sahte erişim noktası kurabilir. Hassas işlemleri mobil veriyle yapın.' },
    { s: 'Bir e-postada “Fatura_Kasım.pdf.exe” adlı ek var.', q: 'Bu dosya nedir?', o: ['Normal bir PDF faturası', 'Çift uzantıyla gizlenmiş çalıştırılabilir (zararlı olabilecek) bir programdır', 'Sıkıştırılmış fotoğraf'], a: 1, e: 'Gerçek uzantı en sondaki “.exe”dir. Çift uzantı, zararlı programları belge gibi göstermek için kullanılır.' }
  ];

  function shuffle(a) { var b = a.slice(); for (var i = b.length - 1; i > 0; i--) { var r = new Uint32Array(1); crypto.getRandomValues(r); var j = r[0] % (i + 1); var t = b[i]; b[i] = b[j]; b[j] = t; } return b; }

  function renderQuiz(view) {
    var order = shuffle(QUIZ.map(function (_, i) { return i; }));
    var idx = 0, correct = 0;
    var card = el('section', { class: 'card quiz-card', id: 'quizCard' });
    var bar = el('i');
    function show() {
      ui.clear(card);
      bar.style.width = (idx / QUIZ.length * 100) + '%';
      if (idx >= QUIZ.length) {
        var pct = Math.round(correct / QUIZ.length * 100);
        card.appendChild(el('div', { class: 'gauge' }, gauge(pct, { color: pct >= 75 ? '#2ED47A' : pct >= 50 ? '#FFB020' : '#FF4D5E' }),
          el('div', { class: 'lvl', id: 'quizScore', text: correct + ' / ' + QUIZ.length + ' doğru' }),
          el('p', { class: 'desc', text: pct >= 75 ? 'Tebrikler, dolandırıcılara karşı uyanıksınız! Rozetiniz: “Görünmez Kalkan”.' : 'Biraz daha pratik gerekli. Açıklamaları okuyup testi tekrar çözebilirsiniz.' }),
          el('button', { type: 'button', class: 'btn btn-primary', text: 'Tekrar çöz', onclick: function () { order = shuffle(order); idx = 0; correct = 0; show(); } })));
        return;
      }
      var item = QUIZ[order[idx]];
      var opts = el('div', { class: 'opts' });
      var explain = el('div');
      var next = el('button', { type: 'button', class: 'btn btn-primary', id: 'quizNext', text: idx === QUIZ.length - 1 ? 'Sonucu gör' : 'Sonraki soru', disabled: true, onclick: function () { idx++; show(); } });
      item.o.forEach(function (o, j) {
        opts.appendChild(el('button', { type: 'button', class: 'opt', text: o, dataset: { idx: String(j) }, onclick: function () {
          if (!next.disabled) return; // yalnızca bir kez yanıtlanabilir
          var ok = j === item.a; if (ok) correct++;
          ui.$all('.opt', opts).forEach(function (b, k) { if (k === item.a) b.classList.add('right'); else if (k === j) b.classList.add('wrong'); });
          explain.appendChild(el('div', { class: 'explain ' + (ok ? 'ok' : 'no') }, el('b', { text: ok ? 'Doğru! ' : 'Yanlış. ' }), item.e));
          next.disabled = false; next.focus();
        } }));
      });
      card.appendChild(el('div', { class: 'help' }, el('span', { text: 'Soru ' + (idx + 1) + ' / ' + QUIZ.length }), el('span', { text: 'Doğru: ' + correct })));
      card.appendChild(el('div', { class: 'scenario', text: item.s }));
      card.appendChild(el('p', {}, el('b', { text: item.q })));
      card.appendChild(opts); card.appendChild(explain);
      card.appendChild(el('div', { class: 'row' }, next));
    }
    view.appendChild(el('div', { class: 'grid' },
      el('section', { class: 'card hero-card quiz-card' }, el('div', { class: 'kicker', text: 'Vatandaş Kalkanı' }), el('h2', { text: 'Farkındalık Testi: Dolandırıcıyı yakala!' }),
        el('p', { class: 'desc', text: '8 gerçekçi senaryo, her soruda kısa açıklama. Sorular her seferinde karışık sırayla gelir.' }), el('div', { class: 'progress' }, bar)),
      card));
    show();
  }

  KK.citizen = { renderAnalyze: renderAnalyze, renderHygiene: renderHygiene, renderQuiz: renderQuiz, MAHALLELER: MAHALLELER, CAT_LABEL: CAT_LABEL, SAMPLES: SAMPLES, QUIZ: QUIZ, HYGIENE: HYGIENE };
})(window);
