'use client';

import { useSyncExternalStore } from 'react';

export type PushStatus =
  'checking' | 'unsupported' | 'needsHomeScreen' | 'denied' | 'default' | 'granted';

// 이 기기에서 웹 푸시를 받을 수 있는 상태 (docs/architecture/NOTIFICATIONS.md 1-2장).
// iPhone/iPad 는 일반 Safari 탭에서는 푸시를 받을 수 없고 홈 화면에 추가한 앱에서만 받는다.
function readStatus(): PushStatus {
  const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (isIos && !isStandalone) return 'needsHomeScreen';
  if (typeof Notification === 'undefined' || !('serviceWorker' in navigator)) return 'unsupported';
  return Notification.permission;
}

let listeners = new Set<() => void>();
export function notifyPushStatusChanged() {
  listeners.forEach((listener) => listener());
}

export function usePushStatus(): PushStatus {
  return useSyncExternalStore(
    (listener) => {
      listeners = new Set(listeners).add(listener);
      return () => {
        const next = new Set(listeners);
        next.delete(listener);
        listeners = next;
      };
    },
    readStatus,
    () => 'checking',
  );
}
