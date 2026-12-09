-- 신고된 지원의 비공개 샘플 보기 (API 3-9 viewReportedSample, spec/admin A5, policy/jobs-and-applications 샘플 영상 사용 범위).
-- 평소에는 관리자도 샘플을 볼 수 없다 (application_samples 는 그 공고의 브랜드 멤버와 지원자만 읽는다).
-- 협업 분쟁(신고 대상이 collaboration)이 접수된 지원의 샘플만, 사유(필수, 200자까지)를 적어야 열리고, 열 때마다 누가·언제·어떤 지원을·왜 열었는지
-- 감사 로그에 남는다. 관리자당 시간당 20회. 팀 메모는 열지 않는다. MFA(aal2) 확인은 MFA 등록 화면과 함께 건다.
create function public.view_reported_sample(p_report_id uuid, p_reason text)
returns table (url text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  reason_text text := nullif(trim(p_reason), '');
  report public.reports;
  app_id uuid;
begin
  if not private.is_admin() then
    perform private.raise_app_error('FORBIDDEN');
  end if;
  if reason_text is null or char_length(reason_text) > 200 then
    perform private.raise_app_error('VALIDATION_FAILED', 'reason');
  end if;
  select * into report from public.reports where id = p_report_id;
  if not found or report.target_type::text <> 'collaboration' then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  select c.application_id into app_id from public.collaborations c where c.id = report.target_id;
  if app_id is null or not exists (select 1 from public.application_samples s where s.application_id = app_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if (select count(*) from public.audit_logs
      where actor_id = uid and action = 'report.view_sample' and created_at > now() - interval '1 hour') >= 20 then
    perform private.raise_app_error('RATE_LIMITED');
  end if;

  insert into public.audit_logs (actor_id, action, target_type, target_id, detail)
  values (uid, 'report.view_sample', 'report', report.id,
    jsonb_build_object('application_id', app_id, 'reason', reason_text));

  return query select s.url from public.application_samples s where s.application_id = app_id order by s.created_at;
end;
$$;

grant execute on function public.view_reported_sample(uuid, text) to authenticated;

-- 관리자 화면(A5)이 service role 로 읽는다: 신고에 열 수 있는 샘플이 있는지. 링크는 돌려주지 않는다.
create function public.report_has_sample(p_report_ids uuid[])
returns table (report_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id
  from public.reports r
  join public.collaborations c on c.id = r.target_id
  where r.id = any (p_report_ids)
    and r.target_type::text = 'collaboration'
    and exists (select 1 from public.application_samples s where s.application_id = c.application_id);
$$;
