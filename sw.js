// Offline support for the installed app. Bump VERSION whenever the site files change.
const VERSION = 'stridelore-v1';
const CORE = [
  './', 'index.html', 'manifest.webmanifest',
   "css/app.css",   "icons/apple-touch-icon.png",   "icons/favicon-32.png",   "icons/icon-192.png",   "icons/icon-512.png",   "icons/icon.svg",   "icons/maskable-512.png",   "js/app.js",   "js/art/creatures.js",   "js/art/icons.js",   "js/art/trophies.js",   "js/challenges.js",   "js/coach.js",   "js/data/achievements.js",   "js/data/realms.js",   "js/data/workouts.js",   "js/engine.js",   "js/proof.js",   "js/seed.js",   "js/stats.js",   "js/store.js",   "js/ui/charts.js",   "js/ui/components.js",   "js/ui/core.js",   "js/ui/pages/achievements.js",   "js/ui/pages/activities.js",   "js/ui/pages/calendar.js",   "js/ui/pages/challenges.js",   "js/ui/pages/collection.js",   "js/ui/pages/dashboard.js",   "js/ui/pages/friends.js",   "js/ui/pages/leaderboards.js",   "js/ui/pages/profile.js",   "js/ui/pages/programs.js",   "js/ui/pages/stats.js",   "js/ui/pages/trophies.js",   "js/ui/reveal.js",   "js/ui/runform.js",   "js/util.js", 
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Serve from cache straight away (works offline), and refresh the cache in the background
// so the next launch picks up any new version that was uploaded.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const fonts = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (url.origin !== location.origin && !fonts) return;
  const key = req.mode === 'navigate' ? 'index.html' : req;
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(key, { ignoreSearch: req.mode === 'navigate' });
    const net = fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) cache.put(key, res.clone());
      return res;
    }).catch(() => hit);
    if (hit) { e.waitUntil(net); return hit; }
    return net;
  }));
});
