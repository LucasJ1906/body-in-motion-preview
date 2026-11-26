// sw.js — offline app shell, cache-first for same-origin assets. Bump CACHE to deploy.
const CACHE = 'body-motion-v1';
const ASSETS = [
  './', './index.html', './body-in-motion.html',
  './body3d.js', './muscles.js', './chains.js', './exercises.js', './rig.js',
  './i18n.js', './rig3d.js', './pose.js', './app.js', './manifest.webmanifest', './icon.svg',
  './clips/squat.json', './clips/hinge.json', './clips/catcow.json', './clips/arm_raise.json', './clips/side_bend.json',
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.origin === location.origin) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match('./index.html'))));
  }
  // cross-origin (CDN fonts/three/mediapipe): network-first, cache for offline
  e.respondWith(fetch(e.request).then(res => {
    const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy));
    return res;
  }).catch(() => caches.match(e.request)));
});
