-- 알림·수신 동의 설정 바꾸기 (API 3-1 updateNotificationPreference, spec 설정 화면, NOTIFICATIONS 2-1장).
--   brandFeedbackEmail  받은 브랜드 의견 메일: progress 그룹의 메일 켜기·끄기 (동의 없음)
--   jobInfoEmail        공고·지원 소식 이메일: 동의(job_info_email)를 남기고 activity · recommendation 그룹의 메일을 같이 켜고 끈다
--   marketingUse        마케팅 목적 개인정보 이용: 동의(marketing_use)만 남긴다 (광고 메일은 MVP 에서 보내지 않는다, ADR-0012)
-- 동의 항목은 켜는 것이 동의, 끄는 것이 철회라서 바꿀 때마다 consent_records 에 한 줄(일시·문서 버전·출처 settings·IP·기기)을 쌓는다.
create function public.update_notification_setting(
  p_key text,
  p_value boolean,
  p_document_version text default null,
  p_ip inet default null,
  p_user_agent text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  recorded timestamptz := now();
  grp public.notification_group;
begin
  if uid is null then
    perform private.raise_app_error('UNAUTHENTICATED');
  end if;
  -- 관리자는 이 설정을 쓰지 않는다
  if exists (select 1 from public.admins where profile_id = uid) then
    perform private.raise_app_error('FORBIDDEN');
  end if;
  if p_key not in ('brandFeedbackEmail', 'jobInfoEmail', 'marketingUse') or p_value is null then
    perform private.raise_app_error('VALIDATION_FAILED', 'key');
  end if;

  if p_key in ('jobInfoEmail', 'marketingUse') then
    insert into public.consent_records (user_id, consent_type, granted, document_version, source, ip, user_agent, created_at)
    values (uid,
      case p_key when 'jobInfoEmail' then 'job_info_email' else 'marketing_use' end::public.consent_type,
      p_value, p_document_version, 'settings', p_ip, left(p_user_agent, 500), recorded);
  end if;

  -- 동의를 먼저 남긴 뒤에 그룹의 메일을 켠다 (켜려면 동의가 있어야 하는 DB 규칙). 끌 때는 그룹도 같이 끈다
  for grp in
    select g from unnest(case p_key
      when 'brandFeedbackEmail' then array['progress']
      when 'jobInfoEmail' then array['activity', 'recommendation']
      else array[]::text[] end) as g_text, lateral (select g_text::public.notification_group as g) s
  loop
    insert into public.notification_preferences (user_id, "group", email)
    values (uid, grp, p_value)
    on conflict (user_id, "group") do update set email = excluded.email;
  end loop;

  return jsonb_build_object('changedOn', to_char(recorded at time zone 'Asia/Seoul', 'YYYY-MM-DD'));
end;
$$;

grant execute on function public.update_notification_setting(text, boolean, text, inet, text) to authenticated;
