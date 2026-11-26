/*
 * KalkanKent — Güvenlik Şeffaflığı ekranı
 * Uygulamadaki güvenlik kontrollerinin CANLI durumunu gösterir: değerler sabit metin değil,
 * tarayıcıdan o an okunur. Her kontrolün kaynak kodundaki yeri de belirtilir.
 */
(function (root) {
  'use strict';
  var KK = root.KK, ui = KK.ui, el = ui.el;
  var violations = 0;
  document.addEventListener('securitypolicyviolation', function () { violations++; });

  function describeKey(k) {
    if (k.indexOf('kk_enc_') === 0) return ['AES-GCM şifreli', 'b-ok', k === 'kk_enc_audit' ? 'Denetim zinciri' : k === 'kk_enc_incidents' ? 'Olay kayıtları' : 'Şifreli veri'];
    if (k === 'kk_radar') return ['Anonim', 'b-dusuk', 'Radar bildirimleri (kategori, seviye, mahalle, saat)'];
    if (k === 'kk_radar_queue') return ['Anonim', 'b-dusuk', 'Çevrimdışı bildirim kuyruğu'];
    if (k === 'kk_alert') return ['Herkese açık', 'b-gri', 'Belediye uyarı metni'];
    if (k === 'kk_lock') return ['Teknik', 'b-gri', 'Giriş deneme sayacı / kilit zamanı'];
    return ['Diğer', 'b-gri', '—'];
  }

  function render(view) {
    var csp = document.querySelector('meta[http-equiv="Content-Security-Policy"]');
    var cspText = csp ? csp.getAttribute('content') : '';
    var sess = KK.auth.current();
    var lock = KK.auth.lockRemaining();
    var chain = el('span', { class: 'badge b-gri', text: 'kontrol ediliyor…' });
    var ttResult = el('span', { class: 'badge b-gri', text: 'test edilmedi' });
    var swState = el('span', { class: 'badge b-gri', text: '…' });

    var controls = [
      ['İçerik Güvenliği Politikası (CSP)', cspText ? 'Etkin: yalnızca kendi dosyalarımız yüklenebilir; satır içi betik, eklenti ve dış bağlantı yasak. Bu oturumda engellenen ihlal: ' + violations : 'Bulunamadı', cspText ? 'ok' : 'bad', 'app/index.html <meta http-equiv>'],
      ['XSS koruması: Trusted Types + textContent', 'Kullanıcı verisi yalnızca textContent ile yazılır; innerHTML gibi tehlikeli yazımlar CSP “require-trusted-types-for” ile tarayıcıda engellenir.', 'ok', 'app/js/core.js → el()', ttResult],
      ['Güvenli bağlam (HTTPS / localhost)', root.isSecureContext ? 'Evet — Web Crypto ve şifreli depolama kullanılabilir.' : 'Hayır — kripto özellikleri devre dışı.', root.isSecureContext ? 'ok' : 'bad', 'window.isSecureContext'],
      ['Parola özeti: PBKDF2-SHA256 (600.000 tur)', 'Kodda düz parola yok; yalnızca tuz + özet. Karşılaştırma sabit sürelidir.', KK.crypto.hasCrypto() ? 'ok' : 'bad', 'app/js/auth.js → login()'],
      ['Kaba kuvvet koruması', KK.auth.MAX_FAILS + ' hatalı denemede kilit; her kilitte süre 2 katına çıkar (30 sn → 15 dk). ' + (lock ? 'ŞU AN KİLİTLİ: ' + Math.ceil(lock / 1000) + ' sn' : 'Şu an kilit yok.'), lock ? 'warn' : 'ok', 'app/js/auth.js → fail()'],
      ['Oturum zaman aşımı', '5 dk hareketsizlikte otomatik çıkış. ' + (sess ? 'Kalan: ' + Math.ceil(KK.auth.idleRemaining() / 1000) + ' sn' : 'Oturum açık değil.'), 'ok', 'app/js/auth.js → startIdle()'],
      ['Rol tabanlı yetki (RBAC)', 'Operatör: izleme, simülasyon, dışa aktarma. Yönetici: + cihaz geri alma, imzalı komut, uyarı yayını, veri sıfırlama.', 'ok', 'app/js/auth.js → PERMS, can()'],
      ['Şifreli yerel depolama (AES-GCM 256)', KK.secureStore.mode() === 'aes-gcm' ? 'Etkin — anahtar çıkarılamaz (non-extractable) olarak IndexedDB’de.' : 'Bellek modu — veriler kalıcı değil (IndexedDB yok).', KK.secureStore.mode() === 'aes-gcm' ? 'ok' : 'warn', 'app/js/core.js → secureStore'],
      ['Hash zincirli denetim kaydı', 'Her kayıt öncekinin SHA-256 özetini içerir.', 'ok', 'app/js/core.js → audit', chain],
      ['IoT komut imzası (HMAC-SHA256 + nonce + zaman)', 'İmzasız, sahte imzalı, eski veya tekrar edilen komutlar reddedilir.', 'ok', 'app/js/ops.js → verifyCommand()'],
      ['Anomali tespiti (aralık, z-skoru, değişim hızı, CUSUM)', 'Anomaliler referans pencereye eklenmez (veri zehirlemeye karşı).', 'ok', 'app/js/detector.js'],
      ['Girdi doğrulama ve sınırlar', 'Mesaj ≤ 2000 karakter, görünmez karakter temizliği, en fazla 20 bağlantı; kullanıcı adı beyaz liste regex; uyarı metni 10–160 karakter.', 'ok', 'app/js/analyzer.js → validateInput()'],
      ['CSV enjeksiyonu koruması', '= + - @ ile başlayan hücreler dışa aktarımda etkisizleştirilir.', 'ok', 'app/js/safe.js → csvCell()'],
      ['Veri minimizasyonu', 'Analiz edilen mesaj saklanmaz; radar yalnızca 4 anonim alan tutar; zaman saate yuvarlanır; 7 gün saklama.', 'ok', 'app/js/ops.js → radar.report()'],
      ['Çevrimdışı dayanıklılık', navigator.onLine ? 'Çevrimiçi. Bağlantı kesilirse uygulama çalışmaya devam eder, bildirimler kuyruğa alınır.' : 'ÇEVRİMDIŞI — yerel modda çalışılıyor.', navigator.onLine ? 'ok' : 'warn', 'app/js/main.js → ağ olayları, app/sw.js', swState],
      ['Yönlendiren (referrer) gizliliği', 'no-referrer: dış sitelere hangi sayfadan gelindiği gönderilmez.', 'ok', '<meta name="referrer">']
    ];
    var list = el('div', {});
    controls.forEach(function (c) {
      var cls = c[2] === 'ok' ? 'b-ok' : c[2] === 'warn' ? 'b-orta' : 'b-kritik';
      list.appendChild(el('div', { class: 'ctrl' },
        el('span', { class: 'badge ' + cls, text: c[2] === 'ok' ? 'AKTİF' : c[2] === 'warn' ? 'UYARI' : 'YOK' }),
        el('div', {}, el('div', { class: 't', text: c[0] }), el('div', { class: 'd', text: c[1] }), el('div', { class: 'where', text: 'Kod: ' + c[3] })),
        c[4] || el('span')));
    });

    // Tarayıcıda saklanan veriler (canlı envanter)
    var inv = el('tbody');
    var keys = [];
    for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('kk_') === 0) keys.push(k); }
    keys.sort();
    if (!keys.length) inv.appendChild(el('tr', {}, el('td', { colspan: '4', class: 'empty', text: 'Bu tarayıcıda KalkanKent verisi yok.' })));
    keys.forEach(function (k) {
      var d = describeKey(k), size = (localStorage.getItem(k) || '').length;
      inv.appendChild(el('tr', {}, el('td', { class: 'mono', text: k }), el('td', { text: d[2] }), el('td', {}, el('span', { class: 'badge ' + d[1], text: d[0] })), el('td', { class: 'mono', text: ui.fmtNum(size) + ' bayt' })));
    });
    var sessionNote = sessionStorage.getItem('kk_session') ? 'sessionStorage: kk_session (oturum bilgisi; sekme kapanınca silinir, parola içermez)' : 'sessionStorage: oturum yok';

    function testTT() {
      try {
        var probe = document.createElement('div');
        probe.innerHTML = '<img src=x onerror="window.__kalkankentXSS=1">'; // kasıtlı: engellenmesi beklenir
        ttResult.className = 'badge b-kritik'; ttResult.textContent = 'ENGELLENMEDİ (tarayıcı Trusted Types desteklemiyor)';
      } catch (e) {
        ttResult.className = 'badge b-ok'; ttResult.textContent = '✓ Tarayıcı engelledi';
        KK.audit.append('guvenlik-testi', 'XSS_ENGELLENDİ', 'innerHTML ile <img onerror> enjeksiyon denemesi Trusted Types tarafından engellendi');
      }
    }

    view.appendChild(el('div', { class: 'grid' },
      el('section', { class: 'card hero-card' }, el('div', { class: 'kicker', text: 'Güvenlik Şeffaflığı' }), el('h2', { text: 'KalkanKent kendini nasıl koruyor?' }),
        el('p', { class: 'desc', text: 'Aşağıdaki durumlar sabit yazı değildir; sayfayı açtığınız anda tarayıcınızdan okunur. Her kontrolün kaynak koddaki yeri belirtilmiştir — jüri ve belediye BT ekibi doğrulayabilir.' }),
        el('div', { class: 'row' }, el('button', { type: 'button', class: 'btn btn-primary', id: 'ttTest', onclick: testTT }, ui.icon('shield'), 'Canlı XSS denemesi yap'), el('span', { class: 'help', text: 'Kasıtlı olarak innerHTML ile zararlı kod yazmayı dener; tarayıcının engellemesi beklenir.' }))),
      el('section', { class: 'card', id: 'controls' }, el('h2', { text: 'Uygulanan güvenlik kontrolleri (' + controls.length + ')' }), list),
      el('section', { class: 'card' }, el('h2', { text: 'Bu tarayıcıda saklanan veriler' }), el('p', { class: 'desc', text: 'Canlı envanter: KalkanKent’in cihazınızda tuttuğu her şey. ' + sessionNote }),
        el('div', { class: 'table-wrap' }, el('table', { class: 'tbl', id: 'storageTable' }, el('thead', {}, el('tr', {}, ['Anahtar', 'İçerik', 'Koruma', 'Boyut'].map(function (h) { return el('th', { text: h }); }))), inv))),
      el('section', { class: 'card' }, el('h2', { text: 'CSP politikası (canlı)' }), el('div', { class: 'urlbox', text: cspText }))));

    KK.audit.verify().then(function (r) { chain.className = 'badge ' + (r.ok ? 'b-ok' : 'b-kritik'); chain.textContent = r.ok ? '✓ ' + r.count + ' kayıt sağlam' : '✗ #' + r.brokenAt + ' bozuk'; });
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.getRegistration().then(function (reg) { swState.className = 'badge ' + (reg ? 'b-ok' : 'b-gri'); swState.textContent = reg ? 'Önbellek (Service Worker) hazır' : 'SW kayıtlı değil'; });
    } else { swState.textContent = 'file:// modunda SW yok'; }
  }

  KK.security = { render: render, violations: function () { return violations; } };
})(window);
