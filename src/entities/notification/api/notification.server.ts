import 'server-only';

import { isUuid } from '@/shared/lib';

import { listNotifications as listMock } from './listNotifications.query';
import { readNotification, readNotifications } from './readNotifications';

// 로그인한 실제 계정(uuid)은 DB 를, 미리보기 역할은 목업을 읽는다.
export function listNotifications(viewerId: string) {
  return isUuid(viewerId) ? readNotifications(viewerId) : listMock(viewerId);
}

// 실시간으로 받은 알림 하나. 실제 계정만.
export async function getNotification(id: string, viewerId: string) {
  if (!isUuid(viewerId) || !isUuid(id)) return null;
  return readNotification(id, viewerId);
}
