'use server';

import { getTranslations } from 'next-intl/server';

import {
  CONSENT_KEYS,
  NOTIFICATION_SETTING_KEYS,
  type NotificationSettingKey,
} from '@/entities/notification-settings';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

// 알림·수신 동의 바꾸기 (API 3-1 updateNotificationPreference). 로그인한 본인만. 동의 항목(공고·지원 소식, 마케팅 이용)은 켜고 끄는 것 자체가 동의 행위라 일시와 함께 기록한다.
// 목업이라 저장하지 않는다.
// TODO(3단계): notification_preferences 갱신 + consent_records 행(동의·철회 시각, 출처 settings) 추가.
export async function updateNotificationSetting(
  key: NotificationSettingKey,
  value: boolean,
): Promise<
  ActionResult<{
    key: NotificationSettingKey;
    value: boolean;
    isConsent: boolean;
    changedOn: string;
  }>
> {
  const [tErrors, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (viewer.role === 'admin') return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  if (!NOTIFICATION_SETTING_KEYS.includes(key))
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'));
  return ok({ key, value, isConsent: CONSENT_KEYS.includes(key), changedOn: '2026-12-06' });
}
