import 'server-only';

import { isUuid } from '@/shared/lib';

import { countUnreadNotifications, readNotification, readNotifications } from './readNotifications';

// 로그인한 계정의 알림. limit 이 있으면 최근 그만큼만.
export async function listNotifications(viewerId: string, limit?: number) {
  return readNotifications(viewerId, limit);
}

// 안 읽은 알림 수 (헤더 종 배지)
export async function countUnread(viewerId: string) {
  return countUnreadNotifications(viewerId);
}

// 실시간으로 받은 알림 하나
export async function getNotification(id: string, viewerId: string) {
  if (!isUuid(id)) return null;
  return readNotification(id, viewerId);
}
