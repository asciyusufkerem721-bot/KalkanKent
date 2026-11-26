/*
 * KalkanKent — Rol tabanlı demo girişi
 *  - Parolalar kodda DÜZ METİN OLARAK YOK: yalnızca PBKDF2-SHA256 (600.000 tur) özeti + tuz.
 *  - 5 hatalı denemede kilitlenme; her kilitte süre ikiye katlanır (30 sn → 60 sn → … en çok 15 dk).
 *  - Hata mesajı genel: "kullanıcı adı veya parola hatalı" (kullanıcı adı tahmini engellenir).
 *  - Bilinmeyen kullanıcıda da PBKDF2 çalıştırılır (zamanlama farkıyla kullanıcı tespiti engellenir).
 *  - 5 dakika hareketsizlikte oturum otomatik kapanır; oturum yalnızca sessionStorage'da tutulur.
 * NOT: Bu, statik bir demo için istemci tarafı kimlik doğrulamadır. Gerçek sistemde
 *      doğrulama sunucuda yapılmalıdır (bkz. SECURITY.md → Bilinen sınırlamalar).
 */
(function (root) {
  'use strict';
  var KK = root.KK;
  var ITER = 600000;
  var MAX_FAILS = 5, BASE_LOCK_MS = 30000, MAX_LOCK_MS = 15 * 60000;
  var IDLE_MS = 5 * 60000;

  // Kurgusal demo hesapları (parolalar README'de ve giriş ekranında açıkça "demo" olarak yazılıdır)
  var USERS = {
    operator: { name: 'Operatör Deniz', role: 'operator', salt: '24521cd79c4e06df249730b7d15bcc5b', hash: '8c4f449f55c862e1d011f7b7b2db95d36c10e3cdb474a159f7fa6a4147b678e0' },
    yonetici: { name: 'Yönetici Ece', role: 'admin', salt: '7cbdabbc8437d62bc27fa43849ad0a7e', hash: 'e092b60b6d131d7ed53bbb4756eb8f26d2b96570951ae3fdd6f8775cabd880a2' }
  };
  var DUMMY = { salt: '00000000000000000000000000000000', hash: 'x' };

  // Rol → izinler (en az yetki ilkesi)
  var PERMS = {
    operator: ['ops.view', 'ops.simulate', 'incident.ack', 'incident.export', 'radar.view', 'audit.view'],
    admin: ['ops.view', 'ops.simulate', 'incident.ack', 'incident.export', 'radar.view', 'audit.view', 'device.restore', 'device.command', 'alert.publish', 'audit.verify', 'audit.tamper', 'data.reset']
  };
  var ROLE_LABEL = { operator: 'Operatör', admin: 'Yönetici' };

  function getLock() { try { return JSON.parse(localStorage.getItem('kk_lock')) || { fails: 0, locks: 0, until: 0 }; } catch (e) { return { fails: 0, locks: 0, until: 0 }; } }
  function setLock(l) { localStorage.setItem('kk_lock', JSON.stringify(l)); }
  function lockRemaining() { var l = getLock(); return Math.max(0, l.until - Date.now()); }

  var session = null, idleTimer = null, lastActivity = Date.now(), listeners = [];

  function loadSession() {
    try {
      var s = JSON.parse(sessionStorage.getItem('kk_session'));
      if (s && s.exp > Date.now() && USERS[s.user] && USERS[s.user].role === s.role) { session = s; lastActivity = Date.now(); startIdle(); }
      else sessionStorage.removeItem('kk_session');
    } catch (e) { sessionStorage.removeItem('kk_session'); }
  }

  function login(username, password) {
    var u = KK.safe.cleanText(username || '', 32).toLowerCase();
    var p = typeof password === 'string' ? password : '';
    var rem = lockRemaining();
    if (rem > 0) return Promise.resolve({ ok: false, locked: true, remainingMs: rem, error: 'Çok fazla hatalı deneme. ' + Math.ceil(rem / 1000) + ' sn sonra tekrar deneyin.' });
    if (!KK.safe.isValidUsername(u) || p.length < 1 || p.length > 128) {
      return fail(u, 'Kullanıcı adı veya parola hatalı.');
    }
    if (!KK.crypto.hasCrypto()) return Promise.resolve({ ok: false, error: 'Tarayıcınız Web Crypto API desteklemiyor (güvenli bağlam gerekli: https veya localhost).' });
    var rec = USERS[u] || DUMMY;
    return KK.crypto.pbkdf2(p, rec.salt, ITER).then(function (h) {
      if (USERS[u] && KK.crypto.safeEqual(h, rec.hash)) {
        setLock({ fails: 0, locks: 0, until: 0 });
        session = { user: u, role: rec.role, name: rec.name, since: Date.now(), exp: Date.now() + 8 * 3600000, sid: KK.crypto.randomHex(16) };
        sessionStorage.setItem('kk_session', JSON.stringify(session));
        lastActivity = Date.now(); startIdle();
        KK.audit.append(u, 'GİRİŞ_BAŞARILI', rec.name + ' (' + ROLE_LABEL[rec.role] + ') oturum açtı');
        emit();
        return { ok: true, session: session };
      }
      return fail(u, 'Kullanıcı adı veya parola hatalı.');
    });
  }

  function fail(u, msg) {
    var l = getLock();
    l.fails += 1;
    var res = { ok: false, error: msg, attemptsLeft: Math.max(0, MAX_FAILS - l.fails) };
    if (l.fails >= MAX_FAILS) {
      l.locks += 1;
      var dur = Math.min(MAX_LOCK_MS, BASE_LOCK_MS * Math.pow(2, l.locks - 1));
      l.until = Date.now() + dur; l.fails = 0;
      res.locked = true; res.remainingMs = dur;
      res.error = 'Çok fazla hatalı deneme. Giriş ' + Math.round(dur / 1000) + ' sn kilitlendi.';
      KK.audit.append('sistem', 'GİRİŞ_KİLİTLENDİ', '5 hatalı deneme sonrası ' + Math.round(dur / 1000) + ' sn kilit (deneme yapılan ad: “' + (u || '-').slice(0, 32) + '”)');
    } else {
      KK.audit.append('sistem', 'GİRİŞ_HATALI', 'Hatalı giriş denemesi (' + l.fails + '/' + MAX_FAILS + ')');
    }
    setLock(l);
    return Promise.resolve(res);
  }

  function logout(reason) {
    if (!session) return;
    var who = session.user;
    session = null;
    sessionStorage.removeItem('kk_session');
    clearInterval(idleTimer);
    KK.audit.append(who, reason === 'timeout' ? 'OTURUM_ZAMAN_AŞIMI' : 'ÇIKIŞ', reason === 'timeout' ? '5 dk hareketsizlik nedeniyle oturum kapatıldı' : 'Kullanıcı çıkış yaptı');
    emit(reason);
  }

  function touch() { lastActivity = Date.now(); }
  function idleRemaining() { return session ? Math.max(0, IDLE_MS - (Date.now() - lastActivity)) : 0; }
  function startIdle() {
    clearInterval(idleTimer);
    idleTimer = setInterval(function () { if (session && idleRemaining() <= 0) logout('timeout'); }, 1000);
  }
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (ev) { root.addEventListener(ev, touch, { passive: true }); });

  function can(perm) { return !!session && PERMS[session.role].indexOf(perm) >= 0; }
  function emit(reason) { listeners.forEach(function (fn) { fn(session, reason); }); }

  KK.auth = {
    login: login, logout: logout, can: can, current: function () { return session; }, loadSession: loadSession,
    lockRemaining: lockRemaining, idleRemaining: idleRemaining, onChange: function (fn) { listeners.push(fn); },
    ROLE_LABEL: ROLE_LABEL, IDLE_MS: IDLE_MS, MAX_FAILS: MAX_FAILS, PERMS: PERMS
  };
})(window);
