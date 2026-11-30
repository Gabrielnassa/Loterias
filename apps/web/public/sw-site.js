/* Service worker do SITE da lotérica: só o aviso de bolão novo que o visitante pediu (sem cache, sem dados). */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch {
    d = { corpo: e.data ? e.data.text() : '' };
  }
  e.waitUntil(
    self.registration.showNotification(d.titulo || 'Bolão novo', {
      body: d.corpo || '',
      tag: 'bolao-novo',
      renotify: true,
      data: { url: d.url || self.registration.scope },
      lang: 'pt-BR',
    }),
  );
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((janelas) => {
      for (const j of janelas) {
        if ('focus' in j && j.url.startsWith(self.registration.scope)) {
          if ('navigate' in j) j.navigate(url).catch(() => {});
          return j.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
