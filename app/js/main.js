/*
 * KalkanKent — Uygulama girişi: yönlendirme (router), menü, oturum çubuğu,
 * giriş ekranı, çevrimdışı algılama ve belediye uyarı bandı.
 */
(function (root) {
  'use strict';
  var KK = root.KK, ui = KK.ui, el = ui.el;

  var ROUTES = {
    analiz: { title: 'Şüpheli Mesaj Analizi', sub: 'SMS · e-posta · bağlantı · QR', icon: 'msg', group: 'Vatandaş Kalkanı', render: KK.citizen.renderAnalyze, short: 'Analiz' },
    hijyen: { title: 'Dijital Hijyen Skoru', sub: '10 soruda kişisel güvenlik karnesi', icon: 'heart', group: 'Vatandaş Kalkanı', render: KK.citizen.renderHygiene, short: 'Hijyen' },
    test: { title: 'Farkındalık Testi', sub: 'Dolandırıcıyı yakala', icon: 'quiz', group: 'Vatandaş Kalkanı', render: KK.citizen.renderQuiz, short: 'Test' },
    operasyon: { title: 'Operasyon Merkezi', sub: 'Canlı IoT izleme ve otomatik müdahale', icon: 'map', group: 'Şehir Kalkanı', auth: true, render: KK.ops.renderOps, short: 'Operasyon' },
    olaylar: { title: 'Olay Kayıtları', sub: 'Tespit edilen olaylar ve dışa aktarım', icon: 'alert', group: 'Şehir Kalkanı', auth: true, render: KK.ops.renderIncidents },
    radar: { title: 'Dolandırıcılık Radarı', sub: 'Anonim vatandaş bildirimleri', icon: 'radar', group: 'Şehir Kalkanı', auth: true, render: KK.ops.renderRadar },
    denetim: { title: 'Denetim Zinciri', sub: 'Kurcalamaya dayanıklı kayıt', icon: 'log', group: 'Şehir Kalkanı', auth: true, render: KK.ops.renderAudit },
    guvenlik: { title: 'Güvenlik Şeffaflığı', sub: 'Canlı güvenlik kontrolleri', icon: 'shield', group: 'Sistem', render: KK.security.render, short: 'Güvenlik' },
    giris: { title: 'Belediye Personeli Girişi', sub: 'Rol tabanlı erişim', icon: 'lock', group: null, render: renderLogin }
  };
  var current = null, cleanup = null, pendingRoute = null, loginNotice = '';

  /* ---------------- Menü ---------------- */
  function buildNav() {
    var nav = ui.$('#nav'), bottom = ui.$('#bottomnav'), group = null;
    ui.clear(nav); ui.clear(bottom);
    Object.keys(ROUTES).forEach(function (k) {
      var r = ROUTES[k];
      if (!r.group) return;
      if (r.group !== group) { group = r.group; nav.appendChild(el('div', { class: 'nav-group', text: group })); }
      nav.appendChild(el('a', { href: '#/' + k, dataset: { route: k } }, ui.icon(r.icon), r.title, r.auth && !KK.auth.current() ? ui.icon('lock', 'lock') : null));
      if (r.short) bottom.appendChild(el('a', { href: '#/' + k, dataset: { route: k } }, ui.icon(r.icon), r.short));
    });
    highlightNav();
  }
  function highlightNav() { ui.$all('[data-route]').forEach(function (a) { var on = a.dataset.route === current; a.classList.toggle('active', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); }

  /* ---------------- Üst çubuk ---------------- */
  var idleChip = null;
  function buildTop() {
    var box = ui.$('#topRight'); ui.clear(box); idleChip = null;
    var s = KK.auth.current();
    if (!navigator.onLine) box.appendChild(el('span', { class: 'chip warn hide-sm', id: 'offlineChip' }, ui.icon('wifi'), 'Çevrimdışı'));
    if (s) {
      idleChip = el('span', { class: 'chip idle', id: 'idleChip', title: 'Hareketsizlik zaman aşımı' });
      box.appendChild(idleChip);
      box.appendChild(el('span', { class: 'chip ok', id: 'userChip', title: s.name }, ui.icon('user'), el('span', { class: 'hide-sm', text: s.name + ' · ' }), KK.auth.ROLE_LABEL[s.role]));
      box.appendChild(el('button', { type: 'button', class: 'btn btn-sm', id: 'logoutBtn', onclick: function () { KK.auth.logout(); } }, ui.icon('logout'), el('span', { class: 'hide-sm', text: 'Çıkış' })));
      updateIdle();
    } else {
      box.appendChild(el('a', { class: 'btn btn-sm', href: '#/giris', id: 'loginLink', 'aria-label': 'Personel girişi' }, ui.icon('lock'), el('span', { class: 'hide-sm', text: 'Personel girişi' })));
    }
  }
  function updateIdle() {
    if (!idleChip) return;
    var ms = KK.auth.idleRemaining(), m = Math.floor(ms / 60000), sec = Math.floor(ms % 60000 / 1000);
    idleChip.textContent = 'Oturum: ' + m + ':' + String(sec).padStart(2, '0');
    idleChip.className = 'chip idle ' + (ms < 60000 ? 'warn' : '');
  }

  /* ---------------- Yönlendirme ---------------- */
  function route() {
    var key = (location.hash.replace(/^#\/?/, '').split('?')[0] || 'analiz').toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(ROUTES, key)) key = 'analiz'; // bilinmeyen rota → güvenli varsayılan
    var r = ROUTES[key];
    if (r.auth && !KK.auth.current()) { pendingRoute = key; loginNotice = 'Bu bölüm yalnızca yetkili belediye personeli içindir. Lütfen giriş yapın.'; key = 'giris'; r = ROUTES.giris; if (location.hash !== '#/giris') history.replaceState(null, '', '#/giris'); }
    if (key === 'giris' && KK.auth.current()) { location.hash = '#/operasyon'; return; }
    if (cleanup) { try { cleanup(); } catch (e) { /* yoksay */ } cleanup = null; }
    current = key;
    ui.$('#pageTitle').textContent = r.title; ui.$('#pageSub').textContent = r.sub;
    document.title = r.title + ' · KalkanKent';
    var view = ui.clear(ui.$('#view'));
    var ctx = { session: KK.auth.current(), rerender: route, refreshAlert: refreshAlert };
    var c = r.render(view, ctx);
    if (typeof c === 'function') cleanup = c;
    highlightNav(); closeMenu();
    view.focus({ preventScroll: true }); root.scrollTo(0, 0);
  }

  /* ---------------- Giriş ekranı ---------------- */
  function renderLogin(view) {
    var u = el('input', { class: 'input', id: 'username', name: 'username', autocomplete: 'username', maxlength: '32', required: true, autocapitalize: 'none', spellcheck: 'false' });
    var p = el('input', { class: 'input', id: 'password', name: 'password', type: 'password', autocomplete: 'current-password', maxlength: '128', required: true });
    var err = el('div', { class: 'err', id: 'loginErr', role: 'alert', text: '' });
    var notice = loginNotice ? el('div', { class: 'chip warn', text: loginNotice }) : null; loginNotice = '';
    var btn = el('button', { type: 'submit', class: 'btn btn-primary', id: 'loginBtn' }, ui.icon('lock'), 'Giriş yap');
    var lockTimer = null;
    function lockUi() {
      var rem = KK.auth.lockRemaining();
      clearInterval(lockTimer);
      if (rem > 0) {
        btn.disabled = true;
        var tickFn = function () { var r2 = KK.auth.lockRemaining(); if (r2 <= 0) { clearInterval(lockTimer); btn.disabled = false; err.textContent = 'Kilit kalktı, tekrar deneyebilirsiniz.'; return; } err.textContent = 'Çok fazla hatalı deneme — giriş kilitlendi. ' + Math.ceil(r2 / 1000) + ' sn sonra tekrar deneyin.'; };
        tickFn(); lockTimer = setInterval(tickFn, 1000);
      }
    }
    var form = el('form', { id: 'loginForm', novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      err.textContent = '';
      var name = u.value.trim().toLowerCase();
      if (!name || !p.value) { err.textContent = 'Kullanıcı adı ve parola zorunludur.'; return; }
      if (!KK.safe.isValidUsername(name)) { err.textContent = 'Kullanıcı adı 3–32 karakter; yalnızca küçük harf, rakam, nokta ve alt çizgi içerebilir.'; u.classList.add('invalid'); return; }
      u.classList.remove('invalid');
      btn.disabled = true; btn.lastChild.textContent = 'Doğrulanıyor…';
      KK.auth.login(name, p.value).then(function (r) {
        btn.disabled = false; btn.lastChild.textContent = 'Giriş yap';
        p.value = '';
        if (r.ok) { ui.toast('Hoş geldiniz, ' + r.session.name + '.', 'ok'); location.hash = '#/' + (pendingRoute || 'operasyon'); pendingRoute = null; return; }
        err.textContent = r.error + (r.attemptsLeft != null && !r.locked ? ' Kalan deneme: ' + r.attemptsLeft + '.' : '');
        if (r.locked) lockUi();
      });
    } },
      el('div', {}, el('label', { class: 'lbl', for: 'username', text: 'Kullanıcı adı' }), u),
      el('div', {}, el('label', { class: 'lbl', for: 'password', text: 'Parola' }), p),
      err, btn);
    form.classList.add('grid');
    function fill(a, b) { u.value = a; p.value = b; p.focus(); }
    view.appendChild(el('section', { class: 'card login' },
      el('div', { class: 'kicker', text: 'Şehir Kalkanı' }), el('h2', { text: 'Belediye personeli girişi' }),
      el('p', { class: 'desc', text: 'Operasyon merkezi, olay kayıtları, radar ve denetim zinciri yalnızca yetkili roller içindir. Vatandaş araçları girişsiz kullanılabilir.' }),
      notice, form,
      el('div', { class: 'demo-accounts' },
        el('b', { text: 'Kurgusal demo hesapları' }), el('br'),
        'Operatör: ', el('code', { text: 'operator' }), ' / ', el('code', { text: 'Nobet-2050!' }), ' ', el('button', { type: 'button', class: 'btn btn-sm btn-ghost', id: 'fillOperator', text: 'Doldur', onclick: function () { fill('operator', 'Nobet-2050!'); } }), el('br'),
        'Yönetici: ', el('code', { text: 'yonetici' }), ' / ', el('code', { text: 'Kalkan#2050' }), ' ', el('button', { type: 'button', class: 'btn btn-sm btn-ghost', id: 'fillAdmin', text: 'Doldur', onclick: function () { fill('yonetici', 'Kalkan#2050'); } }), el('br'),
        el('span', { class: 'help', text: 'Kod yalnızca PBKDF2 özetlerini içerir. 5 hatalı denemede giriş kilitlenir. Bu hesaplar yalnızca yarışma demosu içindir.' }))));
    lockUi();
    u.focus();
    return function () { clearInterval(lockTimer); };
  }

  /* ---------------- Mobil menü ---------------- */
  function closeMenu() { ui.$('#sidebar').classList.remove('open'); ui.$('#scrim').classList.remove('show'); ui.$('#menuBtn').setAttribute('aria-expanded', 'false'); }
  function setupMenu() {
    var b = ui.$('#menuBtn');
    b.appendChild(ui.icon('menu'));
    b.addEventListener('click', function () { var open = !ui.$('#sidebar').classList.contains('open'); ui.$('#sidebar').classList.toggle('open', open); ui.$('#scrim').classList.toggle('show', open); b.setAttribute('aria-expanded', String(open)); });
    ui.$('#scrim').addEventListener('click', closeMenu);
  }

  /* ---------------- Uyarı bandı ve çevrimdışı ---------------- */
  function refreshAlert() {
    var a = KK.radar.getAlert(), box = ui.$('#cityAlert');
    ui.clear(box);
    if (!a) { box.classList.remove('show'); return; }
    box.appendChild(ui.icon('alert'));
    box.appendChild(el('span', {}, el('b', { text: a.by + ': ' }), a.text));
    box.appendChild(el('button', { type: 'button', class: 'btn btn-sm btn-ghost', text: 'Kapat', onclick: function () { box.classList.remove('show'); } }));
    box.classList.add('show');
  }
  function refreshOnline() {
    var b = ui.$('#offlineBanner'); ui.clear(b);
    if (navigator.onLine) { b.classList.remove('show'); }
    else {
      b.appendChild(ui.icon('wifi'));
      b.appendChild(el('span', { text: 'İnternet bağlantısı yok. KalkanKent yerel modda çalışmaya devam ediyor: analiz, test ve simülasyon kullanılabilir; belediyeye bildirimler kuyruğa alınır.' + (KK.radar.queueSize() ? ' (Kuyrukta ' + KK.radar.queueSize() + ' bildirim)' : '') }));
      b.classList.add('show');
    }
    buildTop();
  }

  /* ---------------- Başlatma ---------------- */
  function boot() {
    setupMenu();
    if (!KK.crypto.hasCrypto()) {
      var v = ui.$('#view');
      v.appendChild(el('div', { class: 'card' }, el('h2', { text: 'Güvenli bağlam gerekli' }), el('p', { class: 'desc', text: 'KalkanKent kriptografik işlemler için Web Crypto API kullanır. Lütfen uygulamayı https üzerinden, http://localhost ile veya doğrudan dosyadan açın.' })));
    }
    KK.secureStore.init()
      .then(function () { return KK.audit.load(); })
      .then(function () { KK.auth.loadSession(); return KK.crypto.hasCrypto() ? KK.sim.init() : null; })
      .then(function () {
        if (!KK.audit.list().length) KK.audit.append('sistem', 'SİSTEM_BAŞLATILDI', 'KalkanKent denetim zinciri oluşturuldu (genesis)');
        buildNav(); buildTop(); refreshAlert(); refreshOnline();
        KK.auth.onChange(function (s, reason) {
          buildNav(); buildTop();
          if (!s) { if (reason === 'timeout') { loginNotice = 'Oturumunuz 5 dakika hareketsizlik nedeniyle güvenlik için kapatıldı.'; ui.toast('Oturum zaman aşımına uğradı.', 'warn'); } if (ROUTES[current] && ROUTES[current].auth) { pendingRoute = current; location.hash = '#/giris'; } else route(); }
        });
        root.addEventListener('hashchange', route);
        root.addEventListener('online', function () { refreshOnline(); KK.radar.flushQueue(); ui.toast('Bağlantı geri geldi.', 'ok'); });
        root.addEventListener('offline', function () { refreshOnline(); ui.toast('Bağlantı kesildi — yerel moda geçildi.', 'warn'); });
        root.addEventListener('storage', function (e) { if (e.key === 'kk_alert') refreshAlert(); });
        setInterval(updateIdle, 1000);
        route();
        document.documentElement.dataset.ready = '1';
      })
      .catch(function (e) { console.error(e); ui.toast('Başlatma hatası: ' + e.message, 'danger'); });

    // Çevrimdışı önbellek (yalnızca http/https; file:// modunda desteklenmez)
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      // Trusted Types: yalnızca sabit 'sw.js' adresine izin veren dar kapsamlı tek politika
      var swUrl = 'sw.js';
      if (root.trustedTypes && root.trustedTypes.createPolicy) {
        swUrl = root.trustedTypes.createPolicy('kalkankent-sw', { createScriptURL: function (u) { if (u === 'sw.js') return u; throw new TypeError('İzin verilmeyen betik adresi: ' + u); } }).createScriptURL('sw.js');
      }
      navigator.serviceWorker.register(swUrl).catch(function () { /* önbellek isteğe bağlı */ });
    }
  }
  boot();
})(window);
