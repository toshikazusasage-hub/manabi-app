/* オフライン用 Service Worker。ファイルを変えたら VERSION を上げる */
var VERSION = 'manabi-v9-20261223';
var FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'js/core/storage.js',
  'js/core/numpad.js',
  'js/core/kanapad.js',
  'js/core/handwrite.js',
  'js/core/app.js',
  'js/catalog.js',
  'js/subjects/gaisu/problems.js',
  'js/subjects/gaisu/diagrams.js',
  'js/subjects/gaisu/screens.js',
  'js/subjects/hissan/logic.js',
  'js/subjects/hissan/screens.js',
  'js/subjects/chu-kokugo/kanji-data.js',
  'js/subjects/chu-kokugo/kanji.js'
];

self.addEventListener('install', function (e) {
  // ブラウザの HTTP キャッシュ（GitHub Pages は10分）を通さず、必ずサーバーの最新を取る
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  // 同じドメインの別アプリ（席決めなど）のキャッシュは消さない。'v8-…' は接頭辞を付ける前の自分のキャッシュ
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION && /^(manabi-|v\d+-)/.test(k); }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// キャッシュ優先（オフラインでも動く）
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (hit) { return hit || fetch(e.request); }));
});
