/*
 * KalkanKent — Güvenli veri yardımcıları (saf fonksiyonlar, Node testlerinde de çalışır)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else { root.KK = root.KK || {}; root.KK.safe = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /** Serbest metni temizler: kontrol karakterlerini atar, boşlukları sadeleştirir, uzunluğu sınırlar */
  function cleanText(raw, maxLen) {
    if (typeof raw !== 'string') return '';
    var s = raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200D\u2060\uFEFF]/g, '').replace(/\s+/g, ' ').trim();
    return s.slice(0, maxLen);
  }

  /** Kullanıcı adı: yalnızca küçük harf, rakam, nokta, alt çizgi; 3–32 karakter */
  function isValidUsername(u) { return typeof u === 'string' && /^[a-z0-9._]{3,32}$/.test(u); }

  /**
   * CSV enjeksiyonuna karşı hücre kaçışlama.
   * Excel/LibreOffice, = + - @ ile başlayan hücreleri formül olarak çalıştırabilir.
   * Bu yüzden başına ' eklenir; ayrıca tırnak ve ayraçlar RFC 4180'e göre kaçışlanır.
   */
  function csvCell(v) {
    var s = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    if (/[",;\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  function toCsv(rows, headers) {
    var out = [headers.map(csvCell).join(',')];
    rows.forEach(function (r) { out.push(headers.map(function (h) { return csvCell(r[h]); }).join(',')); });
    return '\uFEFF' + out.join('\r\n'); // BOM: Excel Türkçe karakterleri doğru göstersin
  }

  /** Zaman damgasını saate yuvarlar (radar bildirimlerinde veri minimizasyonu) */
  function roundToHour(ts) { var d = new Date(ts); d.setMinutes(0, 0, 0); return d.toISOString(); }

  return { cleanText: cleanText, isValidUsername: isValidUsername, csvCell: csvCell, toCsv: toCsv, roundToHour: roundToHour };
});
