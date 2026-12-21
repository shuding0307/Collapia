import 'server-only';

import type { NotificationSettings } from '../model/types';

import { readNotificationSettings } from './readNotificationSettings';

// DB 의 알림 설정. 쿠키를 읽으므로 <Suspense> 안에서 부른다.
export async function getNotificationSettings(): Promise<NotificationSettings> {
  return readNotificationSettings();
}
