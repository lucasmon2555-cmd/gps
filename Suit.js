// Mode hors ligne de « Mon épicerie »
const VERSION = 'epicerie-v4';
const APP = ['./epicerie.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(APP)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== 'epicerie-img').map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Pages de l'appli : réseau d'abord (pour avoir la dernière version), sinon la copie gardée
  if (url.origin === location.origin) {
    e.respondWith(
      fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./epicerie.html')))
    );
    return;
  }

  // Photos des produits : gardées pour les voir sans réseau
  if (req.destination === 'image') {
    e.respondWith(
      caches.open('epicerie-img').then(c => c.match(req).then(hit => hit || fetch(req).then(res => {
        if (res.ok || res.type === 'opaque') c.put(req, res.clone()).then(() => trim(c));
        return res;
      })))
    );
  }
  // Le reste (circulaires, scanner) passe directement par le réseau
});

// Garde au plus 150 photos pour ne pas remplir le téléphone
async function trim(c) {
  const keys = await c.keys();
  for (let i = 0; i < keys.length - 150; i++) await c.delete(keys[i]);
}
