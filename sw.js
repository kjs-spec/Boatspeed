// Sparar appen på surfplattan så att den startar utan internet, och kartan där du redan varit
const CACHE = 'boatspeed-v6', KARTA = 'boatspeed-karta', MAX = 4000;
const LOCAL = ['./', 'bat3d.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const CDN = ['https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.css', 'https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.js'];
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await c.addAll(LOCAL.map(u => new Request(u, {cache:'no-cache'})));
  await Promise.allSettled(CDN.map(u => c.add(u)));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (/^(knopmatare|boatspeed)-v/.test(k) && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
async function save(req, res){ if (res.ok) await (await caches.open(CACHE)).put(req, res.clone()); return res; }
// Nätet först, så att nya versioner syns direkt. Sparad kopia efter en stund eller utan nät.
function natetForst(net, old, ms){ net.catch(() => {}); if (!old) return net; return Promise.race([net, new Promise(ok => setTimeout(ok, ms, old))]).catch(() => old); }
let antal = 0;
async function karta(url){
  const c = await caches.open(KARTA), key = url.replace(/\/planet\/[^/]+\//, '/planet/x/'); // kartans versionsnummer byts ofta, rutan är densamma
  const net = fetch(url).then(async res => { if (res.ok){ const k = res.clone(); c.put(key, k).catch(() => {}); if (++antal % 200 === 0){ const alla = await c.keys(); if (alla.length > MAX) await Promise.all(alla.slice(0, 800).map(x => c.delete(x))); } } return res; });
  return natetForst(net, await c.match(key), 3000);
}
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  if (CDN.includes(req.url)) return e.respondWith((async () => await caches.match(req.url) || save(req.url, await fetch(req.url)))());
  if (/^https:\/\/(tiles\.(openfreemap|openseamap)|tile\.openstreetmap)\.org\//.test(req.url) && req.mode !== 'no-cors') return e.respondWith(karta(req.url));
  if (req.url.startsWith(self.registration.scope)) e.respondWith((async () => {
    const c = await caches.open(CACHE), old = await c.match(req, {ignoreSearch:true}) || (req.mode === 'navigate' ? await c.match('./') : null);
    return natetForst(fetch(req, {cache:'no-cache'}).then(res => save(req, res)), old, 4000);
  })());
});
