const C = 'protocol-1.16.16';
const shell = new URL('index.html', self.registration.scope).href;
const fresh = shell + '?release=1.16.16';

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(C);
    const page = await fetch(fresh, {cache:'no-store'});
    if (!page.ok || !(await page.clone().text()).includes('.dialog1616>button+button')) {
      throw new Error('Release not ready');
    }
    await cache.addAll(['./manifest.json','./icon.svg']);
    await cache.put(shell,page);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys
        .filter(k => k.startsWith('protocol-') && k !== C)
        .map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (
    e.request.method !== 'GET' ||
    new URL(e.request.url).origin !== location.origin
  ) return;

  const url = new URL(e.request.url);
  if (e.request.mode === 'navigate' &&
      [self.registration.scope,shell].includes(url.origin+url.pathname)) {
    e.respondWith((async () => {
      const cache = await caches.open(C);
      try {
        const page = await fetch(e.request,{cache:'no-store'});
        if (page.ok && !page.redirected && /text\/html/i.test(page.headers.get('content-type')||'')) {
          const html = await page.clone().text();
          const v = html.match(/PROTOCOL<span[^>]*>\s*\/\s*(\d+)\.(\d+)/);
          if (v && (+v[1]>1 || (+v[1]===1 && (+v[2]>16 || (+v[2]===16 && html.includes(".dialog1616>button+button")))))) {
            await cache.put(shell,page.clone()).catch(()=>{});
            return page;
          }
        }
      } catch {}
      return (await cache.match(shell)) || fetch(fresh,{cache:'no-store'});
    })());
    return;
  }
  e.respondWith(
    fetch(e.request).catch(() =>
      caches.match(e.request).then(r =>
        r || (e.request.mode === 'navigate'
          ? caches.match('./index.html')
          : Response.error())
      )
    )
  );
});

self.addEventListener('push', e => {
  let data = {};

  try {
    data = e.data ? e.data.json() : {};
  } catch {
    data = {};
  }

  e.waitUntil(
    self.registration.showNotification(
      data.title || 'PROTOCOL',
      {
        body: data.body || 'Час приймання добавок!',
        icon: './icon.svg',
        badge: './icon.svg',
        tag: data.tag || 'protocol-' + Date.now(),
        data: {
          url: self.registration.scope
        }
      }
    )
  );
});

self.addEventListener('notificationclick', e => {
  e.notification.close();

  e.waitUntil(
    clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    }).then(list => {
      for (const client of list) {
        if (
          client.url.startsWith(self.registration.scope) &&
          'focus' in client
        ) {
          return client.focus();
        }
      }

      return clients.openWindow(self.registration.scope);
    })
  );
});
