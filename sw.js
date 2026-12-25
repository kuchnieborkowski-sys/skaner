// Skaner - pliki aplikacji w pamieci telefonu, nowsza wersja pobierana w tle.
// Przy kazdej zmianie zwieksz numer (tu i WERSJA w index.html). Zapytania do serwera (Apps Script) nie sa przechwytywane.
const WERSJA = 'skaner-v25';
// v3: strona (index.html) najpierw z sieci (nowa wersja od razu), z pamieci tylko bez internetu
const PLIKI = ['./', 'index.html', 'model.html', 'haslo.js', 'manifest.json', 'ikona-192.png', 'ikona-512.png', 'ikona-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(WERSJA)
    .then(c => c.addAll(PLIKI.map(u => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== WERSJA).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
// v11: model.html (model 3D z pamieci telefonu) tez strona - z sieci, bez internetu z pamieci
const stronaSW = r => /model\.html$/.test(new URL(r.url).pathname) ? 'model.html' : 'index.html';
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.mode === 'navigate' || /\/(index\.html|model\.html)?$/.test(new URL(e.request.url).pathname)) {
    e.respondWith(caches.open(WERSJA).then(c => fetch(e.request.url, { cache: 'no-cache' })
      .then(r => { if (r.ok) c.put(stronaSW(e.request), r.clone()); return r; })
      .catch(async () => (await c.match(stronaSW(e.request))) || new Response('Brak polaczenia', { status: 503 }))));
    return;
  }
  e.respondWith(caches.open(WERSJA).then(async c => {
    const zPamieci = await c.match(e.request, { ignoreSearch: true });
    const zSieci = fetch(e.request.url, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => null);
    if (zPamieci) { e.waitUntil(zSieci); return zPamieci; }
    return (await zSieci) || new Response('Brak polaczenia', { status: 503 });
  }));
});
