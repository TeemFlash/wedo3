/* WeDo 3.0 — офлайн-режим: файлы приложения сохраняются на устройстве */
var CACHE = 'wedo3-v23';
var FILES = ['./', 'index.html', 'code.html', 'instructions.html', 'settings.html', 'css/home.css', 'js/book.js', 'js/instructions.js', 'js/settings.js', 'css/app.css', 'js/blocks.js', 'js/hub.js', 'js/engine.js', 'js/ui.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  'build.html', 'css/build.css', 'js/ldraw.js', 'js/render.js', 'js/sets.js', 'js/sets/wedo2.js', 'js/models.js', 'js/library.js', 'js/pdf.js', 'js/build.js', 'js/kitgeo.js', 'js/phys.js', 'js/wires.js', 'js/kit.js', 'js/bases.js', 'js/assemble.js', 'js/strong.js', 'js/brace.js', 'js/know.js', 'js/maker.js', 'js/ai.js', 'parts/CREDITS.txt'].concat(
  /* 3D-модели деталей набора, чтобы инструкции работали без интернета */
  ['10928', '14769p01', '15535', '17114', '18575', '18651', '18674', '18746', '19071c01', '20841', '20844', '21980', '2654a', '2780', '2815', '29219', '3001', '3003', '3004', '3010', '3023', '3040b', '3062b', '3069b', '31493', '3176', '32001', '32012', '32059', '32062', '32123a', '32198', '32270', '32474', '32524', '32526', '32530', '32905', '3648b', '3665a', '3666', '3700', '3701', '3702', '3703', '3706', '3709b', '3710', '3713', '3737', '3738', '3743', '3895', '4032b', '4162', '4185', '42022', '4282', '4286', '4287b', '44294', '44728', '4519', '45590', '4727', '50950', '55982', '56891', '57909', '59443', '60474', '60479', '60481', '6141', '6143', '61485', '64799', '6562', '6588', '73587', '85984', '87083', '87087', '92013', '92402', '93273', '98138p07', '98262', '2458', '32013'].map(function (id) { return 'parts/' + id + '.json'; }),
  /* готовые модели и их картинки */
  ['dragster', 'formula', 'lemans', 'hotrod', 'buggy', 'dakar', 'trex', 'truck', 'loco', 'elephant', 'raider', 'monkey', 'dog'].map(function (k) { return 'js/lib/' + k + '.js'; }),
  ['dragster', 'formula', 'lemans', 'hotrod', 'buggy', 'dakar', 'trex', 'truck', 'loco', 'elephant', 'raider', 'monkey', 'dog'].map(function (k) { return 'icons/lib/' + k + '.webp'; }));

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
  if (e.request.method !== 'GET' || /api\.anthropic\.com/.test(e.request.url)) return;
  e.respondWith(fetch(e.request).then(function (res) {
    var copy = res.clone();
    caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
    return res;
  }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); }));
});
