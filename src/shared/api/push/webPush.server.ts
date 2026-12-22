import 'server-only';

import { sendNotification, setVapidDetails } from 'web-push';

import { publicEnv } from '@/shared/config/env';
import { serverEnv } from '@/shared/config/server-env';

export interface PushSubscriptionRow {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export interface PushPayload {
  title: string;
  body: string;
  /** 알림을 누르면 열 주소 (언어 접두사까지 포함) */
  url: string;
  /** 같은 tag 의 알림은 하나로 합쳐진다 (대화방마다) */
  tag: string;
}

// VAPID 키가 모두 있어야 보낸다. 없으면 푸시를 보내지 않고 건너뛴다 (로컬 · 프리뷰).
export function isPushConfigured() {
  return Boolean(
    publicEnv.NEXT_PUBLIC_VAPID_PUBLIC_KEY &&
    serverEnv.VAPID_PRIVATE_KEY &&
    serverEnv.VAPID_SUBJECT,
  );
}

let isVapidReady = false;
function ensureVapid() {
  if (isVapidReady) return;
  setVapidDetails(
    serverEnv.VAPID_SUBJECT as string,
    publicEnv.NEXT_PUBLIC_VAPID_PUBLIC_KEY as string,
    serverEnv.VAPID_PRIVATE_KEY as string,
  );
  isVapidReady = true;
}

// 푸시 하나를 보낸다. 'gone' 은 브라우저가 구독을 없앤 것(404 · 410)이라 저장된 구독을 지워야 한다.
export async function sendWebPush(
  subscription: PushSubscriptionRow,
  payload: PushPayload,
): Promise<'sent' | 'gone' | 'failed'> {
  ensureVapid();
  try {
    await sendNotification(subscription, JSON.stringify(payload), {
      // 받는 기기가 꺼져 있어도 1시간까지만 기다린다 (그 뒤에는 이미 낡은 알림이다)
      TTL: 60 * 60,
      urgency: 'normal',
    });
    return 'sent';
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode;
    return status === 404 || status === 410 ? 'gone' : 'failed';
  }
}
