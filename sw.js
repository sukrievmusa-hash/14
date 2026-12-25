// Офлайн-кэш «Стальной эры»: сначала сеть (чтобы обновления приходили сразу), без сети — из кэша.
const C = 'steel-era-v8';
const CORE = ['./', 'index.html', 'manifest.json', 'css/style.css', 'lib/three.module.min.js?v=5', 'lib/addons/utils/BufferGeometryUtils.js', 'lib/addons/environments/RoomEnvironment.js',
  'js/game.js?v=8', 'js/dinos.js?v=8', 'js/world.js?v=8', 'js/net.js?v=8', 'js/sfx.js?v=8', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(CORE)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // онлайн-сервисы — мимо кэша
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: false }).then(r => r || caches.match('index.html'))));
});
