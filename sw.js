/* WeDo 3.0 — офлайн-режим: файлы приложения сохраняются на устройстве */
var CACHE = 'wedo3-v5';
var FILES = ['./', 'index.html', 'code.html', 'instructions.html', 'settings.html', 'css/home.css', 'js/book.js', 'js/instructions.js', 'js/settings.js', 'css/app.css', 'js/blocks.js', 'js/hub.js', 'js/engine.js', 'js/ui.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  'build.html', 'css/build.css', 'js/ldraw.js', 'js/models.js', 'js/pdf.js', 'js/build.js', 'parts/CREDITS.txt'].concat(
  /* 3D-модели деталей набора, чтобы инструкции работали без интернета */
  ['19071', '20841', '20844', '21980', '3001', '3003', '3004', '3005', '3008', '3009', '3010', '3020', '3022', '3023', '3024', '3032', '3034', '3039', '3040b', '3062b', '3068b', '3069b', '32073', '3460', '3622', '3647', '3648b', '3649', '3666', '3700', '3701', '3702', '3705', '3706', '3707', '3708', '3710', '3713', '3795', '3894', '3895', '4519', '55982', '56898'].map(function (id) { return 'parts/' + id + '.json'; }));

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
/* Сначала сеть (чтобы сразу видеть исправления), без сети — сохранённая копия */
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(function (res) {
    var copy = res.clone();
    caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
    return res;
  }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); }));
});
