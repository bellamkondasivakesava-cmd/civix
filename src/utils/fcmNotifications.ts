import { getMessaging, getToken, isSupported, onMessage, type MessagePayload } from 'firebase/messaging';
import { app } from '../firebase';

export type PushRegistrationMode =
  | 'idle'
  | 'fcm-active'
  | 'sw-push-active'
  | 'denied'
  | 'unsupported';

export interface PushStatusState {
  enabled: boolean;
  permission: NotificationPermission | 'unsupported';
  mode: PushRegistrationMode;
  token: string | null;
  lastAlertAt: string | null;
  note?: string;
}

const FCM_SW_URL = '/firebase-messaging-sw.js';
const FCM_SW_SCOPE = '/firebase-cloud-messaging-push-scope';

export async function getFcmServiceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    const existing = await navigator.serviceWorker.getRegistration(FCM_SW_SCOPE);
    if (existing) return existing;
    return await navigator.serviceWorker.register(FCM_SW_URL, { scope: FCM_SW_SCOPE });
  } catch {
    try {
      return await navigator.serviceWorker.ready;
    } catch {
      return null;
    }
  }
}

export async function registerWebPushWithFcm(vapidKeyOverride?: string): Promise<PushStatusState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return {
      enabled: false,
      permission: 'unsupported',
      mode: 'unsupported',
      token: null,
      lastAlertAt: null,
      note: 'Web notifications are not supported in this browser.',
    };
  }

  let permission: NotificationPermission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }

  if (permission !== 'granted') {
    return {
      enabled: false,
      permission,
      mode: permission === 'denied' ? 'denied' : 'idle',
      token: null,
      lastAlertAt: null,
      note:
        permission === 'denied'
          ? 'Browser notification permission is blocked. Allow notifications in site settings.'
          : 'Notification permission was dismissed.',
    };
  }

  const swRegistration = await getFcmServiceWorkerRegistration();
  const envVapidKey = (import.meta.env.VITE_FIREBASE_VAPID_KEY as string | undefined)?.trim();
  const vapidKey = (vapidKeyOverride || envVapidKey || '').trim() || undefined;

  try {
    const messagingSupported = await isSupported();
    if (messagingSupported && swRegistration) {
      const messaging = getMessaging(app);
      const token = await getToken(messaging, {
        ...(vapidKey ? { vapidKey } : {}),
        serviceWorkerRegistration: swRegistration,
      });
      if (token) {
        return {
          enabled: true,
          permission: 'granted',
          mode: 'fcm-active',
          token,
          lastAlertAt: null,
          note: 'Firebase Cloud Messaging token registered for instant status & resolution alerts.',
        };
      }
    }
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    return {
      enabled: true,
      permission: 'granted',
      mode: 'sw-push-active',
      token: null,
      lastAlertAt: null,
      note: vapidKey
        ? `Browser Web Push active (FCM token fallback: ${errMsg.slice(0, 90)}).`
        : 'Instant browser Web Push active. Add VITE_FIREBASE_VAPID_KEY for cross-device background FCM push tokens.',
    };
  }

  return {
    enabled: true,
    permission: 'granted',
    mode: 'sw-push-active',
    token: null,
    lastAlertAt: null,
    note: 'Instant browser Web Push active via Service Worker for status & resolution updates.',
  };
}

export async function subscribeForegroundFcm(
  handler: (payload: MessagePayload) => void,
): Promise<() => void> {
  try {
    const messagingSupported = await isSupported();
    if (!messagingSupported) return () => undefined;
    const messaging = getMessaging(app);
    return onMessage(messaging, handler);
  } catch {
    return () => undefined;
  }
}

export async function showBrowserNotification(input: {
  title: string;
  body: string;
  ticketId?: string;
  tag?: string;
  requireInteraction?: boolean;
}): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const options: NotificationOptions = {
    body: input.body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: input.tag || (input.ticketId ? `civicfix-${input.ticketId}` : 'civicfix-alert'),
    requireInteraction: Boolean(input.requireInteraction),
    data: {
      ticketId: input.ticketId || '',
      url: '/#track-progress',
    },
  };

  try {
    const swReg = await getFcmServiceWorkerRegistration();
    if (swReg && typeof swReg.showNotification === 'function') {
      await swReg.showNotification(input.title, options);
      return true;
    }
  } catch {
    // Fallback to window Notification constructor
  }

  try {
    new Notification(input.title, options);
    return true;
  } catch {
    return false;
  }
}

export async function dispatchFcmStatusPush(input: {
  token?: string | null;
  ticketId: string;
  ticketNumber: string;
  title: string;
  body: string;
  status: string;
  category: string;
  isResolved?: boolean;
  showLocalAlert?: boolean;
}): Promise<{ deliveredViaFcm: boolean; shownInBrowser: boolean }> {
  let deliveredViaFcm = false;
  let shownInBrowser = false;

  try {
    const resp = await fetch('/api/notifications/fcm-send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: input.token || undefined,
        ticketId: input.ticketId,
        ticketNumber: input.ticketNumber,
        title: input.title,
        body: input.body,
        status: input.status,
        category: input.category,
      }),
    });
    if (resp.ok) {
      const data = (await resp.json()) as { delivered?: boolean };
      deliveredViaFcm = Boolean(data.delivered);
    }
  } catch {
    // Continue to local Service Worker notification when offline or server fallback
  }

  if (input.showLocalAlert && !deliveredViaFcm) {
    shownInBrowser = await showBrowserNotification({
      title: input.title,
      body: input.body,
      ticketId: input.ticketId,
      tag: `civicfix-${input.ticketNumber}-${input.status}`,
      requireInteraction: Boolean(input.isResolved),
    });
  }

  return { deliveredViaFcm, shownInBrowser };
}

export function detectClientPlatform(): 'android' | 'ios' | 'web' {
  if (typeof navigator === 'undefined') return 'web';
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('android')) return 'android';
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  return 'web';
}

export function hashTokenDocId(token: string): string {
  let hash = 0;
  for (let i = 0; i < token.length; i++) {
    hash = (hash * 31 + token.charCodeAt(i)) >>> 0;
  }
  return `fcm-${hash.toString(36)}`;
}
