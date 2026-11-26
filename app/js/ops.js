/*
 * KalkanKent — Şehir Kalkanı (belediye operasyon merkezi)
 *  - KK.sim   : kurgusal IoT sensör simülasyonu + anomali tespiti + otomatik olay müdahalesi
 *  - KK.radar : vatandaşların anonim dolandırıcılık bildirimleri + belediye uyarı yayını
 *  - Ekranlar : Operasyon, Olaylar, Radar, Denetim zinciri
 * Tüm cihazlar, değerler ve saldırılar KURGUSALDIR; gerçek hiçbir sisteme bağlanılmaz.
 */
(function (root) {
  'use strict';
  var KK = root.KK, ui = KK.ui, el = ui.el;

  function noise(a) { return (Math.random() + Math.random() + Math.random() - 1.5) * a; } // sınırlı gürültü

  /* =================== Cihaz tanımları =================== */
  var TYPES = {
    trafik: { label: 'Trafik ışığı', unit: 'araç/dk', digits: 0, color: '#3D8BFF', cfg: { min: 0, max: 150, maxDelta: 25, minStd: 2, zMax: 5, window: 20 } },
    su: { label: 'Su basıncı', unit: 'bar', digits: 2, color: '#19D3C5', cfg: { min: 0, max: 10, maxDelta: 0.6, minStd: 0.05, zMax: 4.5, window: 30, cusum: { k: 0.5, h: 10, sdFloor: 0.08 } } },
    enerji: { label: 'Trafo yükü', unit: '%', digits: 0, color: '#FFB020', cfg: { min: 0, max: 120, maxDelta: 12, minStd: 1.5, zMax: 5, window: 20 } },
    hava: { label: 'Hava kalitesi PM2.5', unit: 'µg/m³', digits: 0, color: '#2ED47A', cfg: { min: 0, max: 500, maxDelta: 15, minStd: 1, zMax: 5, window: 20 } },
    ag: { label: 'IoT ağ geçidi', unit: 'mesaj/sn', digits: 0, color: '#B57CFF', cfg: { min: 0, max: 80, maxDelta: 40, minStd: 2, zMax: 6, window: 20 } }
  };
  var DEVICES = [
    { id: 'TRF-01', type: 'trafik', name: 'Cumhuriyet Bulvarı kavşağı', x: 300, y: 205, base: function (t) { return 42 + 14 * Math.sin(t / 90) + noise(4); } },
    { id: 'TRF-02', type: 'trafik', name: 'Liman kavşağı', x: 590, y: 300, base: function (t) { return 34 + 10 * Math.sin(t / 70 + 1) + noise(4); } },
    { id: 'TRF-03', type: 'trafik', name: 'Okul bölgesi geçidi', x: 160, y: 330, base: function (t) { return 22 + 8 * Math.sin(t / 60 + 2) + noise(3); } },
    { id: 'SU-01', type: 'su', name: 'Çınar pompa istasyonu', x: 120, y: 120, base: function () { return 4.2 + noise(0.08); } },
    { id: 'SU-02', type: 'su', name: 'Gül Mah. ana hat', x: 420, y: 110, base: function () { return 3.8 + noise(0.08); } },
    { id: 'ENJ-01', type: 'enerji', name: 'Teknopark trafo merkezi', x: 680, y: 120, base: function (t) { return 58 + 15 * Math.sin(t / 120) + noise(3); } },
    { id: 'ENJ-02', type: 'enerji', name: 'Liman trafo merkezi', x: 700, y: 380, base: function (t) { return 46 + 12 * Math.sin(t / 110 + 2) + noise(3); } },
    { id: 'HAVA-01', type: 'hava', name: 'Kent meydanı istasyonu', x: 440, y: 250, base: function (t) { return 18 + 4 * Math.sin(t / 200) + noise(2); } },
    { id: 'HAVA-02', type: 'hava', name: 'Sanayi bölgesi istasyonu', x: 260, y: 390, base: function (t) { return 31 + 5 * Math.sin(t / 180 + 1) + noise(2); } },
    { id: 'GW-01', type: 'ag', name: 'Merkez IoT ağ geçidi', x: 520, y: 175, base: null }
  ];
  var STATUS = { cevrimici: ['Çevrimiçi', 'b-ok'], izole: ['İzole', 'b-kritik'], guvenli: ['Güvenli mod', 'b-orta'], kilit: ['Komut kilidi', 'b-orta'] };
  var ATTACKS = {
    spoof: { label: 'Sensör sahteciliği', icon: 'eye', desc: 'Sahte sensör verisi: su basıncı aniden düşmüş gibi gösterilir (pompaları zorlamak için).', targets: ['su', 'enerji', 'hava'], sev: 'yuksek' },
    drift: { label: 'Yavaş kayma (gizli)', icon: 'bolt', desc: 'Değer her saniye çok az kaydırılır; z-skoru kaçırır, CUSUM yakalar.', targets: ['su'], sev: 'yuksek' },
    command: { label: 'Yetkisiz komut', icon: 'lock', desc: 'Sahte imzalı “TÜM YÖNLER YEŞİL” komutu trafik ışığına gönderilir.', targets: ['trafik'], sev: 'kritik' },
    replay: { label: 'Tekrar (replay) saldırısı', icon: 'log', desc: 'Ağdan yakalanmış eski ama geçerli imzalı bir komut yeniden gönderilir.', targets: ['trafik'], sev: 'yuksek' },
    flood: { label: 'DDoS benzeri istek seli', icon: 'wifi', desc: 'Ağ geçidine saniyede yüzlerce sahte mesaj gönderilir.', targets: ['ag'], sev: 'kritik' }
  };
  var TYPE_LABEL = { spoof: 'Sensör sahteciliği', drift: 'Yavaş kayma / veri zehirleme', command: 'Yetkisiz komut', replay: 'Tekrar saldırısı', flood: 'DDoS benzeri istek seli', invalid: 'Geçersiz veri' };

  /* =================== Simülasyon =================== */
  var sim = (function () {
    var t = 0, timer = null, keys = {}, usedNonces = {}, capturedCmd = null;
    var state = {}; var listeners = []; var feed = []; var incidents = []; var counters = { blocked: 0, dropped: 0 };
    var gwLimiter = new KK.detector.RateLimiter(80, 1000); // ağ geçidi: saniyede en fazla 80 mesaj
    var attacks = {}; // deviceId -> {type, started, step}
    var pipeline = { steps: [], incident: null };

    DEVICES.forEach(function (d) {
      state[d.id] = { dev: d, status: 'cevrimici', value: null, hist: [], detector: new KK.detector.AnomalyDetector(TYPES[d.type].cfg), signal: 'normal', lockUntil: 0 };
    });

    function init() {
      // Her cihaz için bellekte, çıkarılamaz HMAC anahtarı (gerçekte cihazdaki güvenli donanımda saklanır)
      var ps = DEVICES.map(function (d) {
        return crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']).then(function (k) { keys[d.id] = k; });
      });
      return KK.secureStore.get('incidents', []).then(function (list) { incidents = Array.isArray(list) ? list : []; return Promise.all(ps); })
        .then(function () { for (var i = 0; i < 40; i++) tick(true); start(); });
    }
    function start() { if (!timer) timer = setInterval(function () { tick(false); }, 1000); }

    function log(level, text) {
      feed.push({ ts: Date.now(), level: level, text: text });
      if (feed.length > 80) feed.shift();
    }

    function estimate(d) { // dijital ikiz: aynı türdeki sağlıklı cihazların / son iyi değerlerin ortalaması
      var s = state[d.id];
      var m = s.detector.stats.mean();
      return m || s.value;
    }

    function tick(warm) {
      t++;
      // Isınma turlarında zaman damgaları geçmişe yayılır (hız sınırlayıcı penceresi şişmesin)
      var now = warm ? performance.now() - 100000 + t * 1000 : performance.now();
      // Normal cihaz mesajları ağ geçidinden geçer
      var normalMsgs = 9 + Math.round(3 + noise(3));
      for (var n = 0; n < normalMsgs; n++) gwLimiter.hit(now);
      var fl = attacks['GW-01'];
      if (fl && fl.type === 'flood') {
        fl.step++;
        if (fl.step > 8) {
          // Sel bitti: önce saldırı durur, ardından ağ geçidi normal moda döner (aynı turda yeni olay açılmaz)
          delete attacks['GW-01']; fl.ended = true;
          log('o', 'GW-01 istek seli sona erdi; trafik normale döndü.');
        } else {
          var burst = 350 + Math.round(Math.random() * 150);
          var dropped = 0;
          for (var b = 0; b < burst; b++) { if (!gwLimiter.hit(now).allowed) dropped++; }
          counters.dropped += dropped;
        }
      }

      DEVICES.forEach(function (d) {
        var s = state[d.id];
        var real = d.type === 'ag' ? gwLimiter.rate(now) : d.base(t);
        var v = real;
        var atk = attacks[d.id];
        if (atk && atk.type === 'spoof') {
          atk.step++;
          v = d.type === 'su' ? 0.6 + noise(0.05) : d.type === 'enerji' ? 4 + noise(1) : 1 + Math.abs(noise(0.5));
          if (atk.step > 10) delete attacks[d.id];
        } else if (atk && atk.type === 'drift') {
          atk.step++;
          v = real + atk.step * 0.015;
          if (atk.step > 120) delete attacks[d.id];
        }
        var ok = { anomaly: false };
        if (s.status === 'izole') {
          s.value = estimate(d);
          s.hist.push({ v: s.value, est: true, raw: v });
        } else {
          ok = s.detector.check(v);
          s.value = v;
          s.hist.push({ v: v, a: ok.anomaly, mean: ok.mean, std: ok.std });
          if (ok.anomaly && !warm && s.status === 'cevrimici') onAnomaly(d, ok, atk); // aynı cihaz için tekrar tekrar olay açılmaz
        }
        if (d.type === 'ag' && s.status === 'guvenli' && !attacks[d.id] && !ok.anomaly) { s.status = 'cevrimici'; log('o', 'GW-01 mesaj hızı normal; öncelikli trafik modu kapatıldı.'); }
        if (s.hist.length > 120) s.hist.shift();
        if (s.lockUntil && Date.now() > s.lockUntil && s.status === 'kilit') { s.status = 'cevrimici'; s.signal = 'normal'; s.lockUntil = 0; log('o', d.id + ' komut kilidi süresi doldu; kavşak normal döngüye döndü.'); }
      });
      if (!warm && t % 10 === 0) {
        var healthy = DEVICES.filter(function (d) { return state[d.id].status === 'cevrimici'; }).length;
        log(healthy === DEVICES.length ? 'o' : 'w', 'Durum özeti: ' + healthy + '/' + DEVICES.length + ' cihaz çevrimiçi · ağ geçidi ' + Math.round(state['GW-01'].value) + ' mesaj/sn');
      }
      if (!warm) emit('tick');
    }

    function onAnomaly(d, res, atk) {
      var type = res.reasons.some(function (r) { return r.type === 'drift'; }) ? 'drift' : d.type === 'ag' ? 'flood' : res.reasons.some(function (r) { return r.type === 'invalid'; }) ? 'invalid' : 'spoof';
      var detectMs = atk ? Math.round(performance.now() - atk.started) : null;
      log('e', d.id + ' ANOMALİ: ' + res.reasons.map(function (r) { return r.text; }).join(' · '));
      raise({ type: type, device: d, reasons: res.reasons.map(function (r) { return r.text; }), detectMs: detectMs, severity: type === 'flood' ? 'kritik' : 'yuksek' });
      if (atk && (type === 'spoof' || type === 'drift')) delete attacks[d.id];
    }

    /* ---------- Olay müdahale hattı (otomatik) ---------- */
    var RESPONSES = {
      spoof: { action: 'Sensör izole edildi; değer yerine dijital ikiz tahmini kullanılıyor; otomatik pompa/aktüatör kararları donduruldu.', status: 'izole' },
      drift: { action: 'Sensör izole edildi; kalibrasyon referansı korunuyor; dijital ikiz tahminine geçildi.', status: 'izole' },
      invalid: { action: 'Geçersiz veri reddedildi; sensör izole edildi.', status: 'izole' },
      flood: { action: 'Hız sınırlayıcı fazla mesajları düşürüyor; kaynak karantinaya alındı; yalnızca kritik sensör trafiğine öncelik veriliyor.', status: 'guvenli' },
      command: { action: 'Komut reddedildi; kavşak güvenli moda (sarı flaşör) alındı; cihaza 60 sn komut kilidi uygulandı.', status: 'kilit' },
      replay: { action: 'Tekrarlanan komut reddedildi (nonce/zaman damgası); cihaz komut kilidine alındı.', status: 'kilit' }
    };

    var incidentSeq = 0;
    function nextId() {
      var max = incidents.reduce(function (m, x) { var n = parseInt(String(x.id).replace(/\D/g, ''), 10) || 0; return Math.max(m, n); }, 0);
      incidentSeq = Math.max(incidentSeq, max) + 1;
      return 'OLY-' + String(incidentSeq).padStart(4, '0');
    }

    function raise(o) {
      var d = o.device, s = state[d.id], resp = RESPONSES[o.type];
      var inc = {
        id: nextId(), ts: new Date().toISOString(), device: d.id, deviceName: d.name, type: o.type, typeLabel: TYPE_LABEL[o.type],
        severity: o.severity, reasons: o.reasons.join(' · '), action: resp.action, status: 'Açık', detectMs: o.detectMs
      };
      // 1) İzolasyon / güvenli mod — gerçek durum değişikliği
      s.status = resp.status;
      if (d.type === 'trafik') { s.signal = 'safe'; s.lockUntil = Date.now() + 60000; }
      incidents.unshift(inc);
      if (incidents.length > 200) incidents.length = 200; // saklama sınırı
      KK.secureStore.set('incidents', incidents);
      KK.audit.append('kalkankent-otomatik', 'OLAY_' + o.type.toUpperCase(), inc.id + ' ' + d.id + ': ' + inc.typeLabel + ' → ' + resp.action);
      runPipeline(inc);
      ui.toast(inc.id + ' · ' + d.id + ': ' + inc.typeLabel + ' tespit edildi ve otomatik müdahale uygulandı.', 'danger', 6000);
      emit('incident', inc);
      return inc;
    }

    function runPipeline(inc) {
      var labels = [['Tespit', inc.detectMs != null ? (inc.detectMs / 1000).toFixed(2).replace('.', ',') + ' sn' : 'anında'], ['Sınıflandırma', inc.typeLabel], ['İzolasyon', inc.device], ['Güvenli mod', state[inc.device].dev.type === 'trafik' ? 'sarı flaşör' : state[inc.device].dev.type === 'ag' ? 'öncelikli trafik' : 'dijital ikiz'], ['Uyarı', 'operatöre bildirim'], ['Kayıt', 'hash zincirine']];
      pipeline = { incident: inc, steps: labels.map(function (l) { return { label: l[0], sub: l[1], state: 'wait' }; }) };
      pipeline.steps.forEach(function (st, i) {
        setTimeout(function () {
          if (pipeline.incident !== inc) return;
          pipeline.steps.forEach(function (x, j) { x.state = j < i ? 'done' : j === i ? 'active' : 'wait'; });
          if (i === pipeline.steps.length - 1) setTimeout(function () { if (pipeline.incident === inc) { pipeline.steps.forEach(function (x) { x.state = 'done'; }); emit('pipeline'); } }, 350);
          emit('pipeline');
        }, i * 350);
      });
    }

    /* ---------- Komut imzalama ve doğrulama (HMAC-SHA256) ---------- */
    function canonical(c) { return [c.device, c.action, c.ts, c.nonce].join('|'); }
    function signCommand(device, action) { // dışarıya açık: yalnızca Yönetici imzalayabilir
      if (!KK.auth.can('device.command')) return Promise.reject(new Error('Yetkiniz yok (device.command).'));
      return signInternal(device, action);
    }
    function signInternal(device, action) { // simülasyonun "geçmişteki meşru komut" senaryosu için
      var c = { device: device, action: action, ts: Date.now(), nonce: KK.crypto.randomHex(12) };
      return crypto.subtle.sign('HMAC', keys[device], new TextEncoder().encode(canonical(c))).then(function (sig) { c.sig = KK.crypto.hex(sig); return c; });
    }
    function verifyCommand(c) {
      var s = state[c.device];
      if (!s) return Promise.resolve({ ok: false, reason: 'Bilinmeyen cihaz' });
      if (!/^[0-9a-f]{64}$/.test(c.sig || '')) return Promise.resolve({ ok: false, reason: 'İmza yok veya biçimi geçersiz' });
      return crypto.subtle.verify('HMAC', keys[c.device], KK.crypto.unhex(c.sig), new TextEncoder().encode(canonical(c))).then(function (valid) {
        if (!valid) return { ok: false, reason: 'HMAC imzası doğrulanamadı (sahte komut)' };
        if (Math.abs(Date.now() - c.ts) > 30000) return { ok: false, reason: 'Zaman damgası 30 sn penceresinin dışında (eski komut)', replay: true };
        if (usedNonces[c.nonce]) return { ok: false, reason: 'Nonce daha önce kullanılmış (tekrar saldırısı)', replay: true };
        if (s.status === 'kilit' || s.status === 'izole') return { ok: false, reason: 'Cihaz komut kilidinde' };
        usedNonces[c.nonce] = true;
        return { ok: true };
      });
    }
    function applyCommand(c, actor) {
      var t0 = performance.now();
      return verifyCommand(c).then(function (r) {
        var d = state[c.device].dev;
        if (r.ok) {
          state[c.device].signal = c.action === 'BAKIM_MODU' ? 'maint' : 'normal';
          capturedCmd = Object.assign({}, c); // saldırgan senaryosu için "ağdan yakalanmış" kopya
          log('o', d.id + ' imzalı komut kabul edildi: ' + c.action + ' (imza ' + c.sig.slice(0, 12) + '…)');
          KK.audit.append(actor, 'KOMUT_KABUL', d.id + ' → ' + c.action + ' (HMAC doğrulandı)');
          emit('tick');
          return r;
        }
        counters.blocked++;
        log('e', d.id + ' KOMUT REDDEDİLDİ: ' + c.action + ' — ' + r.reason);
        if (!/kilidinde/.test(r.reason)) {
          raise({ type: r.replay ? 'replay' : 'command', device: d, reasons: [r.reason, 'Komut: ' + c.action], detectMs: Math.round(performance.now() - t0), severity: r.replay ? 'yuksek' : 'kritik' });
        } else {
          KK.audit.append('kalkankent-otomatik', 'KOMUT_RED', d.id + ' → ' + c.action + ': ' + r.reason);
          emit('tick');
        }
        return r;
      });
    }

    /* ---------- Saldırı simülasyonları ---------- */
    function launch(type, deviceId, actor) {
      if (!KK.auth.can('ops.simulate')) return Promise.resolve({ ok: false, error: 'Yetkiniz yok (ops.simulate).' });
      var d = state[deviceId] && state[deviceId].dev;
      if (!d || ATTACKS[type].targets.indexOf(d.type) < 0) return Promise.resolve({ ok: false, error: 'Bu saldırı bu cihaza uygulanamaz.' });
      if (state[deviceId].status === 'izole') return Promise.resolve({ ok: false, error: d.id + ' zaten izole. Önce yönetici cihazı geri almalı.' });
      KK.audit.append(actor, 'SİMÜLASYON', ATTACKS[type].label + ' simülasyonu başlatıldı → ' + d.id);
      log('w', '⚠ Simülasyon: ' + ATTACKS[type].label + ' → ' + d.id);
      if (type === 'spoof' || type === 'drift' || type === 'flood') {
        attacks[deviceId] = { type: type, started: performance.now(), step: 0 };
        return Promise.resolve({ ok: true });
      }
      if (type === 'command') {
        var forged = { device: deviceId, action: 'TUM_YONLER_YESIL', ts: Date.now(), nonce: KK.crypto.randomHex(12), sig: KK.crypto.randomHex(32) };
        return applyCommand(forged, 'bilinmeyen-kaynak').then(function () { return { ok: true }; });
      }
      if (type === 'replay') {
        // Saldırgan daha önce ağdan geçerli bir komut yakaladı. Hiç komut yoksa 2 dk önce
        // gönderilmiş ve uygulanmış meşru bir zamanlama komutu varsayılır.
        var p = capturedCmd && capturedCmd.device === deviceId ? Promise.resolve(capturedCmd) : signInternal(deviceId, 'NORMAL_MOD').then(function (c) { c.ts -= 120000; usedNonces[c.nonce] = true; return c; });
        return p.then(function (c) { return applyCommand(Object.assign({}, c), 'bilinmeyen-kaynak'); }).then(function () { return { ok: true }; });
      }
      return Promise.resolve({ ok: false });
    }

    function restore(deviceId, actor) {
      var s = state[deviceId];
      if (!s || !KK.auth.can('device.restore')) return false; // yetki kontrolü işlev içinde de yapılır
      s.status = 'cevrimici'; s.signal = 'normal'; s.lockUntil = 0; s.detector.reset(); delete attacks[deviceId];
      log('o', deviceId + ' yönetici tarafından geri alındı; yeniden kalibre ediliyor.');
      KK.audit.append(actor, 'CİHAZ_GERİ_ALINDI', deviceId + ' çevrimiçi duruma döndürüldü ve yeniden kalibre edildi');
      incidents.forEach(function (i) { if (i.device === deviceId && i.status !== 'Çözüldü') i.status = 'Çözüldü'; });
      KK.secureStore.set('incidents', incidents);
      emit('tick');
    }
    function ackIncident(id, actor) {
      var inc = incidents.filter(function (i) { return i.id === id; })[0];
      if (!inc || inc.status !== 'Açık' || !KK.auth.can('incident.ack')) return;
      inc.status = 'Onaylandı';
      KK.secureStore.set('incidents', incidents);
      KK.audit.append(actor, 'OLAY_ONAYLANDI', id + ' operatör tarafından incelendi');
      emit('incident');
    }
    function clearIncidents(actor) { if (!KK.auth.can('data.reset')) return; incidents = []; KK.secureStore.set('incidents', incidents); KK.audit.append(actor, 'OLAYLAR_SİLİNDİ', 'Olay kayıtları arşivlenip temizlendi'); emit('incident'); }

    function emit(ev, data) { listeners.forEach(function (fn) { try { fn(ev, data); } catch (e) { console.error(e); } }); }

    return {
      init: init, launch: launch, restore: restore, signCommand: signCommand, applyCommand: applyCommand, verifyCommand: verifyCommand, ackIncident: ackIncident, clearIncidents: clearIncidents,
      state: function () { return state; }, feed: function () { return feed; }, incidents: function () { return incidents; }, pipeline: function () { return pipeline; },
      counters: function () { return counters; }, activeAttacks: function () { return attacks; },
      on: function (fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (x) { return x !== fn; }); }; }
    };
  })();
  KK.sim = sim;

  /* =================== Dolandırıcılık Radarı =================== */
  var radar = (function () {
    var KEY = 'kk_radar', QKEY = 'kk_radar_queue', AKEY = 'kk_alert';
    var RETAIN_MS = 7 * 24 * 3600000; // 7 gün saklama
    function read(k) { try { var v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
    function list() { var now = Date.now(); return read(KEY).filter(function (r) { return now - Date.parse(r.ts) < RETAIN_MS; }); }
    function valid(o) {
      return o && Object.prototype.hasOwnProperty.call(KK.citizen.CAT_LABEL, o.category) && ['dusuk', 'orta', 'yuksek', 'kritik'].indexOf(o.level) >= 0 && KK.citizen.MAHALLELER.indexOf(o.mahalle) >= 0;
    }
    function report(o, opts) {
      if (!valid(o)) { ui.toast('Geçersiz bildirim reddedildi.', 'warn'); return false; }
      // Veri minimizasyonu: yalnızca bu 4 alan saklanır
      var rec = { category: o.category, level: o.level, mahalle: o.mahalle, ts: KK.safe.roundToHour(Date.now()), test: !!(opts && opts.test) };
      if (!navigator.onLine && !(opts && opts.test)) {
        var q = read(QKEY); q.push(rec); localStorage.setItem(QKEY, JSON.stringify(q.slice(-100)));
        ui.toast('Çevrimdışısınız: bildirim cihazda kuyruğa alındı, bağlantı gelince iletilecek.', 'warn');
        return true;
      }
      var all = list(); all.push(rec); localStorage.setItem(KEY, JSON.stringify(all.slice(-1000)));
      if (!(opts && opts.test)) ui.toast('Teşekkürler! Anonim bildiriminiz belediye radarına iletildi.', 'ok');
      return true;
    }
    function flushQueue() {
      var q = read(QKEY); if (!q.length) return 0;
      var all = list().concat(q); localStorage.setItem(KEY, JSON.stringify(all.slice(-1000))); localStorage.removeItem(QKEY);
      ui.toast('Bağlantı geri geldi: kuyruktaki ' + q.length + ' bildirim iletildi.', 'ok');
      return q.length;
    }
    function queueSize() { return read(QKEY).length; }
    function seedTest() {
      var cats = ['kargo', 'kargo', 'kargo', 'banka', 'kamu', 'odul'], lv = ['yuksek', 'kritik'];
      for (var i = 0; i < 24; i++) {
        var m = i < 7 ? 'Gül' : KK.citizen.MAHALLELER[Math.floor(Math.random() * KK.citizen.MAHALLELER.length)];
        report({ category: i < 7 ? 'kargo' : cats[Math.floor(Math.random() * cats.length)], level: lv[i % 2], mahalle: m }, { test: true });
      }
    }
    function clear() { localStorage.removeItem(KEY); }
    function getAlert() { try { var a = JSON.parse(localStorage.getItem(AKEY)); return a && a.text ? a : null; } catch (e) { return null; } }
    function publish(text, actor) {
      if (!KK.auth.can('alert.publish')) return { ok: false, error: 'Uyarı yayınlamak için Yönetici yetkisi gerekir.' };
      var clean = KK.safe.cleanText(text, 160);
      if (clean.length < 10) return { ok: false, error: 'Uyarı metni 10–160 karakter olmalı.' };
      var a = { text: clean, ts: new Date().toISOString(), by: 'Yenikent Belediyesi' };
      localStorage.setItem(AKEY, JSON.stringify(a));
      KK.audit.append(actor, 'UYARI_YAYINLANDI', clean);
      return { ok: true, alert: a };
    }
    function unpublish(actor) { if (!KK.auth.can('alert.publish')) return; localStorage.removeItem(AKEY); KK.audit.append(actor, 'UYARI_KALDIRILDI', 'Vatandaş uyarısı yayından kaldırıldı'); }
    return { report: report, list: list, flushQueue: flushQueue, queueSize: queueSize, seedTest: seedTest, clear: clear, getAlert: getAlert, publish: publish, unpublish: unpublish };
  })();
  KK.radar = radar;

  /* =================== Çizim yardımcıları =================== */
  function setupCanvas(cv) {
    var dpr = root.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return null;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    var ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    return { ctx: ctx, w: w, h: h };
  }
  function sparkline(cv, hist, color) {
    var c = setupCanvas(cv); if (!c || hist.length < 2) return;
    var vals = hist.slice(-50).map(function (p) { return p.v; });
    var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals); if (mx - mn < 1e-6) { mx += 1; mn -= 1; }
    c.ctx.beginPath();
    vals.forEach(function (v, i) { var x = i / (vals.length - 1) * c.w, y = c.h - 3 - (v - mn) / (mx - mn) * (c.h - 6); if (i) c.ctx.lineTo(x, y); else c.ctx.moveTo(x, y); });
    c.ctx.strokeStyle = color; c.ctx.lineWidth = 1.6; c.ctx.stroke();
  }
  function mainChart(cv, s) {
    var c = setupCanvas(cv); if (!c) return;
    var ctx = c.ctx, hist = s.hist.slice(-90), T = TYPES[s.dev.type];
    if (hist.length < 2) return;
    var pad = { l: 46, r: 12, t: 12, b: 22 };
    var vals = hist.map(function (p) { return p.v; });
    var bands = hist.filter(function (p) { return p.mean != null && p.std; });
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    bands.forEach(function (p) { lo = Math.min(lo, p.mean - 3 * p.std); hi = Math.max(hi, p.mean + 3 * p.std); });
    var span = hi - lo || 1; lo -= span * .08; hi += span * .08;
    var W = c.w - pad.l - pad.r, H = c.h - pad.t - pad.b;
    function X(i) { return pad.l + i / (hist.length - 1) * W; }
    function Y(v) { return pad.t + (1 - (v - lo) / (hi - lo)) * H; }
    ctx.font = '11px JetBrains Mono, monospace'; ctx.fillStyle = '#6B809F'; ctx.strokeStyle = 'rgba(31,53,86,.7)'; ctx.lineWidth = 1;
    for (var g = 0; g <= 4; g++) {
      var gv = lo + (hi - lo) * g / 4, gy = Y(gv);
      ctx.beginPath(); ctx.moveTo(pad.l, gy); ctx.lineTo(c.w - pad.r, gy); ctx.stroke();
      ctx.fillText(gv.toFixed(T.digits ? 1 : 0), 4, gy + 4);
    }
    ctx.fillText('son ' + hist.length + ' sn', pad.l, c.h - 5);
    // ±3σ normal bant
    ctx.beginPath(); var started = false;
    hist.forEach(function (p, i) { if (p.mean == null || !p.std) return; var y = Y(p.mean + 3 * p.std); if (!started) { ctx.moveTo(X(i), y); started = true; } else ctx.lineTo(X(i), y); });
    for (var i = hist.length - 1; i >= 0; i--) { var p = hist[i]; if (p.mean == null || !p.std) continue; ctx.lineTo(X(i), Y(p.mean - 3 * p.std)); }
    ctx.closePath(); ctx.fillStyle = 'rgba(25,211,197,.08)'; if (started) ctx.fill();
    // Değer çizgisi
    ctx.beginPath();
    hist.forEach(function (p, i) { if (i) ctx.lineTo(X(i), Y(p.v)); else ctx.moveTo(X(i), Y(p.v)); });
    ctx.strokeStyle = T.color; ctx.lineWidth = 2; ctx.stroke();
    // Tahmin (izole) ve anomali noktaları
    hist.forEach(function (p, i) {
      if (p.a) { ctx.beginPath(); ctx.arc(X(i), Y(p.v), 4.5, 0, Math.PI * 2); ctx.fillStyle = '#FF4D5E'; ctx.fill(); }
      if (p.est) { ctx.beginPath(); ctx.arc(X(i), Y(p.v), 2.2, 0, Math.PI * 2); ctx.fillStyle = '#FFB020'; ctx.fill(); if (p.raw != null && p.raw >= lo && p.raw <= hi) { ctx.beginPath(); ctx.arc(X(i), Y(p.raw), 2, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,77,94,.6)'; ctx.fill(); } }
    });
  }

  function fmtVal(s) { var T = TYPES[s.dev.type]; return s.value == null ? '—' : ui.fmtNum(s.value, T.digits); }

  /* =================== Şehir haritası (dijital ikiz) =================== */
  function buildMap(onSelect) {
    var svg = el('svg:svg', { viewBox: '0 0 800 460', role: 'img', 'aria-label': 'Yenikent dijital ikiz haritası' });
    var g = el('svg:g', {});
    // zemin ızgarası
    for (var x = 0; x <= 800; x += 40) g.appendChild(el('svg:line', { x1: x, y1: 0, x2: x, y2: 460, stroke: '#0E1F36', 'stroke-width': 1 }));
    for (var y = 0; y <= 460; y += 40) g.appendChild(el('svg:line', { x1: 0, y1: y, x2: 800, y2: y, stroke: '#0E1F36', 'stroke-width': 1 }));
    // nehir
    g.appendChild(el('svg:path', { d: 'M0 280 C 120 250, 200 300, 330 290 S 520 330, 640 300 S 760 240, 800 250', stroke: '#123A5C', 'stroke-width': 26, fill: 'none', opacity: '.8' }));
    // mahalle blokları
    [[60, 60, 150, 110, 'Çınar'], [340, 50, 170, 110, 'Gül'], [600, 50, 160, 120, 'Teknopark'], [370, 190, 150, 80, 'Kent Meydanı'], [80, 350, 150, 80, 'Lale'], [220, 340, 140, 90, 'Sanayi'], [560, 330, 200, 100, 'Liman'], [140, 170, 130, 70, 'Yıldız']].forEach(function (b) {
      g.appendChild(el('svg:rect', { x: b[0], y: b[1], width: b[2], height: b[3], rx: 10, fill: '#0F223B', stroke: '#1F3556' }));
      g.appendChild(el('svg:text', { x: b[0] + 10, y: b[1] + 20, fill: '#4F6684', 'font-size': 12, 'font-family': 'Inter, sans-serif', text: b[4] }));
    });
    // yollar
    ['M0 205 H800', 'M300 0 V460', 'M590 0 V460', 'M0 330 H800', 'M120 120 L420 110 L680 120'].forEach(function (d) { g.appendChild(el('svg:path', { d: d, stroke: '#1B3150', 'stroke-width': 7, fill: 'none', 'stroke-linecap': 'round' })); });
    // ağ geçidine bağlantı çizgileri
    var gw = DEVICES.filter(function (d) { return d.id === 'GW-01'; })[0];
    DEVICES.forEach(function (d) { if (d !== gw) g.appendChild(el('svg:line', { x1: d.x, y1: d.y, x2: gw.x, y2: gw.y, stroke: 'rgba(25,211,197,.18)', 'stroke-width': 1, 'stroke-dasharray': '3 4', class: 'link', dataset: { dev: d.id } })); });
    svg.appendChild(g);
    var nodes = {};
    DEVICES.forEach(function (d) {
      var color = TYPES[d.type].color;
      var n = el('svg:g', { class: 'node', transform: 'translate(' + d.x + ' ' + d.y + ')', tabindex: '0', role: 'button', 'aria-label': d.id + ' ' + d.name, dataset: { dev: d.id } });
      n.appendChild(el('svg:circle', { r: 22, class: 'halo', fill: 'rgba(25,211,197,.12)', stroke: '#19D3C5', 'stroke-width': 1 }));
      var ring = el('svg:circle', { r: 13, class: 'ring', stroke: color, fill: '#081425' });
      var core = el('svg:circle', { r: 6, fill: color, class: 'core' });
      n.appendChild(ring); n.appendChild(core);
      n.appendChild(el('svg:text', { x: 17, y: -10, text: d.id }));
      n.addEventListener('click', function () { onSelect(d.id); });
      n.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(d.id); } });
      svg.appendChild(n);
      nodes[d.id] = { g: n, ring: ring, core: core, color: color };
    });
    function update(state, selected) {
      DEVICES.forEach(function (d) {
        var s = state[d.id], nd = nodes[d.id];
        var c = s.status === 'izole' ? '#FF4D5E' : s.status === 'cevrimici' ? nd.color : '#FFB020';
        nd.ring.setAttribute('stroke', c); nd.core.setAttribute('fill', c);
        nd.core.classList.toggle('blink', s.status !== 'cevrimici' || s.signal === 'safe');
        nd.g.classList.toggle('sel', d.id === selected);
      });
      ui.$all('.link', svg).forEach(function (l) { var st = state[l.dataset.dev].status; l.setAttribute('stroke', st === 'izole' ? 'rgba(255,77,94,.0)' : st === 'cevrimici' ? 'rgba(25,211,197,.18)' : 'rgba(255,176,32,.35)'); });
    }
    return { svg: svg, update: update };
  }

  /* =================== Ekran: Operasyon =================== */
  var selected = 'SU-01';
  function renderOps(view, ctx) {
    var state = sim.state();
    var kpis = {
      online: el('div', { class: 'v', id: 'kpiOnline' }), iso: el('div', { class: 'v', id: 'kpiIsolated' }), open: el('div', { class: 'v', id: 'kpiOpen' }), mttd: el('div', { class: 'v', id: 'kpiMttd' }),
      sOnline: el('div', { class: 's' }), sIso: el('div', { class: 's' }), sOpen: el('div', { class: 's' }), sMttd: el('div', { class: 's' })
    };
    var map = buildMap(function (id) { selected = id; refresh(true); });
    var devGrid = el('div', { class: 'devices', id: 'deviceGrid' });
    var devCards = {};
    DEVICES.forEach(function (d) {
      var T = TYPES[d.type];
      var val = el('span', { class: 'val' }), st = el('span', { class: 'badge' }), cv = el('canvas', { 'aria-hidden': 'true' });
      var b = el('button', { type: 'button', class: 'dev', dataset: { dev: d.id }, onclick: function () { selected = d.id; refresh(true); } },
        el('div', { class: 'row' }, el('span', { class: 'id', text: d.id }), st),
        el('div', { class: 'help', text: T.label }),
        el('div', {}, val, el('span', { class: 'unit', text: T.unit })), cv);
      devGrid.appendChild(b);
      devCards[d.id] = { b: b, val: val, st: st, cv: cv };
    });
    var chartTitle = el('h3'), chartSub = el('p', { class: 'desc' }), chartStatus = el('span', { class: 'badge' });
    var chart = el('canvas', { class: 'chart', id: 'mainChart', 'aria-label': 'Seçili sensörün canlı grafiği' });
    var adminBox = el('div', { class: 'row' });
    var pipeBox = el('div', { class: 'pipeline', id: 'pipeline' });
    var pipeTitle = el('p', { class: 'desc', text: 'Henüz olay yok. Aşağıdan bir saldırı simülasyonu başlatın.' });
    var feedBox = el('div', { class: 'feed', id: 'feed', 'aria-live': 'off' });
    var targetSel = el('select', { class: 'input', id: 'attackTarget', 'aria-label': 'Hedef cihaz' });
    var attackType = 'spoof';
    var attackGrid = el('div', { class: 'attack-grid' });
    var attackBtns = {};
    Object.keys(ATTACKS).forEach(function (k) {
      var a = ATTACKS[k];
      var btn = el('button', { type: 'button', class: 'attack', dataset: { attack: k }, disabled: !KK.auth.can('ops.simulate'), onclick: function () { attackType = k; fillTargets(); launch(); } },
        el('b', {}, ui.icon(a.icon), a.label), el('span', { text: a.desc }));
      attackBtns[k] = btn; attackGrid.appendChild(btn);
    });
    function fillTargets() {
      var prev = targetSel.value; ui.clear(targetSel);
      DEVICES.forEach(function (d) { if (ATTACKS[attackType].targets.indexOf(d.type) >= 0) targetSel.appendChild(el('option', { value: d.id, text: d.id + ' · ' + d.name })); });
      if (ui.$all('option', targetSel).some(function (o) { return o.value === prev; })) targetSel.value = prev;
      if (ATTACKS[attackType].targets.indexOf(state[selected].dev.type) >= 0) targetSel.value = selected;
    }
    var atkSelect = el('select', { class: 'input', id: 'attackType', 'aria-label': 'Saldırı türü', onchange: function () { attackType = atkSelect.value; fillTargets(); } });
    Object.keys(ATTACKS).forEach(function (k) { atkSelect.appendChild(el('option', { value: k, text: ATTACKS[k].label })); });
    function launch() {
      atkSelect.value = attackType;
      var target = targetSel.value;
      sim.launch(attackType, target, ctx.session.user).then(function (r) { if (r && r.ok === false && r.error) ui.toast(r.error, 'warn'); else { selected = target; refresh(true); } });
    }

    view.appendChild(el('div', { class: 'grid' },
      el('div', { class: 'grid g4' },
        el('div', { class: 'card kpi' }, el('div', { class: 'l', text: 'Çevrimiçi cihaz' }), kpis.online, kpis.sOnline),
        el('div', { class: 'card kpi' }, el('div', { class: 'l', text: 'İzole / güvenli modda' }), kpis.iso, kpis.sIso),
        el('div', { class: 'card kpi' }, el('div', { class: 'l', text: 'Açık olay' }), kpis.open, kpis.sOpen),
        el('div', { class: 'card kpi' }, el('div', { class: 'l', text: 'Ort. tespit süresi (ölçülen)' }), kpis.mttd, kpis.sMttd)),
      el('div', { class: 'grid g2' },
        el('section', { class: 'card' },
          el('div', { class: 'card-head' }, el('div', { class: 'grow' }, el('h2', { text: 'Yenikent dijital ikizi' }), el('p', { class: 'desc', text: '10 kurgusal IoT cihazı · her saniye yeni ölçüm · cihaza tıklayarak seçin' })), el('span', { class: 'chip ok' }, el('span', { class: 'dot pulse' }), 'CANLI')),
          el('div', { class: 'map-wrap' }, map.svg),
          el('div', { class: 'legend' }, el('span', {}, el('i', { class: 'dot lg-ok' }), 'Normal'), el('span', {}, el('i', { class: 'dot lg-warn' }), 'Güvenli mod / kilit'), el('span', {}, el('i', { class: 'dot lg-bad' }), 'İzole'))),
        el('section', { class: 'card' },
          el('div', { class: 'card-head' }, el('div', { class: 'grow' }, chartTitle, chartSub), chartStatus),
          chart,
          el('div', { class: 'legend' }, el('span', {}, el('i', { class: 'dot lg-band' }), 'Normal bant (ortalama ±3σ)'), el('span', {}, el('i', { class: 'dot lg-bad' }), 'Anomali'), el('span', {}, el('i', { class: 'dot lg-warn' }), 'Dijital ikiz tahmini (izoleyken)')),
          adminBox)),
      el('section', { class: 'card' },
        el('div', { class: 'card-head' }, el('div', { class: 'grow' }, el('h2', { text: 'Saldırı simülatörü' }), el('p', { class: 'desc', text: 'Kurgusal saldırılar yalnızca bu tarayıcıdaki simülasyona uygulanır. KalkanKent’in otomatik tespit ve müdahalesini canlı izleyin.' }))),
        el('div', { class: 'grid g2' }, el('div', {}, el('label', { class: 'lbl', for: 'attackType', text: 'Saldırı türü' }), atkSelect), el('div', {}, el('label', { class: 'lbl', for: 'attackTarget', text: 'Hedef cihaz' }), targetSel)),
        el('div', { class: 'row', style: null }, el('button', { type: 'button', class: 'btn btn-danger', id: 'launchBtn', disabled: !KK.auth.can('ops.simulate'), onclick: launch }, ui.icon('bolt'), 'Seçili saldırıyı başlat')),
        el('p', { class: 'help', text: 'veya hızlı başlat:' }),
        attackGrid),
      el('div', { class: 'grid g2' },
        el('section', { class: 'card' }, el('h2', { text: 'Otomatik olay müdahalesi' }), pipeTitle, pipeBox),
        el('section', { class: 'card' }, el('h2', { text: 'Canlı olay akışı' }), el('p', { class: 'desc', text: 'Sensör anomalileri, komut doğrulamaları ve durum özetleri' }), feedBox)),
      el('section', { class: 'card' }, el('h2', { text: 'Cihazlar' }), el('p', { class: 'desc', text: 'Son 50 saniyenin mini grafikleri' }), devGrid)));
    fillTargets();

    function renderAdmin() {
      ui.clear(adminBox);
      var s = state[selected];
      if (s.status !== 'cevrimici') {
        adminBox.appendChild(el('button', { type: 'button', class: 'btn btn-sm', id: 'restoreBtn', disabled: !KK.auth.can('device.restore'), title: KK.auth.can('device.restore') ? '' : 'Yalnızca Yönetici rolü', onclick: function () { sim.restore(selected, ctx.session.user); ui.toast(selected + ' geri alındı.', 'ok'); } }, ui.icon('check'), 'Cihazı geri al'));
        if (!KK.auth.can('device.restore')) adminBox.appendChild(el('span', { class: 'help', text: 'Cihazı geri almak için Yönetici yetkisi gerekir.' }));
      }
      if (s.dev.type === 'trafik') {
        ['BAKIM_MODU', 'NORMAL_MOD'].forEach(function (a) {
          adminBox.appendChild(el('button', { type: 'button', class: 'btn btn-sm', dataset: { cmd: a }, disabled: !KK.auth.can('device.command'), onclick: function () {
            if (!KK.auth.can('device.command')) return;
            sim.signCommand(selected, a).then(function (c) { return sim.applyCommand(c, ctx.session.user); }).then(function (r) { ui.toast(r.ok ? 'İmzalı komut doğrulandı ve uygulandı: ' + a : 'Komut reddedildi: ' + r.reason, r.ok ? 'ok' : 'warn'); });
          } }, ui.icon('lock'), 'İmzalı komut: ' + (a === 'BAKIM_MODU' ? 'Bakım modu' : 'Normal mod')));
        });
        if (!KK.auth.can('device.command')) adminBox.appendChild(el('span', { class: 'help', text: 'İmzalı komut göndermek için Yönetici yetkisi gerekir.' }));
      }
    }
    var lastSel = null, lastStatus = null;
    function refresh(force) {
      var all = DEVICES.map(function (d) { return state[d.id]; });
      var online = all.filter(function (s) { return s.status === 'cevrimici'; }).length;
      var incs = sim.incidents();
      var measured = incs.filter(function (i) { return i.detectMs != null; });
      kpis.online.textContent = online + ' / ' + DEVICES.length; kpis.sOnline.textContent = 'ağ geçidi ' + Math.round(state['GW-01'].value || 0) + ' mesaj/sn';
      kpis.iso.textContent = String(DEVICES.length - online); kpis.sIso.textContent = sim.counters().blocked + ' komut engellendi · ' + ui.fmtNum(sim.counters().dropped) + ' mesaj düşürüldü';
      kpis.open.textContent = String(incs.filter(function (i) { return i.status === 'Açık'; }).length); kpis.sOpen.textContent = 'toplam ' + incs.length + ' olay kaydı';
      kpis.mttd.textContent = measured.length ? (measured.reduce(function (a, b) { return a + b.detectMs; }, 0) / measured.length / 1000).toFixed(2).replace('.', ',') + ' sn' : '—';
      kpis.sMttd.textContent = measured.length ? measured.length + ' simülasyondan ölçüldü' : 'henüz simülasyon yok';
      map.update(state, selected);
      DEVICES.forEach(function (d) {
        var s = state[d.id], c = devCards[d.id];
        c.val.textContent = fmtVal(s);
        c.st.textContent = STATUS[s.status][0]; c.st.className = 'badge ' + STATUS[s.status][1];
        c.b.classList.toggle('sel', d.id === selected); c.b.classList.toggle('isolated', s.status === 'izole');
        sparkline(c.cv, s.hist, s.status === 'izole' ? '#FF4D5E' : TYPES[d.type].color);
      });
      var s = state[selected], T = TYPES[s.dev.type];
      chartTitle.textContent = s.dev.id + ' · ' + s.dev.name;
      var last = s.hist[s.hist.length - 1] || {};
      chartSub.textContent = T.label + ': ' + fmtVal(s) + ' ' + T.unit + (last.mean != null && last.std ? ' · ortalama ' + ui.fmtNum(last.mean, T.digits || 1) + ' · σ ' + last.std.toFixed(2).replace('.', ',') : '') + (s.dev.type === 'trafik' ? ' · sinyal: ' + (s.signal === 'safe' ? 'SARI FLAŞÖR (güvenli mod)' : s.signal === 'maint' ? 'bakım modu' : 'normal döngü') : '');
      chartStatus.textContent = STATUS[s.status][0]; chartStatus.className = 'badge ' + STATUS[s.status][1];
      mainChart(chart, s);
      if (force || lastSel !== selected || lastStatus !== s.status) { renderAdmin(); lastSel = selected; lastStatus = s.status; }
      renderFeed(); renderPipe();
    }
    function renderFeed() {
      ui.clear(feedBox);
      sim.feed().slice(-40).reverse().forEach(function (f) { feedBox.appendChild(el('div', { class: f.level, text: ui.fmtTime(f.ts) + '  ' + f.text })); });
    }
    function renderPipe() {
      var p = sim.pipeline();
      ui.clear(pipeBox);
      if (!p.incident) { return; }
      pipeTitle.textContent = p.incident.id + ' · ' + p.incident.device + ' · ' + p.incident.typeLabel + ' — ' + p.incident.action;
      p.steps.forEach(function (st, i) { pipeBox.appendChild(el('div', { class: 'step ' + (st.state === 'done' ? 'done' : st.state === 'active' ? 'active' : '') }, el('b', { text: (i + 1) + '. ' + st.label }), st.sub)); });
    }
    refresh(true);
    var off = sim.on(function () { refresh(false); });
    var onResize = function () { refresh(false); };
    root.addEventListener('resize', onResize);
    return function cleanup() { off(); root.removeEventListener('resize', onResize); };
  }

  /* =================== Ekran: Olaylar =================== */
  function renderIncidents(view, ctx) {
    var tbody = el('tbody');
    var filter = el('select', { class: 'input', 'aria-label': 'Durum filtresi', onchange: draw }, el('option', { value: '', text: 'Tüm olaylar' }), el('option', { value: 'Açık', text: 'Açık' }), el('option', { value: 'Onaylandı', text: 'Onaylandı' }), el('option', { value: 'Çözüldü', text: 'Çözüldü' }));
    var count = el('span', { class: 'chip' });
    function rows() { return sim.incidents().filter(function (i) { return !filter.value || i.status === filter.value; }); }
    function draw() {
      ui.clear(tbody);
      var list = rows();
      count.textContent = list.length + ' kayıt';
      if (!list.length) { tbody.appendChild(el('tr', {}, el('td', { colspan: '7', class: 'empty', text: 'Kayıtlı olay yok. Operasyon ekranından bir saldırı simülasyonu başlatın.' }))); return; }
      list.forEach(function (i) {
        var st = i.status === 'Açık' ? 'b-kritik' : i.status === 'Onaylandı' ? 'b-orta' : 'b-ok';
        tbody.appendChild(el('tr', {},
          el('td', { class: 'mono', text: i.id }),
          el('td', { class: 'mono', text: ui.fmtDateTime(i.ts) }),
          el('td', {}, el('b', { text: i.device }), el('div', { class: 'help', text: i.deviceName })),
          el('td', {}, el('span', { class: 'badge b-' + i.severity, text: i.severity.toUpperCase().replace('YUKSEK', 'YÜKSEK').replace('KRITIK', 'KRİTİK') }), ' ', i.typeLabel, el('div', { class: 'help', text: i.reasons })),
          el('td', { text: i.action }),
          el('td', { class: 'mono', text: i.detectMs != null ? (i.detectMs / 1000).toFixed(2).replace('.', ',') + ' sn' : '—' }),
          el('td', {}, el('span', { class: 'badge ' + st, text: i.status }), i.status === 'Açık' && KK.auth.can('incident.ack') ? el('div', {}, el('button', { type: 'button', class: 'btn btn-sm', text: 'Onayla', onclick: function () { sim.ackIncident(i.id, ctx.session.user); draw(); } })) : null)));
      });
    }
    function exportJson() {
      if (!KK.auth.can('incident.export')) return;
      var data = { kaynak: 'KalkanKent (kurgusal simülasyon)', disaAktarim: new Date().toISOString(), aktaran: ctx.session.user, olaylar: rows() };
      ui.download('kalkankent-olaylar.json', JSON.stringify(data, null, 2), 'application/json');
      KK.audit.append(ctx.session.user, 'DIŞA_AKTARIM', rows().length + ' olay JSON olarak dışa aktarıldı');
    }
    function exportCsv() {
      if (!KK.auth.can('incident.export')) return;
      var csv = KK.safe.toCsv(rows(), ['id', 'ts', 'device', 'deviceName', 'typeLabel', 'severity', 'reasons', 'action', 'status', 'detectMs']);
      ui.download('kalkankent-olaylar.csv', csv, 'text/csv;charset=utf-8');
      KK.audit.append(ctx.session.user, 'DIŞA_AKTARIM', rows().length + ' olay CSV olarak dışa aktarıldı (CSV enjeksiyon korumalı)');
    }
    view.appendChild(el('section', { class: 'card' },
      el('div', { class: 'card-head' }, el('div', { class: 'grow' }, el('h2', { text: 'Olay kayıtları' }), el('p', { class: 'desc', text: 'Tüm tespit edilen güvenlik olayları, uygulanan otomatik müdahale ve ölçülen tespit süresi. Kayıtlar tarayıcıda AES-GCM ile şifreli saklanır (en fazla 200 kayıt).' })), count),
      el('div', { class: 'row' }, el('div', {}, filter),
        el('button', { type: 'button', class: 'btn btn-sm', id: 'exportJson', disabled: !KK.auth.can('incident.export'), onclick: exportJson }, ui.icon('download'), 'JSON'),
        el('button', { type: 'button', class: 'btn btn-sm', id: 'exportCsv', disabled: !KK.auth.can('incident.export'), onclick: exportCsv }, ui.icon('download'), 'CSV'),
        KK.auth.can('data.reset') ? el('button', { type: 'button', class: 'btn btn-sm btn-danger', text: 'Kayıtları temizle', onclick: function () { if (confirm('Tüm olay kayıtları silinsin mi? (Denetim zincirine yazılır)')) { sim.clearIncidents(ctx.session.user); draw(); } } }) : null),
      el('div', { class: 'table-wrap' }, el('table', { class: 'tbl', id: 'incidentTable' }, el('thead', {}, el('tr', {}, ['No', 'Zaman', 'Cihaz', 'Tür / neden', 'Otomatik müdahale', 'Tespit', 'Durum'].map(function (h) { return el('th', { text: h }); }))), tbody))));
    draw();
    var off = sim.on(function (ev) { if (ev === 'incident') draw(); });
    return off;
  }

  /* =================== Ekran: Radar =================== */
  var TEMPLATES = [
    'DİKKAT: Mahallemizde sahte kargo/gümrük ücreti SMS’leri artıyor. Bağlantılara tıklamayın, ödeme yapmayın.',
    'UYARI: Belediyemiz adına SMS ile ödeme istenmemektedir. Resmî adres: yenikent.bel.tr',
    'DİKKAT: Bankanız sizden asla şifre veya SMS kodu istemez. Şüpheli mesajları KalkanKent ile kontrol edin.'
  ];
  function renderRadar(view, ctx) {
    var list = radar.list();
    var byM = {}, byC = {}, recent = 0, now = Date.now();
    list.forEach(function (r) { byM[r.mahalle] = (byM[r.mahalle] || 0) + 1; byC[r.category] = (byC[r.category] || 0) + 1; if (now - Date.parse(r.ts) < 24 * 3600000) recent++; });
    var maxM = Math.max.apply(null, [1].concat(Object.keys(byM).map(function (k) { return byM[k]; })));
    var bars = el('div', { class: 'bars', id: 'radarBars' });
    KK.citizen.MAHALLELER.forEach(function (m) {
      var n = byM[m] || 0, fill = el('div', { class: 'fill' }); fill.style.width = (n / maxM * 100) + '%';
      bars.appendChild(el('div', { class: 'bar' }, el('span', { text: m }), el('div', { class: 'track' }, fill), el('b', { text: String(n) })));
    });
    var cats = el('div', { class: 'bars' });
    Object.keys(KK.citizen.CAT_LABEL).forEach(function (c) {
      var n = byC[c] || 0, fill = el('div', { class: 'fill' }); fill.style.width = (list.length ? n / list.length * 100 : 0) + '%';
      cats.appendChild(el('div', { class: 'bar' }, el('span', { text: KK.citizen.CAT_LABEL[c] }), el('div', { class: 'track' }, fill), el('b', { text: String(n) })));
    });
    // Küme tespiti: aynı mahallede aynı kategoride ≥3 bildirim → uyarı önerisi
    var clusters = {};
    list.forEach(function (r) { var k = r.mahalle + '|' + r.category; clusters[k] = (clusters[k] || 0) + 1; });
    var hot = Object.keys(clusters).filter(function (k) { return clusters[k] >= 3; }).sort(function (a, b) { return clusters[b] - clusters[a]; });
    var current = radar.getAlert();
    var ta = el('textarea', { class: 'input', id: 'alertText', maxlength: '160', rows: '3' }); ta.value = TEMPLATES[0];
    var aerr = el('div', { class: 'err', role: 'alert' });
    var tplSel = el('select', { class: 'input', 'aria-label': 'Hazır şablon', onchange: function () { ta.value = tplSel.value; } });
    TEMPLATES.forEach(function (t) { tplSel.appendChild(el('option', { value: t, text: t.slice(0, 60) + '…' })); });
    var canPub = KK.auth.can('alert.publish');
    view.appendChild(el('div', { class: 'grid' },
      el('div', { class: 'grid g3' },
        el('div', { class: 'card kpi' }, el('div', { class: 'l', text: 'Toplam anonim bildirim (7 gün)' }), el('div', { class: 'v', id: 'radarTotal', text: String(list.length) }), el('div', { class: 's', text: list.filter(function (r) { return r.test; }).length + ' tanesi kurgusal test verisi' })),
        el('div', { class: 'card kpi' }, el('div', { class: 'l', text: 'Son 24 saat' }), el('div', { class: 'v', text: String(recent) }), el('div', { class: 's', text: 'zaman damgaları saate yuvarlanır' })),
        el('div', { class: 'card kpi' }, el('div', { class: 'l', text: 'Sıcak bölge (≥3 benzer bildirim)' }), el('div', { class: 'v', text: String(hot.length) }), el('div', { class: 's', text: hot.length ? hot[0].split('|')[0] + ' · ' + KK.citizen.CAT_LABEL[hot[0].split('|')[1]] : 'yok' }))),
      el('div', { class: 'grid g2' },
        el('section', { class: 'card' }, el('h2', { text: 'Mahalleye göre bildirimler' }), el('p', { class: 'desc', text: 'Vatandaşların “Belediyeye anonim bildir” ile gönderdiği şüpheli mesajlar. Mesaj metni ve kişisel veri tutulmaz.' }), bars),
        el('section', { class: 'card' }, el('h2', { text: 'Dolandırıcılık türleri' }), el('p', { class: 'desc', text: 'Kategori, analizörün kural tabanlı tahminidir.' }), cats,
          el('div', { class: 'row' },
            el('button', { type: 'button', class: 'btn btn-sm', id: 'seedRadar', onclick: function () { radar.seedTest(); KK.audit.append(ctx.session.user, 'TEST_VERİSİ', 'Radara 24 kurgusal test bildirimi eklendi'); ctx.rerender(); } }, 'Kurgusal test verisi ekle'),
            KK.auth.can('data.reset') ? el('button', { type: 'button', class: 'btn btn-sm btn-ghost', text: 'Radarı temizle', onclick: function () { radar.clear(); KK.audit.append(ctx.session.user, 'RADAR_TEMİZLENDİ', 'Radar verisi silindi'); ctx.rerender(); } }) : null))),
      el('section', { class: 'card' },
        el('h2', { text: 'Vatandaşlara uyarı yayınla' }),
        el('p', { class: 'desc', text: hot.length ? 'Öneri: ' + hot[0].split('|')[0] + ' Mahallesi’nde “' + KK.citizen.CAT_LABEL[hot[0].split('|')[1]] + '” bildirimleri yoğunlaştı (' + clusters[hot[0]] + ' bildirim). Bir uyarı yayınlamanız önerilir.' : 'Yayınlanan uyarı, KalkanKent’i açan tüm vatandaşların ekranının üstünde görünür (aynı tarayıcıdaki diğer sekmeler dahil).' }),
        current ? el('div', { class: 'urlbox' }, el('span', { class: 'badge b-kritik', text: 'YAYINDA' }), ' ', current.text) : null,
        el('div', { class: 'grid g2' }, el('div', {}, el('label', { class: 'lbl', text: 'Hazır şablon' }), tplSel), el('div', {}, el('label', { class: 'lbl', for: 'alertText', text: 'Uyarı metni (10–160 karakter)' }), ta)),
        aerr,
        el('div', { class: 'row' },
          el('button', { type: 'button', class: 'btn btn-primary', id: 'publishBtn', disabled: !canPub, onclick: function () { var r = radar.publish(ta.value, ctx.session.user); if (!r.ok) { aerr.textContent = r.error; return; } ui.toast('Uyarı yayınlandı.', 'ok'); ctx.refreshAlert(); ctx.rerender(); } }, ui.icon('alert'), 'Uyarıyı yayınla'),
          current ? el('button', { type: 'button', class: 'btn', disabled: !canPub, text: 'Yayından kaldır', onclick: function () { radar.unpublish(ctx.session.user); ctx.refreshAlert(); ctx.rerender(); } }) : null,
          canPub ? null : el('span', { class: 'help', text: 'Uyarı yayınlamak için Yönetici yetkisi gerekir.' })))));
  }

  /* =================== Ekran: Denetim zinciri =================== */
  function renderAudit(view, ctx) {
    var tbody = el('tbody'), status = el('div', { id: 'chainStatus' }), headEl = el('div', { class: 'hash', id: 'chainHead' });
    function draw() {
      ui.clear(tbody);
      var list = KK.audit.list().slice().reverse();
      headEl.textContent = 'Zincir başı (head) SHA-256: ' + KK.audit.head();
      if (!list.length) tbody.appendChild(el('tr', {}, el('td', { colspan: '5', class: 'empty', text: 'Kayıt yok.' })));
      list.slice(0, 150).forEach(function (e) {
        tbody.appendChild(el('tr', { dataset: { i: String(e.i) } },
          el('td', { class: 'mono', text: '#' + e.i }), el('td', { class: 'mono', text: ui.fmtDateTime(e.ts) }), el('td', { class: 'mono', text: e.actor }),
          el('td', {}, el('b', { text: e.action }), el('div', { class: 'help', text: e.detail })),
          el('td', {}, el('div', { class: 'hash', text: 'önceki: ' + e.prev.slice(0, 16) + '…' }), el('div', { class: 'hash', text: 'özet: ' + e.hash.slice(0, 16) + '…' }))));
      });
    }
    function verify() {
      status.className = 'chip'; status.textContent = 'Doğrulanıyor…';
      return KK.audit.verify().then(function (r) {
        if (r.ok) { status.className = 'chip ok'; status.textContent = '✓ Zincir sağlam — ' + r.count + ' kaydın tamamı doğrulandı'; }
        else { status.className = 'chip danger'; status.textContent = '✗ KURCALAMA TESPİT EDİLDİ — kayıt #' + r.brokenAt + ': ' + r.reason; ui.toast('Denetim kaydında kurcalama tespit edildi (#' + r.brokenAt + ').', 'danger'); }
        return r;
      });
    }
    view.appendChild(el('section', { class: 'card' },
      el('div', { class: 'card-head' }, el('div', { class: 'grow' }, el('h2', { text: 'Kurcalamaya dayanıklı denetim zinciri' }),
        el('p', { class: 'desc', text: 'Her kayıt, bir önceki kaydın SHA-256 özetini içerir. Geçmişteki tek bir kayıt değiştirilirse zincir kırılır ve doğrulama hangi kayıtta kırıldığını gösterir. Kayıtlar tarayıcıda AES-GCM ile şifreli saklanır.' }))),
      el('div', { class: 'row' },
        el('button', { type: 'button', class: 'btn btn-primary', id: 'verifyChain', onclick: verify }, ui.icon('check'), 'Zinciri doğrula'),
        el('button', { type: 'button', class: 'btn btn-sm', id: 'exportAudit', onclick: function () { ui.download('kalkankent-denetim-zinciri.json', JSON.stringify({ algoritma: 'SHA-256(i|ts|actor|action|detail|prev)', head: KK.audit.head(), kayitlar: KK.audit.list() }, null, 2), 'application/json'); } }, ui.icon('download'), 'Zinciri dışa aktar'),
        KK.auth.can('audit.tamper') ? el('button', { type: 'button', class: 'btn btn-sm btn-danger', id: 'tamperBtn', onclick: function () {
          KK.audit.tamperForDemo().then(function (i) { if (i == null) { ui.toast('Demo için en az 3 kayıt gerekli.', 'warn'); return; } ui.toast('DEMO: #' + i + ' numaralı kaydın içeriği değiştirildi. Şimdi zinciri doğrulayın.', 'warn'); draw(); });
        } }, ui.icon('alert'), 'Kurcalama demosu') : null,
        KK.auth.can('data.reset') ? el('button', { type: 'button', class: 'btn btn-sm btn-ghost', text: 'Zinciri sıfırla', onclick: function () { if (confirm('Denetim zinciri sıfırlansın mı?')) KK.audit.reset(ctx.session.user).then(draw); } }) : null,
        status),
      headEl,
      el('div', { class: 'table-wrap' }, el('table', { class: 'tbl', id: 'auditTable' }, el('thead', {}, el('tr', {}, ['#', 'Zaman', 'Aktör', 'İşlem', 'Hash bağlantısı'].map(function (h) { return el('th', { text: h }); }))), tbody))));
    draw();
    KK.audit.onAppend(function () { if (document.body.contains(tbody)) draw(); });
  }

  KK.ops = { renderOps: renderOps, renderIncidents: renderIncidents, renderRadar: renderRadar, renderAudit: renderAudit, DEVICES: DEVICES, TYPES: TYPES, ATTACKS: ATTACKS };
})(window);
