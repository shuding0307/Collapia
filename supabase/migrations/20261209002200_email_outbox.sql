-- 메일 발송 대기열 처리 (NOTIFICATIONS 3장, ADR-0012). 발송 코드(서버, service role)가 두 함수로만 대기열을 다룬다.
--   claim_email_outbox   보낼 차례인 줄을 처리 중으로 바꿔 가져온다. 받는 사람이 동의·설정을 안 했으면 보내지 않고 건너뜀 처리한다.
--   finish_email_outbox  결과를 기록한다: sent · skipped · retry (1분 → 5분 → 30분 뒤 다시, 3번째 실패면 failed)
-- MVP 메일은 받은 채팅 요청(chat_request.received)과 받은 브랜드 의견(application.feedback_received) 두 가지뿐이다.

-- 이 사람에게 이 알림을 메일로 보내도 되는가
--  · 필수 서비스(essential): 사용자가 그 그룹(progress)의 메일을 끄지 않았으면 보낸다 (설정 행이 없으면 켜진 것)
--  · 공고·지원 정보(job_info): 공고·지원 소식 이메일 동의(job_info_email)가 있어야 하고, 그 그룹(activity)의 메일을 끄지 않았어야 한다
create function private.outbox_allows_email(p_user uuid, p_type text, p_category public.notification_category)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  grp public.notification_group;
  pref boolean;
begin
  if p_type not in ('chat_request.received', 'application.feedback_received') then
    return false;
  end if;
  if not exists (select 1 from public.profiles where id = p_user and status = 'active') then
    return false;
  end if;
  grp := case when p_category = 'job_info' then 'activity' else 'progress' end::public.notification_group;
  select email into pref from public.notification_preferences where user_id = p_user and "group" = grp;
  if pref is false then
    return false;
  end if;
  if p_category = 'job_info' then
    return coalesce((select granted from public.user_consents where user_id = p_user and consent_type = 'job_info_email'), false);
  end if;
  return true;
end;
$$;

create function public.claim_email_outbox(p_limit integer default 20)
returns table (
  id uuid,
  user_id uuid,
  type text,
  payload jsonb,
  link text,
  attempts integer,
  email text,
  locale text,
  display_name text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  row record;
begin
  -- 처리 중에서 10분이 넘게 멈춘 줄(발송 코드가 중간에 죽은 경우)은 다시 차례로 돌린다
  update public.notification_outbox o
  set status = 'pending', next_attempt_at = now()
  where o.status = 'processing' and o.next_attempt_at < now() - interval '10 minutes';

  for row in
    select o.id as oid, o.user_id as uid, o.type as otype, o.category as ocategory
    from public.notification_outbox o
    where o.status = 'pending' and o.next_attempt_at <= now()
    order by o.next_attempt_at
    limit greatest(p_limit, 1)
    for update skip locked
  loop
    if not private.outbox_allows_email(row.uid, row.otype, row.ocategory) then
      update public.notification_outbox set status = 'skipped' where notification_outbox.id = row.oid;
      insert into public.notification_deliveries (outbox_id, channel, status, error)
      values (row.oid, 'email', 'skipped', 'not_allowed');
    else
      update public.notification_outbox
      set status = 'processing', attempts = notification_outbox.attempts + 1, next_attempt_at = now()
      where notification_outbox.id = row.oid;
    end if;
  end loop;

  return query
    select o.id, o.user_id, o.type, o.payload, n.link, o.attempts, u.email::text, p.locale::text, p.display_name
    from public.notification_outbox o
    join public.profiles p on p.id = o.user_id
    join auth.users u on u.id = o.user_id
    left join public.notifications n on n.id = o.notification_id
    where o.status = 'processing' and o.next_attempt_at >= now() - interval '1 minute'
    order by o.created_at;
end;
$$;

create function public.finish_email_outbox(
  p_id uuid,
  p_result text,
  p_provider_id text default null,
  p_error text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_attempts integer;
  next_status public.outbox_status;
begin
  if p_result not in ('sent', 'skipped', 'retry') then
    raise exception 'VALIDATION_FAILED';
  end if;
  select o.attempts into current_attempts from public.notification_outbox o where o.id = p_id and o.status = 'processing' for update;
  if not found then
    return;
  end if;
  next_status := case
    when p_result = 'sent' then 'sent'
    when p_result = 'skipped' then 'skipped'
    when current_attempts >= 3 then 'failed'
    else 'pending'
  end::public.outbox_status;
  update public.notification_outbox o
  set status = next_status,
      next_attempt_at = case when next_status = 'pending'
        then now() + case current_attempts when 1 then interval '1 minute' when 2 then interval '5 minutes' else interval '30 minutes' end
        else o.next_attempt_at end
  where o.id = p_id;
  insert into public.notification_deliveries (outbox_id, channel, status, provider_message_id, error, sent_at)
  values (p_id, 'email',
    case when p_result = 'retry' then (case when next_status = 'failed' then 'failed' else 'pending' end)::public.outbox_status
         else next_status end,
    p_provider_id, p_error, case when p_result = 'sent' then now() end);
end;
$$;

-- 보낸 줄·건너뛴 줄은 한 달 뒤 정리한다 (발송 기록은 deliveries 와 함께 지운다)
create or replace function private.purge_old_logs()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  purged integer;
  purged_uploads integer;
  purged_outbox integer;
begin
  delete from public.creator_search_log where created_at < now() - interval '7 days';
  get diagnostics purged = row_count;
  delete from public.upload_requests where created_at < now() - interval '1 day';
  get diagnostics purged_uploads = row_count;
  delete from public.notification_outbox where status in ('sent', 'skipped', 'failed') and created_at < now() - interval '30 days';
  get diagnostics purged_outbox = row_count;
  return purged + purged_uploads + purged_outbox;
end;
$$;
