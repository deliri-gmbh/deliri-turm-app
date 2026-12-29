// Haelt die App auf dem Geraet, damit sie am Turm auch ohne Netz startet.
// Daten laufen nicht hierueber: die Warteschlange im Store kuemmert sich darum.
const V = 'deliri-202612291849';

// Versionsnummer aus V, damit publish.sh nur eine Stelle pflegen muss
const VER = V.replace('deliri-', '');

const VORAB = [
  './', './demo.html', './manifest.webmanifest',
  './config.js?v=' + VER, './css/styles.css?v=' + VER,
  './js/templates.js?v=' + VER, './js/offline.js?v=' + VER,
  './js/store.js?v=' + VER, './js/app.js?v=' + VER,
  './vendor/supabase.js', './css/fonts.css',
  './fonts/barlow-condensed-latin-600-normal.woff2',
  './fonts/barlow-condensed-latin-700-normal.woff2',
  './fonts/barlow-condensed-latin-800-normal.woff2',
  './fonts/barlow-latin-400-normal.woff2',
  './fonts/barlow-latin-500-normal.woff2',
  './fonts/barlow-latin-600-normal.woff2',
  './fonts/ibm-plex-mono-latin-400-normal.woff2',
  './fonts/ibm-plex-mono-latin-500-normal.woff2',
  './img/logo-96.png', './img/favicon-64.png', './img/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    // einzeln, damit eine fehlende Datei nicht die ganze Installation kippt
    await Promise.all(VORAB.map(u => c.add(u).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const alte = (await caches.keys()).filter(k => k.startsWith('deliri-') && k !== V);
    await Promise.all(alte.map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== location.origin) return;          // Supabase und alles Fremde direkt durchlassen
  if (u.pathname.endsWith('/version.json')) return;  // Versionspruefung immer frisch

  // Seitenaufruf: erst Netz, sonst die gespeicherte Seite
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const r = await fetch(req);
        const c = await caches.open(V); c.put(req, r.clone());
        return r;
      } catch (err) {
        const c = await caches.open(V);
        return (await c.match(req)) || (await c.match(u.pathname.endsWith('demo.html') ? './demo.html' : './')) ||
          new Response('<!doctype html><meta charset=utf-8><title>Kein Netz</title><body style="font:17px system-ui;padding:24px"><h1>Noch nicht geladen</h1><p>Die App war auf diesem Gerät noch nie online. Einmal mit Verbindung öffnen, danach geht sie auch ohne Netz.</p>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
    })());
    return;
  }

  // Dateien: gespeicherte Fassung zuerst, im Hintergrund auffrischen
  e.respondWith((async () => {
    const c = await caches.open(V);
    const hit = await c.match(req);
    const netz = fetch(req).then(r => { if (r && r.status === 200) c.put(req, r.clone()); return r; }).catch(() => null);
    return hit || (await netz) || new Response('', { status: 504 });
  })());
});
