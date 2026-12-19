/* eslint-disable no-undef */
importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging-compat.js');

const FIREBASE_PUBLIC_CONFIG = {
  apiKey: 'AIzaSyCNHPYzsz5XSEQTEKgY_YIRPMpoVjFKaRg',
  authDomain: 'peta-component-sc43l.firebaseapp.com',
  projectId: 'peta-component-sc43l',
  storageBucket: 'peta-component-sc43l.firebasestorage.app',
  messagingSenderId: '683643773186',
  appId: '1:683643773186:web:cc91fab05c24f6bb2f221b',
};

try {
  if (typeof firebase !== 'undefined') {
    if (!firebase.apps || firebase.apps.length === 0) {
      firebase.initializeApp(FIREBASE_PUBLIC_CONFIG);
    }
    const messaging = firebase.messaging();
    messaging.onBackgroundMessage((payload) => {
      const notif = payload.notification || {};
      const data = payload.data || {};
      const title = notif.title || data.title || 'CivicFix AI — Issue Update';
      const body =
        notif.body ||
        data.body ||
        'Your reported civic issue status has changed. Tap to inspect progress.';
      const ticketId = data.ticketId || '';
      const targetUrl = data.url || (ticketId ? `/#track-progress` : '/#notifications-profile');

      return self.registration.showNotification(title, {
        body,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: ticketId ? `civicfix-ticket-${ticketId}` : 'civicfix-status-update',
        renotify: true,
        vibrate: [180, 90, 180],
        data: { ticketId, url: targetUrl },
      });
    });
  }
} catch {
  // Fallback handled by standard push listener below
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = (event.notification && event.notification.data) || {};
  const targetUrl = data.url || '/#track-progress';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.postMessage({
            type: 'CIVICFIX_OPEN_TICKET',
            ticketId: data.ticketId || '',
            url: targetUrl,
          });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    }),
  );
});
