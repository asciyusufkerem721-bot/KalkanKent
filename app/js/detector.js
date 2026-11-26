/*
 * KalkanKent — IoT Anomali Dedektörü
 * --------------------------------
 * Her sensör için ayrı bir dedektör çalışır ve 4 bağımsız kontrol yapar:
 *  1) Fiziksel aralık kontrolü  : değer cihazın fiziksel sınırları dışında mı?
 *  2) Z-skoru (kayan pencere)    : değer son N ölçümün ortalamasından kaç standart sapma uzak?
 *  3) Değişim hızı               : iki ölçüm arasındaki sıçrama fiziksel olarak mümkün mü?
 *  4) CUSUM (birikimli toplam)   : z-skorunun kaçırdığı yavaş kayma (drift) saldırıları
 * Ayrıca mesaj hızı sınırlayıcı (rate limiter) DDoS benzeri seli yakalar.
 * Önemli tasarım kararı: anomali olarak işaretlenen değer referans pencereye
 * EKLENMEZ. Böylece saldırgan sahte verilerle "normal"i yavaşça zehirleyemez.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else { root.KK = root.KK || {}; root.KK.detector = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function RollingStats(size) {
    this.size = size; this.buf = [];
  }
  RollingStats.prototype.push = function (x) { this.buf.push(x); if (this.buf.length > this.size) this.buf.shift(); };
  RollingStats.prototype.count = function () { return this.buf.length; };
  RollingStats.prototype.mean = function () {
    if (!this.buf.length) return 0;
    return this.buf.reduce(function (a, b) { return a + b; }, 0) / this.buf.length;
  };
  RollingStats.prototype.std = function () {
    var n = this.buf.length; if (n < 2) return 0;
    var m = this.mean();
    var v = this.buf.reduce(function (a, b) { return a + (b - m) * (b - m); }, 0) / (n - 1);
    return Math.sqrt(v);
  };
  RollingStats.prototype.last = function () { return this.buf[this.buf.length - 1]; };

  /**
   * cfg: { min, max, window, zMax, minStd, maxDelta, cusum: {k, h} | null, warmup }
   */
  function AnomalyDetector(cfg) {
    this.cfg = Object.assign({ window: 30, zMax: 4.5, minStd: 0.0001, warmup: 15, cusum: null }, cfg);
    this.stats = new RollingStats(this.cfg.window);
    this.ref = null; this.refStd = null; // CUSUM için sabit kalibrasyon referansı
    this.calib = [];
    this.sPos = 0; this.sNeg = 0;
  }

  AnomalyDetector.prototype.check = function (x) {
    var c = this.cfg, reasons = [];
    var z = 0, mean = this.stats.mean(), std = Math.max(this.stats.std(), c.minStd);
    if (typeof x !== 'number' || !isFinite(x)) {
      return { anomaly: true, reasons: [{ type: 'invalid', text: 'Geçersiz ölçüm (sayı değil)' }], z: 0, mean: mean, std: std };
    }
    if (x < c.min || x > c.max) reasons.push({ type: 'range', text: 'Fiziksel aralık dışı (' + c.min + '–' + c.max + ')' });
    var warmed = this.stats.count() >= c.warmup;
    if (warmed) {
      z = (x - mean) / std;
      if (Math.abs(z) > c.zMax) reasons.push({ type: 'zscore', text: 'Z-skoru ' + z.toFixed(1) + ' (eşik ±' + c.zMax + ')' });
      var last = this.stats.last();
      if (c.maxDelta != null && Math.abs(x - last) > c.maxDelta) reasons.push({ type: 'rate', text: 'Ani sıçrama: ' + (x - last).toFixed(2) + ' (izin verilen ±' + c.maxDelta + ')' });
    }
    if (c.cusum) {
      if (this.ref === null) {
        this.calib.push(x);
        if (this.calib.length >= c.window) {
          var m = this.calib.reduce(function (a, b) { return a + b; }, 0) / this.calib.length;
          var sd = Math.sqrt(this.calib.reduce(function (a, b) { return a + (b - m) * (b - m); }, 0) / (this.calib.length - 1));
          this.ref = m; this.refStd = Math.max(sd, c.cusum.sdFloor || c.minStd);
        }
      } else if (!reasons.length) {
        var d = (x - this.ref) / this.refStd;
        this.sPos = Math.max(0, this.sPos + d - c.cusum.k);
        this.sNeg = Math.max(0, this.sNeg - d - c.cusum.k);
        if (this.sPos > c.cusum.h || this.sNeg > c.cusum.h) {
          reasons.push({ type: 'drift', text: 'Yavaş kayma (CUSUM ' + Math.max(this.sPos, this.sNeg).toFixed(1) + ' > ' + c.cusum.h + ')' });
          this.sPos = 0; this.sNeg = 0;
        }
      }
    }
    var anomaly = reasons.length > 0;
    if (!anomaly) this.stats.push(x); // zehirlenmeye karşı: anomali referansa girmez
    return { anomaly: anomaly, reasons: reasons, z: z, mean: mean, std: std };
  };

  AnomalyDetector.prototype.reset = function () {
    this.stats = new RollingStats(this.cfg.window);
    this.ref = null; this.calib = []; this.sPos = 0; this.sNeg = 0;
  };

  /** Kayan pencereli mesaj hızı sınırlayıcı (ör. saniyede en fazla 50 mesaj) */
  function RateLimiter(maxPerWindow, windowMs) {
    this.max = maxPerWindow; this.windowMs = windowMs; this.times = [];
  }
  RateLimiter.prototype.hit = function (now) {
    while (this.times.length && now - this.times[0] > this.windowMs) this.times.shift();
    this.times.push(now);
    return { allowed: this.times.length <= this.max, rate: this.times.length };
  };
  RateLimiter.prototype.rate = function (now) {
    while (this.times.length && now - this.times[0] > this.windowMs) this.times.shift();
    return this.times.length;
  };

  return { RollingStats: RollingStats, AnomalyDetector: AnomalyDetector, RateLimiter: RateLimiter };
});
