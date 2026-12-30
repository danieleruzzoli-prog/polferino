// Prima la rete (per avere sempre l'ultima versione), poi la copia salvata.
// Aumenta il numero a ogni pubblicazione.
const CACHE = 'polferino-1';
const FILE = ['./', 'index.html', 'app.css', 'cert.css', 'tema.js', 'app.js', 'util.js', 'cert.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILE.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('polferino-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const copia = await caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true }));
    try {
      // Con copertura scarsa non si aspetta più di 3 secondi.
      const r = await fetch(e.request, copia ? { signal: AbortSignal.timeout(3000) } : {});
      if (r.ok || !copia) return r;
    } catch (err) { if (!copia) throw err; }
    return copia;
  })());
});
