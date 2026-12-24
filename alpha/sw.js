// Service Worker of the test build PROTOCOL α (2.0.0-alpha.3), folder /alpha/ only.
// Its cache names start with 'alpha20-', not 'protocol-': the working version deletes every 'protocol-…' cache
// when it updates, and this worker deletes only its own 'alpha20-…' caches. No push here: server reminders are
// off in the test build.
const C = 'alpha20-2.0.0-alpha.3';
const OWN = 'alpha20-';
const VERSION = '2.0.0-alpha.3';
// alpha.1 and alpha.2 have no «Оновити» button: from them the update is taken at once, as before.
const LEGACY = ['alpha20-2.0.0-alpha.1', 'alpha20-2.0.0-alpha.2'];
const shell = new URL('index.html', self.registration.scope).href;
const fresh = shell + '?release=' + VERSION;
const ready = html => html.includes('const ALPHA20=') && html.includes("version:'" + VERSION + "'");

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(C);
    const page = await fetch(fresh, {cache:'no-store'});
    if (!page.ok || !ready(await page.clone().text())) throw new Error('Release not ready');
    await cache.addAll(['./manifest.json','./icon.svg','./icon-180.png']);
    await cache.put(shell, page);
    // Later versions wait: the page shows «Доступна нова версія» and sends SKIP after «Оновити».
    if ((await caches.keys()).some(k => LEGACY.includes(k))) await self.skipWaiting();
  })());
});

self.addEventListener('message', e => {
  if (e.data?.type === 'SKIP') self.skipWaiting();
  if (e.data?.type === 'VERSION') e.ports[0]?.postMessage(VERSION);
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k.startsWith(OWN) && k !== C).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || !(url.origin + url.pathname).startsWith(self.registration.scope)) return;
  if (e.request.mode === 'navigate' && [self.registration.scope, shell].includes(url.origin + url.pathname)) {
    e.respondWith((async () => {
      const cache = await caches.open(C);
      try {
        const page = await fetch(e.request, {cache:'no-store'});
        if (page.ok && !page.redirected && /text\/html/i.test(page.headers.get('content-type') || '')) {
          if (ready(await page.clone().text())) {
            await cache.put(shell, page.clone()).catch(() => {});
            return page;
          }
        }
      } catch {}
      return (await cache.match(shell)) || fetch(fresh, {cache:'no-store'});
    })());
    return;
  }
  e.respondWith(
    fetch(e.request).catch(async () => {
      const cache = await caches.open(C);
      return (await cache.match(e.request)) ||
        (e.request.mode === 'navigate' ? cache.match(shell) : Response.error());
    })
  );
});
