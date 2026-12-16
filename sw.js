const C = 'protocol-1.12';

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(C).then(c => c.addAll([
      './',
      './index.html',
      './manifest.json',
      './icon.svg'
    ])).then(() => self.skipWaiting())
  );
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
