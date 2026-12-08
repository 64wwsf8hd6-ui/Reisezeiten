// Offline-Cache für die App. Bei Änderungen VERSION erhöhen.
const VERSION = 'reisezeiten-v5';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Sofort aus dem Cache starten (auch bei schlechtem Netz), im Hintergrund aktualisieren
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).origin !== self.location.origin) return; // Kartendienste nicht cachen
  e.respondWith(caches.open(VERSION).then(async c => {
    const key = e.request.url.split('?')[0].split('#')[0]; // immer ohne ?-Zusatz speichern
    const cached = await c.match(key);
    const net = fetch(key, {cache: 'no-cache'}).then(r => { if (r.ok) c.put(key, r.clone()); return r; }).catch(() => null);
    if (cached) { e.waitUntil(net); return cached; }
    return (await net) || (await c.match('./index.html')) || Response.error();
  }));
});
