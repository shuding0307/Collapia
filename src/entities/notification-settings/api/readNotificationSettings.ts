import 'server-only';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';

import type { NotificationSettings } from '../model/types';

// 내 알림·수신 동의 설정 (로그인 세션, RLS 로 본인 행만).
//  · 브랜드 의견 메일: progress 그룹 메일 (행이 없으면 켜진 것)
//  · 공고·지원 소식: job_info_email 동의가 있고 activity 그룹 메일을 끄지 않았을 때 켜짐
//  · 마케팅 이용: marketing_use 동의
export async function readNotificationSettings(): Promise<NotificationSettings> {
  const supabase = await createSupabaseServerClient();
  const [{ data: consents }, { data: preferences }] = await Promise.all([
    supabase.from('user_consents').select('consent_type, granted'),
    supabase.from('notification_preferences').select('group, email'),
  ]);
  const granted = (type: string) =>
    consents?.find((item) => item.consent_type === type)?.granted === true;
  const emailOf = (group: string) => preferences?.find((item) => item.group === group)?.email;
  return {
    brandFeedbackEmail: emailOf('progress') !== false,
    jobInfoEmail: granted('job_info_email') && emailOf('activity') !== false,
    marketingUse: granted('marketing_use'),
  };
}
