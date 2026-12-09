-- 신고 처리 (API 3-8 adminResolveReport, spec/admin A5, policy/reports-and-sanctions). 관리자만, 모두 audit_logs 에 남긴다.
--   dismiss      기각. 조치 없음
--   warn         경고 기록(user_warnings) + 대상에게 알림 account.warned
--   suspend      이용 정지 (7일 · 30일 · 기간 없음). profiles.status = suspended → 쓰기 차단, 대상에게 알림 account.suspended
--   hide_job     관련 공고 숨김 (jobs.hidden_at)
--   hide_review  신고된 후기 숨김 (reviews.status = hidden)
-- 메모는 필수이고 신고자에게 결과로 보인다 (알림 report.resolved). 대상에게는 메모를 보내지 않는다 (신고자가 드러나지 않게).
-- 기간 정지 해제는 private.lift_expired_suspensions() 이고, pg_cron 등록은 다른 예약 작업과 함께 10단계에서 한다 (ADR-0014).

alter table public.reports
  add column outcome text check (outcome in ('dismiss', 'warn', 'suspend', 'hide_job', 'hide_review'));

-- 신고 대상에서 경고·정지를 받을 계정과 관련 공고를 찾는다. 브랜드 쪽 대상은 그 일을 한 계정(공고 게시자, 대화를 건 멤버 등)
create function private.report_subject(p_report public.reports, out person_id uuid, out job_id uuid)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  conv public.conversations;
  collab public.collaborations;
begin
  case p_report.target_type::text
    when 'user' then
      person_id := p_report.target_id;
    when 'job' then
      select j.posted_by, j.id into person_id, job_id from public.jobs j where j.id = p_report.target_id;
    when 'organization' then
      select o.created_by into person_id from public.organizations o where o.id = p_report.target_id;
    when 'message' then
      select m.sender_id, m.job_id into person_id, job_id from public.messages m where m.id = p_report.target_id;
    when 'review' then
      select r.reviewer_id, c.job_id into person_id, job_id
      from public.reviews r join public.collaborations c on c.id = r.collaboration_id
      where r.id = p_report.target_id;
    when 'conversation' then
      select * into conv from public.conversations where id = p_report.target_id;
      if conv.creator_id = p_report.reporter_id then
        -- 크리에이터가 신고했으면 마지막으로 말한 브랜드 쪽 멤버, 없으면 대화를 건 멤버
        person_id := coalesce(
          (select m.sender_id from public.messages m
           where m.conversation_id = conv.id and m.sender_id is not null and m.sender_id <> conv.creator_id
           order by m.created_at desc limit 1),
          conv.requested_by);
      else
        person_id := conv.creator_id;
      end if;
    when 'collaboration' then
      select * into collab from public.collaborations where id = p_report.target_id;
      job_id := collab.job_id;
      if collab.creator_id = p_report.reporter_id then
        select j.posted_by into person_id from public.jobs j where j.id = collab.job_id;
      else
        person_id := collab.creator_id;
      end if;
  end case;
end;
$$;

-- 관리자 화면(A5)이 service role 로 읽는다. anon·authenticated 에는 실행 권한이 없다 (기본 권한)
create function public.report_subjects(p_report_ids uuid[])
returns table (report_id uuid, person_id uuid, job_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, s.person_id, s.job_id
  from public.reports r, private.report_subject(r) s
  where r.id = any (p_report_ids);
$$;

create function public.resolve_report(
  p_report_id uuid,
  p_action text,
  p_note text,
  p_suspend_days integer default null
)
returns public.report_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  report public.reports;
  subject record;
  note_text text := nullif(trim(p_note), '');
  next_status public.report_status;
begin
  if not private.is_admin() then
    perform private.raise_app_error('FORBIDDEN');
  end if;
  select * into report from public.reports where id = p_report_id for update;
  if not found then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if report.status <> 'open' then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;
  if p_action not in ('dismiss', 'warn', 'suspend', 'hide_job', 'hide_review') then
    perform private.raise_app_error('VALIDATION_FAILED', 'action');
  end if;
  if note_text is null or char_length(note_text) > 500 then
    perform private.raise_app_error('VALIDATION_FAILED', 'note');
  end if;
  if p_action = 'suspend' and p_suspend_days is not null and p_suspend_days not in (7, 30) then
    perform private.raise_app_error('VALIDATION_FAILED', 'duration');
  end if;

  select * into subject from private.report_subject(report);
  -- 대상에 맞지 않는 처리는 막는다: 경고·정지는 계정이 있을 때, 공고 숨김은 관련 공고가 있을 때, 후기 숨김은 후기 신고일 때
  if (p_action in ('warn', 'suspend') and (subject.person_id is null or subject.person_id = uid))
     or (p_action = 'hide_job' and subject.job_id is null)
     or (p_action = 'hide_review' and report.target_type::text <> 'review') then
    perform private.raise_app_error('INVALID_TRANSITION', 'action');
  end if;

  if p_action = 'warn' then
    insert into public.user_warnings (profile_id, reason, report_id, issued_by)
    values (subject.person_id, note_text, report.id, uid);
    perform private.notify(array[subject.person_id], 'account.warned', null, '{}');
  elsif p_action = 'suspend' then
    update public.profiles
    set status = 'suspended',
        suspended_until = case when p_suspend_days is null then null else now() + make_interval(days => p_suspend_days) end
    where id = subject.person_id;
    perform private.notify(array[subject.person_id], 'account.suspended', null,
      jsonb_build_object('days', p_suspend_days));
  elsif p_action = 'hide_job' then
    update public.jobs set hidden_at = coalesce(hidden_at, now()) where id = subject.job_id;
  elsif p_action = 'hide_review' then
    update public.reviews set status = 'hidden', hidden_at = coalesce(hidden_at, now()) where id = report.target_id;
  end if;

  next_status := case when p_action = 'dismiss' then 'dismissed' else 'resolved' end::public.report_status;
  update public.reports
  set status = next_status, outcome = p_action, resolution = note_text, resolved_by = uid, resolved_at = now()
  where id = report.id;

  perform private.notify(array[report.reporter_id], 'report.resolved', null,
    jsonb_build_object('report_id', report.id, 'note', note_text));

  insert into public.audit_logs (actor_id, action, target_type, target_id, detail)
  values (uid, 'report.' || p_action, 'report', report.id,
    jsonb_strip_nulls(jsonb_build_object(
      'person_id', case when p_action in ('warn', 'suspend') then subject.person_id end,
      'job_id', case when p_action = 'hide_job' then subject.job_id end,
      'suspend_days', p_suspend_days)));
  return next_status;
end;
$$;

grant execute on function public.resolve_report(uuid, text, text, integer) to authenticated;

-- 예약 작업: 기간이 끝난 이용 정지를 푼다. pg_cron 등록은 10단계 (매시간)
create function private.lift_expired_suspensions()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  lifted integer;
begin
  update public.profiles
  set status = 'active', suspended_until = null
  where status = 'suspended' and suspended_until is not null and suspended_until <= now();
  get diagnostics lifted = row_count;
  return lifted;
end;
$$;

revoke execute on function private.lift_expired_suspensions() from public;
