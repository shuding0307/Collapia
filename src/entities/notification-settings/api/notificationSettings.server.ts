import 'server-only';

import { isUuid } from '@/shared/lib';

import type { NotificationSettings } from '../model/types';

import { getNotificationSettings as getMock } from './getNotificationSettings.query';
import { readNotificationSettings } from './readNotificationSettings';

// 실제 로그인 계정(uuid)은 DB 의 설정을, 미리보기 역할은 목업을 읽는다. 쿠키를 읽으므로 <Suspense> 안에서 부른다.
export async function getNotificationSettings(viewerId: string): Promise<NotificationSettings> {
  return isUuid(viewerId) ? readNotificationSettings() : getMock(viewerId);
}
