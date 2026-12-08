import 'server-only';

import { isUuid } from '@/shared/lib';

import { listNotifications as listMock } from './listNotifications.query';
import { countUnreadNotifications, readNotification, readNotifications } from './readNotifications';

// 로그인한 실제 계정(uuid)은 DB 를, 미리보기 역할은 목업을 읽는다. limit 이 있으면 최근 그만큼만.
export async function listNotifications(viewerId: string, limit?: number) {
  if (isUuid(viewerId)) return readNotifications(viewerId, limit);
  const items = await listMock(viewerId);
  return limit ? items.slice(0, limit) : items;
}

// 안 읽은 알림 수 (헤더 종 배지)
export async function countUnread(viewerId: string) {
  if (isUuid(viewerId)) return countUnreadNotifications(viewerId);
  return (await listMock(viewerId)).filter((item) => !item.isRead).length;
}

// 실시간으로 받은 알림 하나. 실제 계정만.
export async function getNotification(id: string, viewerId: string) {
  if (!isUuid(viewerId) || !isUuid(id)) return null;
  return readNotification(id, viewerId);
}
