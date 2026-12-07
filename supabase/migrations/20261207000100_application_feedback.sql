-- 지원자에게 주는 브랜드 의견을 채팅 메시지가 아니라 일방 전달로 바꾼다 (2026-12-05 결정, ARCHITECTURE application_feedback).
-- 채팅방이 없어도 보낼 수 있고(ADR-0020: 지원은 방을 열지 않는다), 크리에이터에게 알림 + 메일 1통(같은 지원에 하루 1통)이 간다.
-- messages.kind 의 brand_feedback 값은 enum 에서 지울 수 없어 안 쓰는 값으로 남긴다.

create table public.application_feedback (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  author_id uuid not null references public.profiles (id),
  body text not null check (char_length(body) between 1 and 1000),
  -- 크리에이터가 처음 연 시각 (null 이면 안 읽음)
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index application_feedback_application_idx on public.application_feedback (application_id, created_at);

alter table public.application_feedback enable row level security;

-- 지원자 본인과 그 공고 브랜드 멤버만 본다. 쓰기는 RPC 로만 (ADR-0013)
grant select on public.application_feedback to authenticated;

create policy application_feedback_select on public.application_feedback
  for select to authenticated
  using (private.is_application_party(application_id));

-- 반환 타입이 uuid 그대로라 create or replace 로 바꾼다 (권한 grant 유지)
create or replace function public.send_application_feedback(p_application_id uuid, p_body text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  app public.applications;
  feedback_id uuid;
  notification_id uuid;
  emailed_today boolean;
begin
  select * into app from public.applications where id = p_application_id;
  if not found or not private.is_application_org_member(p_application_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if app.status not in ('applied', 'reviewing') then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;
  if coalesce(trim(p_body), '') = '' or char_length(trim(p_body)) > 1000 then
    perform private.raise_app_error('VALIDATION_FAILED', 'body');
  end if;

  insert into public.application_feedback (application_id, author_id, body)
  values (p_application_id, uid, trim(p_body))
  returning id into feedback_id;

  -- 메일은 같은 지원에 하루 1통 (그 전에 보낸 의견이 24시간 안에 있으면 서비스 안 알림만)
  select exists (
    select 1 from public.application_feedback
    where application_id = p_application_id and id <> feedback_id and created_at > now() - interval '24 hours'
  ) into emailed_today;

  insert into public.notifications (user_id, type, category, link, payload)
  values (
    app.creator_id, 'application.feedback_received', 'essential', '/me/applications',
    jsonb_build_object('job_id', app.job_id, 'application_id', p_application_id)
  )
  returning id into notification_id;

  if not emailed_today then
    insert into public.notification_outbox (notification_id, user_id, type, category, payload)
    values (notification_id, app.creator_id, 'application.feedback_received', 'essential',
      jsonb_build_object('job_id', app.job_id, 'application_id', p_application_id));
  end if;

  return feedback_id;
end;
$$;

-- 브랜드 의견을 받은 지원은 크리에이터가 취소할 수 없다 (2026-12-05 결정). 나머지는 20261205000900 과 같음
create or replace function public.withdraw_application(p_application_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  app public.applications;
  job public.jobs;
  conversation_id uuid;
begin
  select * into app from public.applications where id = p_application_id and creator_id = uid for update;
  if not found then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if app.status not in ('applied', 'reviewing')
    or exists (select 1 from public.application_feedback where application_id = p_application_id) then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;

  update public.applications set status = 'withdrawn', status_changed_at = now() where id = p_application_id;
  insert into public.application_status_history (application_id, from_status, to_status, changed_by)
  values (p_application_id, app.status, 'withdrawn', uid);
  perform private.reschedule_sample_deletion(p_application_id, 'withdrawn');

  select * into job from public.jobs where id = app.job_id;
  select id into conversation_id from public.conversations where org_id = job.org_id and creator_id = uid;
  if conversation_id is not null then
    perform private.post_message(conversation_id, null, 'system', null, job.id, p_application_id,
      jsonb_build_object('event', 'application.status_changed', 'to', 'withdrawn'));
  end if;
end;
$$;
