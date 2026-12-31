'use client';

import { publicEnv } from '@/shared/config/env';

import { removePushSubscription, savePushSubscription } from '../api/pushSubscription.action';

// 브라우저에서 푸시를 켜고 끄는 일. 권한 요청은 호출하는 쪽이 버튼을 누른 순간에만 한다 (iOS 규칙).
export const isPushConfigured = Boolean(publicEnv.NEXT_PUBLIC_VAPID_PUBLIC_KEY);

// VAPID 공개 키(base64url) → 구독에 넘기는 바이트
function toApplicationServerKey(base64Url: string) {
  const padding = '='.repeat((4 - (base64Url.length % 4)) % 4);
  const raw = atob((base64Url + padding).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}

function toBase64Url(buffer: ArrayBuffer | null) {
  if (!buffer) return '';
  return btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function getRegistration() {
  await navigator.serviceWorker.register('/sw.js');
  return navigator.serviceWorker.ready;
}

// 이 기기가 지금 푸시를 받도록 구독돼 있는지
export async function isDeviceSubscribed() {
  if (!('serviceWorker' in navigator)) return false;
  const registration = await navigator.serviceWorker.getRegistration('/sw.js');
  return Boolean(await registration?.pushManager.getSubscription());
}

// 구독을 만들어(이미 있으면 그대로) 서버에 저장한다. 성공이면 true.
export async function subscribeDevice() {
  const key = publicEnv.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!key) return false;
  const registration = await getRegistration();
  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: toApplicationServerKey(key),
    }));
  const result = await savePushSubscription({
    endpoint: subscription.endpoint,
    p256dh: toBase64Url(subscription.getKey('p256dh')),
    auth: toBase64Url(subscription.getKey('auth')),
  });
  return result.ok;
}

// 이 기기의 구독을 끊고 서버에서도 지운다
export async function unsubscribeDevice() {
  const registration = await navigator.serviceWorker.getRegistration('/sw.js');
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return;
  await removePushSubscription(subscription.endpoint);
  await subscription.unsubscribe();
}
