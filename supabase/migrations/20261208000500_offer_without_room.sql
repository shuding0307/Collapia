-- 제안은 채팅방을 열지 않는다 (ADR-0020, dev-plan 6단계 "send_offer 는 방을 만든다" 수정).
-- 이미 열린 방이 있을 때만 제안 카드 메시지를 넣고, 받은 제안 알림은 실제 화면(/me/applications)으로 보낸다. 차단된 방이 있으면 FORBIDDEN.
-- 시그니처·반환값은 그대로라서 create or replace 로 바꾼다 (권한 grant 도 유지).
create or replace function public.send_offer(p_job_id uuid, p_creator_id uuid, p_message text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  job public.jobs;
  conversation_id uuid;
  offer_id uuid;
begin
  select * into job from public.jobs where id = p_job_id;
  if not found or not private.is_org_member(job.org_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if not private.is_verified_org(job.org_id) then
    perform private.raise_app_error('ORG_NOT_VERIFIED');
  end if;
  if job.status <> 'open' or job.hidden_at is not null or (not job.is_rolling and job.deadline <= now()) then
    perform private.raise_app_error('JOB_CLOSED');
  end if;
  if not exists (
    select 1 from public.creator_profiles cp
    join public.profiles p on p.id = cp.profile_id
    where cp.profile_id = p_creator_id and p.status = 'active'
  ) then
    perform private.raise_app_error('NOT_FOUND', 'creator');
  end if;
  if (select count(*) from public.offers where sent_by = uid and created_at > now() - interval '1 day') >= 30 then
    perform private.raise_app_error('RATE_LIMITED');
  end if;
  if exists (
    select 1 from public.applications
    where job_id = p_job_id and creator_id = p_creator_id and status not in ('withdrawn', 'expired')
  ) then
    perform private.raise_app_error('CONFLICT', 'already applied');
  end if;

  -- 차단된 방이 있는 사이에는 제안도 보낼 수 없다 (ARCHITECTURE 8장)
  if exists (
    select 1 from public.conversations
    where org_id = job.org_id and creator_id = p_creator_id and blocked_by is not null
  ) then
    perform private.raise_app_error('FORBIDDEN', 'conversation is blocked');
  end if;

  -- 제안은 채팅방을 열지 않는다 (ADR-0020). 이미 열린 방이 있을 때만 제안 카드를 넣는다
  select id into conversation_id from public.conversations
  where org_id = job.org_id and creator_id = p_creator_id and status = 'active';

  begin
    insert into public.offers (job_id, creator_id, sent_by, message, conversation_id)
    values (p_job_id, p_creator_id, uid, p_message, conversation_id)
    returning id into offer_id;
  exception when unique_violation then
    perform private.raise_app_error('CONFLICT');
  end;

  if conversation_id is not null then
    perform private.post_message(conversation_id, uid, 'offer', p_message, p_job_id, null,
      jsonb_build_object('offer_id', offer_id));
  end if;
  -- 받은 제안은 내 지원 현황에서 본다
  perform private.notify(array[p_creator_id], 'offer.received', '/me/applications',
    jsonb_build_object('job_id', p_job_id, 'offer_id', offer_id));
  return offer_id;
end;
$$;

-- 이미 보낸 제안 알림의 없는 경로(/me/offers)도 고친다
update public.notifications set link = '/me/applications' where link = '/me/offers';
