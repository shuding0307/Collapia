-- 불합격 사유에서 chose_other("다른 지원자와 진행하기로 했어요") 제거 (2026-12-05 결정).
-- 기타(other) 는 회사가 직접 적는 사유로 쓴다. enum 값은 지울 수 없어서 새로 만들고,
-- 이 enum 을 인자로 쓰는 change_application_status 도 다시 만든다 (본문은 20261205000900 과 같음).

alter table public.applications
  alter column rejection_reason_code type text using rejection_reason_code::text;

update public.applications set rejection_reason_code = 'other' where rejection_reason_code = 'chose_other';

drop function public.change_application_status(uuid, public.application_status, public.rejection_reason_code, text);
drop type public.rejection_reason_code;

create type public.rejection_reason_code as enum ('not_matching', 'sample_mismatch', 'headcount_filled', 'other');

alter table public.applications
  alter column rejection_reason_code type public.rejection_reason_code using rejection_reason_code::public.rejection_reason_code;

-- 지원 상태 변경 (브랜드). 허용 전이만 통과 (API 3-6 표). 선정 = 협업 생성
-- 반환: { "status": ..., "headcountReached": bool }
create function public.change_application_status(
  p_application_id uuid,
  p_to public.application_status,
  p_rejection_reason_code public.rejection_reason_code default null,
  p_rejection_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  app public.applications;
  job public.jobs;
  allowed boolean;
  conversation_id uuid;
  headcount_reached boolean := false;
begin
  select * into app from public.applications where id = p_application_id for update;
  if not found or not private.is_application_org_member(p_application_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  select * into job from public.jobs where id = app.job_id;

  allowed := case
    when app.status in ('applied') then p_to in ('reviewing', 'selected', 'rejected')
    when app.status = 'reviewing' then p_to in ('selected', 'rejected')
    when app.status = 'rejected' then p_to = 'reviewing' and app.status_changed_at > now() - interval '24 hours'
    else false
  end;
  if not allowed then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;

  update public.applications
  set status = p_to,
      status_changed_at = now(),
      rejection_reason_code = case when p_to = 'rejected' then p_rejection_reason_code end,
      rejection_reason = case when p_to = 'rejected' then p_rejection_reason end
  where id = p_application_id;

  insert into public.application_status_history (application_id, from_status, to_status, changed_by)
  values (p_application_id, app.status, p_to, uid);
  perform private.reschedule_sample_deletion(p_application_id, p_to);

  if p_to = 'selected' then
    perform private.create_collaboration(app, job);
    headcount_reached := job.headcount is not null and (
      select count(*) from public.applications where job_id = job.id and status = 'selected'
    ) >= job.headcount;
    if headcount_reached then
      perform private.notify(private.org_member_ids(job.org_id), 'job.headcount_filled',
        '/studio/jobs/' || job.id || '/applicants', jsonb_build_object('job_id', job.id));
    end if;
  end if;

  select id into conversation_id from public.conversations where org_id = job.org_id and creator_id = app.creator_id;
  if conversation_id is not null then
    perform private.post_message(conversation_id, null, 'system', null, job.id, p_application_id,
      jsonb_build_object('event', 'application.status_changed', 'to', p_to));
  end if;

  perform private.notify(
    array[app.creator_id],
    case p_to
      when 'selected' then case when job.job_type = 'canvas_ugc' then 'warmup.assigned' else 'application.selected' end
      when 'rejected' then 'application.rejected'
      else 'application.status_changed'
    end,
    '/me/applications',
    jsonb_build_object('job_id', job.id, 'application_id', p_application_id, 'to', p_to)
  );

  return jsonb_build_object('status', p_to, 'headcountReached', headcount_reached);
end;
$$;

grant execute on function
  public.change_application_status(uuid, public.application_status, public.rejection_reason_code, text)
to authenticated;
