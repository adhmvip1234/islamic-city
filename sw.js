// sw.js — كاش أوفلاين كامل بعد أول تحميل
const CACHE = 'islamic-city-v1';
const FILES = [
  './', './index.html', './manifest.webmanifest',
  './src/main.js', './src/city.js', './src/mosque.js', './src/souq.js', './src/houses.js',
  './src/props.js', './src/geom.js', './src/sky.js', './src/textures.js', './src/controls.js', './src/quality.js',
  './vendor/three.module.min.js', './vendor/BufferGeometryUtils.js',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
