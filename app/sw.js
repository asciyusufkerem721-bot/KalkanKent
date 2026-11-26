/* KalkanKent — Service Worker: uygulama dosyalarını önbelleğe alır; internet kesilse de çalışır. */
var CACHE = 'kalkankent-v1';
var FILES = [
  './', './index.html', './manifest.webmanifest', './css/app.css',
  './js/safe.js', './js/analyzer.js', './js/detector.js', './js/core.js', './js/auth.js', './js/citizen.js', './js/ops.js', './js/security.js', './js/main.js',
  '../assets/fonts/fonts.css', '../assets/fonts/inter-tr.woff2', '../assets/fonts/spacegrotesk-tr.woff2', '../assets/fonts/jetbrainsmono-tr.woff2',
  '../assets/brand/icon.svg', '../assets/brand/favicon.svg', '../assets/brand/favicon-32.png', '../assets/brand/icon-192.png'
];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) { return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
// Ağ öncelikli: güncel dosya varsa onu kullan, ağ yoksa önbellekten ver
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(fetch(e.request).then(function (res) {
    var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
    return res;
  }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); }));
});
