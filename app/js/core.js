/*
 * KalkanKent — Çekirdek yardımcılar
 *  - el(): GÜVENLİ DOM oluşturucu. Kullanıcı verisi DAİMA textContent ile yazılır,
 *    innerHTML hiç kullanılmaz (Trusted Types CSP kuralı da bunu tarayıcı düzeyinde yasaklar).
 *  - Kripto: SHA-256, PBKDF2, HMAC, AES-GCM (Web Crypto API / SubtleCrypto)
 *  - secureStore: localStorage verisini AES-GCM ile şifreleyen depo
 *  - audit: hash zincirli, kurcalamaya dayanıklı denetim kaydı
 */
(function (root) {
  'use strict';
  var KK = root.KK = root.KK || {};

  /* ===================== DOM ===================== */
  var SVG_NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs) {
    var isSvg = tag.indexOf('svg:') === 0;
    var node = isSvg ? document.createElementNS(SVG_NS, tag.slice(4)) : document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v == null || v === false) return;
        if (k === 'class') node.setAttribute('class', v);
        else if (k === 'text') node.textContent = v;
        else if (k.indexOf('on') === 0 && typeof v === 'function') node.addEventListener(k.slice(2), v);
        else if (k === 'dataset') Object.keys(v).forEach(function (d) { node.dataset[d] = v[d]; });
        else node.setAttribute(k, v === true ? '' : String(v));
      });
    }
    for (var i = 2; i < arguments.length; i++) append(node, arguments[i]);
    return node;
  }
  function append(node, child) {
    if (child == null || child === false) return;
    if (Array.isArray(child)) { child.forEach(function (c) { append(node, c); }); return; }
    if (typeof child === 'string' || typeof child === 'number') node.appendChild(document.createTextNode(String(child)));
    else node.appendChild(child);
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); return node; }
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  // Basit çizgi ikonları (SVG, kod ile üretilir)
  var ICONS = {
    shield: 'M12 2l8 3v6c0 5-3.5 9.3-8 11-4.5-1.7-8-6-8-11V5l8-3z',
    msg: 'M4 4h16v12H7l-3 3V4z',
    heart: 'M12 21s-7-4.4-9.3-9C1 8.6 3.2 5 6.6 5c2 0 3.4 1.1 4.1 2.3h2.6C14 6.1 15.4 5 17.4 5 20.8 5 23 8.6 21.3 12 19 16.6 12 21 12 21z',
    quiz: 'M12 2a10 10 0 100 20 10 10 0 000-20zm0 15h.01M9.5 9a2.5 2.5 0 015 0c0 2-2.5 2-2.5 4',
    map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3V6zM9 3v15M15 6v15',
    alert: 'M12 3l10 18H2L12 3zm0 6v5m0 3h.01',
    radar: 'M12 12l7-7M12 3a9 9 0 109 9M12 7a5 5 0 105 5',
    log: 'M5 3h10l4 4v14H5V3zm3 7h8M8 14h8M8 18h5',
    lock: 'M6 11h12v10H6V11zm2 0V7a4 4 0 018 0v4',
    user: 'M12 12a4 4 0 100-8 4 4 0 000 8zm-7 9a7 7 0 0114 0',
    logout: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
    check: 'M5 12l5 5L20 7',
    x: 'M6 6l12 12M18 6L6 18',
    bolt: 'M13 2L4 14h7l-1 8 9-12h-7l1-8z',
    download: 'M12 3v12m-5-5l5 5 5-5M4 21h16',
    wifi: 'M2 9a15 15 0 0120 0M5 12.5a10 10 0 0114 0M8.5 16a5 5 0 017 0M12 19.5h.01',
    eye: 'M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12zm11 3a3 3 0 100-6 3 3 0 000 6z',
    menu: 'M4 6h16M4 12h16M4 18h16',
    info: 'M12 2a10 10 0 100 20 10 10 0 000-20zm0 9v6m0-10h.01'
  };
  function icon(name, cls) {
    var s = el('svg:svg', { viewBox: '0 0 24 24', class: 'ic ' + (cls || ''), 'aria-hidden': 'true', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    s.appendChild(el('svg:path', { d: ICONS[name] || ICONS.info }));
    return s;
  }

  /* ===================== Bildirim (toast) ===================== */
  function toast(msg, kind, ms) {
    var host = $('#toasts');
    if (!host) return;
    var t = el('div', { class: 'toast toast-' + (kind || 'info'), role: kind === 'danger' ? 'alert' : 'status' },
      icon(kind === 'danger' ? 'alert' : kind === 'ok' ? 'check' : 'info'), el('span', { text: msg }));
    host.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 400); }, ms || 4200);
    while (host.children.length > 4) host.firstChild.remove();
  }

  /* ===================== Biçimlendirme ===================== */
  function fmtTime(d) { return new Date(d).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }); }
  function fmtDateTime(d) { return new Date(d).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }); }
  function fmtNum(n, digits) { return Number(n).toLocaleString('tr-TR', { minimumFractionDigits: digits || 0, maximumFractionDigits: digits || 0 }); }

  /* ===================== Kripto ===================== */
  var enc = new TextEncoder();
  function hasCrypto() { return !!(root.crypto && root.crypto.subtle); }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (x) { return x.toString(16).padStart(2, '0'); }).join(''); }
  function unhex(h) { var a = new Uint8Array(h.length / 2); for (var i = 0; i < a.length; i++) a[i] = parseInt(h.substr(i * 2, 2), 16); return a; }
  function b64(buf) { var s = ''; new Uint8Array(buf).forEach(function (b) { s += String.fromCharCode(b); }); return btoa(s); }
  function unb64(s) { var bin = atob(s), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; }
  function sha256(text) { return crypto.subtle.digest('SHA-256', enc.encode(text)).then(hex); }
  function pbkdf2(password, saltHex, iterations) {
    return crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']).then(function (k) {
      return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(saltHex), iterations: iterations }, k, 256);
    }).then(hex);
  }
  // Zamanlama saldırısına karşı sabit süreli karşılaştırma
  function safeEqual(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
    var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return r === 0;
  }
  function randomHex(n) { var a = new Uint8Array(n); crypto.getRandomValues(a); return hex(a); }

  KK.crypto = { hasCrypto: hasCrypto, sha256: sha256, pbkdf2: pbkdf2, safeEqual: safeEqual, randomHex: randomHex, hex: hex, unhex: unhex, b64: b64, unb64: unb64 };

  /* ===================== Şifreli depo (AES-GCM) =====================
   * Anahtar "çıkarılamaz" (extractable:false) bir CryptoKey olarak IndexedDB'de tutulur.
   * localStorage'a yalnızca {iv, ct} (şifreli metin) yazılır. IndexedDB yoksa
   * veriler yalnızca bellekte tutulur (kalıcı değildir) ve bu durum arayüzde gösterilir.
   */
  var secureStore = (function () {
    var key = null, mode = 'yok', memory = {};
    function idbOpen() {
      return new Promise(function (res, rej) {
        if (!root.indexedDB) return rej(new Error('IndexedDB yok'));
        var r = indexedDB.open('kalkankent-anahtar', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('k'); };
        r.onsuccess = function () { res(r.result); };
        r.onerror = function () { rej(r.error); };
      });
    }
    function idbGet(db, id) { return new Promise(function (res, rej) { var t = db.transaction('k', 'readonly').objectStore('k').get(id); t.onsuccess = function () { res(t.result); }; t.onerror = function () { rej(t.error); }; }); }
    function idbPut(db, id, v) { return new Promise(function (res, rej) { var t = db.transaction('k', 'readwrite').objectStore('k').put(v, id); t.onsuccess = function () { res(); }; t.onerror = function () { rej(t.error); }; }); }
    function init() {
      if (!hasCrypto()) { mode = 'bellek'; return Promise.resolve(mode); }
      return idbOpen().then(function (db) {
        return idbGet(db, 'aes').then(function (k) {
          if (k) return k;
          return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']).then(function (nk) { return idbPut(db, 'aes', nk).then(function () { return nk; }); });
        });
      }).then(function (k) { key = k; mode = 'aes-gcm'; return mode; })
        .catch(function () { mode = 'bellek'; return mode; });
    }
    function set(name, obj) {
      var json = JSON.stringify(obj);
      if (mode !== 'aes-gcm') { memory[name] = json; return Promise.resolve(); }
      var iv = crypto.getRandomValues(new Uint8Array(12));
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, enc.encode(json)).then(function (ct) {
        try { localStorage.setItem('kk_enc_' + name, JSON.stringify({ v: 1, iv: b64(iv), ct: b64(ct) })); }
        catch (e) { memory[name] = json; }
      });
    }
    function get(name, fallback) {
      if (mode !== 'aes-gcm') return Promise.resolve(memory[name] ? JSON.parse(memory[name]) : fallback);
      var raw = localStorage.getItem('kk_enc_' + name);
      if (!raw) return Promise.resolve(fallback);
      try {
        var o = JSON.parse(raw);
        return crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(o.iv) }, key, unb64(o.ct))
          .then(function (pt) { return JSON.parse(new TextDecoder().decode(pt)); })
          .catch(function () { return fallback; }); // bozulmuş/kurcalanmış şifreli veri: GCM etiketi doğrulanamaz
      } catch (e) { return Promise.resolve(fallback); }
    }
    function remove(name) { delete memory[name]; localStorage.removeItem('kk_enc_' + name); }
    return { init: init, set: set, get: get, remove: remove, mode: function () { return mode; } };
  })();
  KK.secureStore = secureStore;

  /* ===================== Hash zincirli denetim kaydı =====================
   * Her kayıt bir önceki kaydın SHA-256 özetini içerir:
   *   hash_i = SHA256( i | zaman | aktör | işlem | ayrıntı | hash_{i-1} )
   * Tek bir kayıt sonradan değiştirilirse o kayıttan sonraki tüm zincir kırılır
   * ve verify() bunu ilk bozulan kayıt numarasıyla birlikte raporlar.
   */
  var audit = (function () {
    var GENESIS = '0'.repeat(64), MAX = 500;
    var chain = [], queue = Promise.resolve(), listeners = [];
    function payload(e) { return [e.i, e.ts, e.actor, e.action, e.detail, e.prev].join('|'); }
    function load() { return secureStore.get('audit', []).then(function (c) { chain = Array.isArray(c) ? c : []; }); }
    function append(actor, action, detail) {
      queue = queue.then(function () {
        var prev = chain.length ? chain[chain.length - 1].hash : GENESIS;
        var e = { i: chain.length ? chain[chain.length - 1].i + 1 : 0, ts: new Date().toISOString(), actor: String(actor).slice(0, 40), action: String(action).slice(0, 40), detail: String(detail || '').slice(0, 300), prev: prev };
        return sha256(payload(e)).then(function (h) {
          e.hash = h; chain.push(e);
          if (chain.length > MAX) chain = chain.slice(-MAX); // saklama sınırı (en eski kayıtlar düşer, zincir bağlantısı korunur)
          return secureStore.set('audit', chain);
        }).then(function () { listeners.forEach(function (fn) { fn(e); }); return e; });
      }).catch(function (err) { console.warn('Denetim kaydı yazılamadı', err); });
      return queue;
    }
    function verify() {
      var list = chain.slice();
      var p = Promise.resolve({ ok: true, count: list.length });
      list.forEach(function (e, idx) {
        p = p.then(function (r) {
          if (!r.ok) return r;
          if (idx > 0 && e.prev !== list[idx - 1].hash) return { ok: false, brokenAt: e.i, reason: 'Önceki özet bağlantısı kopuk', count: list.length };
          return sha256(payload(e)).then(function (h) {
            return h === e.hash ? r : { ok: false, brokenAt: e.i, reason: 'Kayıt içeriği değiştirilmiş (özet tutmuyor)', count: list.length };
          });
        });
      });
      return p;
    }
    // Yalnızca DEMO amaçlı: bir kaydın içeriğini özetini güncellemeden değiştirir
    function tamperForDemo() {
      if (!KK.auth || !KK.auth.can('audit.tamper')) return Promise.resolve(null);
      if (chain.length < 3) return Promise.resolve(null);
      var idx = Math.floor(chain.length / 2);
      chain[idx] = Object.assign({}, chain[idx], { detail: chain[idx].detail + ' [SİLİNDİ]' , actor: 'bilinmeyen' });
      return secureStore.set('audit', chain).then(function () { return chain[idx].i; });
    }
    function reset(actor) { if (!KK.auth || !KK.auth.can('data.reset')) return Promise.resolve(null); chain = []; return secureStore.set('audit', chain).then(function () { return append(actor, 'KAYIT_SIFIRLANDI', 'Denetim kaydı yönetici tarafından arşivlenip sıfırlandı'); }); }
    return {
      load: load, append: append, verify: verify, tamperForDemo: tamperForDemo, reset: reset,
      list: function () { return chain.slice(); }, head: function () { return chain.length ? chain[chain.length - 1].hash : GENESIS; },
      onAppend: function (fn) { listeners.push(fn); }
    };
  })();
  KK.audit = audit;

  /* ===================== İndirme ===================== */
  function download(filename, content, mime) {
    var blob = new Blob([content], { type: mime || 'application/octet-stream' });
    var url = URL.createObjectURL(blob);
    var a = el('a', { href: url, download: filename, class: 'sr-only' });
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1000);
  }

  KK.ui = { el: el, clear: clear, $: $, $all: $all, icon: icon, toast: toast, fmtTime: fmtTime, fmtDateTime: fmtDateTime, fmtNum: fmtNum, download: download };
})(window);
