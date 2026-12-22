// 웹 푸시 Service Worker (새 메시지 알림). docs/architecture/NOTIFICATIONS.md 1-1장.
// 서버가 보낸 { title, body, url, tag } 를 알림으로 띄우고, 누르면 그 대화방을 연다. 다른 일은 하지 않는다.

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  const title = typeof data.title === 'string' && data.title ? data.title : 'COLLAPIA';
  event.waitUntil(
    self.registration.showNotification(title, {
      body: typeof data.body === 'string' ? data.body : '',
      tag: typeof data.tag === 'string' ? data.tag : undefined,
      icon: '/apple-icon.png',
      data: { url: typeof data.url === 'string' && data.url.startsWith('/') ? data.url : '/' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || '/', self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const open = windows.find((client) => 'focus' in client);
      if (open) {
        return open.navigate(target).then((client) => client && client.focus());
      }
      return self.clients.openWindow(target);
    }),
  );
});
