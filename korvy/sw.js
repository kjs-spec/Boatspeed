// Sparar appen på telefonen så att den startar utan internet
const CACHE = 'korvy-app-v10';
const LOCAL = ['./', 'bil3d.js', 'manifest.webmanifest', 'ikon-192.png', 'ikon-512.png'];
const CDN = [
  'https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.css',
  'https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.js'
];
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await c.addAll(LOCAL);
  await Promise.allSettled(CDN.map(u => c.add(u)));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('korvy-app-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
async function save(req, res){ if (res.ok) await (await caches.open(CACHE)).put(req, res.clone()); return res; }
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  if (CDN.includes(req.url)) e.respondWith((async () => await caches.match(req.url) || save(req.url, await fetch(req.url)))());
  else if (req.url.startsWith(self.registration.scope)) e.respondWith((async () => {
    // Nätet först, så att nya versioner syns direkt. Sparad kopia efter 4 s eller utan nät.
    const net = fetch(req, {cache: 'no-cache'}).then(res => save(req, res)); net.catch(() => {});
    const old = await caches.match(req, {ignoreSearch:true}) || (req.mode === 'navigate' ? await caches.match('./') : null);
    if (!old) return net;
    return Promise.race([net, new Promise(ok => setTimeout(ok, 4000, old))]).catch(() => old);
  })());
});
