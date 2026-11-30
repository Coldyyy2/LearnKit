/* LearnKit service worker: offline support. Bump VERSION when files change. */
const VERSION = 'learnkit-v5';
const SHELL = [
  './', './index.html', './css/style.css', './css/fonts.css', './fonts/fredoka-latin.woff2', './fonts/fredoka-latin-ext.woff2', './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png',
  './js/util.js', './js/i18n.js', './js/content.js', './js/brain-core.js', './js/brain-kb.js', './js/brain-model.js', './js/brain.js', './js/pet-items.js', './js/pet.js', './js/store.js', './js/sound.js', './js/games.js', './js/app.js',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Network first (so updates arrive), falling back to cache when offline.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  // everything the app uses (fonts included) is on its own origin
  if (new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then((res) => {
      if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined)))
  );
});
