'use server';

import { getTranslations } from 'next-intl/server';
import { headers } from 'next/headers';

import {
  CONSENT_KEYS,
  NOTIFICATION_SETTING_KEYS,
  type NotificationSettingKey,
} from '@/entities/notification-settings';
import { getViewer } from '@/entities/viewer';
import { getRequestIp } from '@/shared/api/request-ip';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { LEGAL_DOCUMENT_VERSION } from '@/shared/config/legal';
import { ERROR_CODES, fail, isUuid, ok, type ActionResult, type ErrorCode } from '@/shared/lib';

// 알림·수신 동의 바꾸기 (API 3-1 updateNotificationPreference). 로그인한 본인만. 동의 항목(공고·지원 소식, 마케팅 이용)은 켜고 끄는 것 자체가 동의 행위라 일시와 함께 기록한다.
// 실제 계정은 update_notification_setting RPC (메일 설정 + 동의 기록을 한 번에, 켜기·끄기마다 일시·문서 버전·IP·기기를 consent_records 에 쌓는다). 미리보기 역할(목업)은 저장하지 않는다.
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
  const isConsent = CONSENT_KEYS.includes(key);
  if (!isUuid(viewer.id)) return ok({ key, value, isConsent, changedOn: '2026-12-06' });

  const [supabase, ip, headerList] = await Promise.all([
    createSupabaseServerClient(),
    getRequestIp(),
    headers(),
  ]);
  const { data, error } = await supabase.rpc('update_notification_setting', {
    p_key: key,
    p_value: value,
    p_document_version: LEGAL_DOCUMENT_VERSION,
    p_ip: ip === 'unknown' ? undefined : ip,
    p_user_agent: headerList.get('user-agent') ?? undefined,
  });
  if (error) {
    const code: ErrorCode = (ERROR_CODES as readonly string[]).includes(error.message)
      ? (error.message as ErrorCode)
      : 'INTERNAL';
    return fail(code, tErrors(code));
  }
  return ok({ key, value, isConsent, changedOn: (data as { changedOn: string }).changedOn });
}
