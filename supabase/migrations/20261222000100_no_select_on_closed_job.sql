-- 마감된 공고에서는 지원자를 선정할 수 없다 (2026-12-22, 수현). 검토 중 · 불합격 처리는 마감 뒤에도 할 수 있다.
-- change_application_status 에 선정 때 공고 상태 검사만 더한다. 나머지는 20261207000300 과 같다.

create or replace function public.change_application_status(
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
  collaboration_id uuid;
  headcount_reached boolean := false;
begin
  select * into app from public.applications where id = p_application_id for update;
  if not found or not private.is_application_org_member(p_application_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  select * into job from public.jobs where id = app.job_id;
  -- 마감된 공고에서는 새로 선정할 수 없다 (2026-12-22). 검토 중 · 불합격 처리는 그대로 할 수 있다
  if p_to = 'selected' and job.status <> 'open' then
    perform private.raise_app_error('JOB_CLOSED');
  end if;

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
    collaboration_id := private.create_collaboration(app, job);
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

  if p_to = 'selected' then
    perform private.notify(array[app.creator_id], 'agreement.requested', '/me/collaborations/' || collaboration_id,
      jsonb_build_object('job_id', job.id, 'application_id', p_application_id, 'collaboration_id', collaboration_id));
  else
    perform private.notify(
      array[app.creator_id],
      case p_to when 'rejected' then 'application.rejected' else 'application.status_changed' end,
      '/me/applications',
      jsonb_build_object('job_id', job.id, 'application_id', p_application_id, 'to', p_to)
    );
  end if;

  return jsonb_build_object('status', p_to, 'headcountReached', headcount_reached);
end;
$$;
