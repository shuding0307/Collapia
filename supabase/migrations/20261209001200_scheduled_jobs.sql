-- 예약 작업 (ADR-0014, API 4-1장). pg_cron 이 SQL 함수를 직접 실행한다. 실패 기록은 cron.job_run_details.
-- 마감 판정은 이 작업에만 맡기지 않는다: apply_to_job 과 목록 쿼리는 항상 deadline > now() 를 확인한다.
create extension if not exists pg_cron;

-- 마감일이 지난 공고를 닫고, 아직 결과를 못 받은 지원자에게 알린다 (close_job 과 같은 알림). 상시모집(is_rolling)은 대상이 아니다
create function private.close_expired_jobs()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  expired record;
  closed_count integer := 0;
begin
  for expired in
    select id from public.jobs
    where status = 'open' and not is_rolling and deadline is not null and deadline <= now()
    for update skip locked
  loop
    update public.jobs set status = 'closed', closed_at = now() where id = expired.id;
    perform private.notify(
      (select coalesce(array_agg(creator_id), '{}') from public.applications
       where job_id = expired.id and status in ('applied', 'reviewing')),
      'job.closed', '/jobs/' || expired.id, jsonb_build_object('job_id', expired.id)
    );
    closed_count := closed_count + 1;
  end loop;
  return closed_count;
end;
$$;

-- 상시모집 공고에 지원한 뒤 90일 동안 상태가 안 바뀐 지원을 만료시킨다 (policy/jobs-and-applications). 샘플 링크는 30일 뒤 삭제 예정, 크리에이터에게 알림
create function private.expire_rolling_applications()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  stale record;
  expired_count integer := 0;
begin
  for stale in
    select a.id, a.status, a.creator_id, a.job_id
    from public.applications a
    join public.jobs j on j.id = a.job_id
    where a.status in ('applied', 'reviewing') and j.is_rolling
      and a.status_changed_at <= now() - interval '90 days'
    for update of a skip locked
  loop
    update public.applications set status = 'expired', status_changed_at = now() where id = stale.id;
    insert into public.application_status_history (application_id, from_status, to_status, changed_by)
    values (stale.id, stale.status, 'expired', null);
    perform private.reschedule_sample_deletion(stale.id, 'expired');
    perform private.notify(array[stale.creator_id], 'application.expired', '/me/applications',
      jsonb_build_object('job_id', stale.job_id));
    expired_count := expired_count + 1;
  end loop;
  return expired_count;
end;
$$;

-- 14일 동안 수락하지 않은 채팅 요청을 닫는다 (policy/chat). 하루 전 알림(chat_request.expiring)은 아직 없다
create function private.expire_chat_requests()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  expired_count integer;
begin
  update public.conversations set status = 'expired'
  where status = 'pending' and expires_at is not null and expires_at <= now();
  get diagnostics expired_count = row_count;
  return expired_count;
end;
$$;

-- 오래된 크리에이터 찾기 열람 기록 정리 (하루 한도는 그날 기록만 본다)
create function private.purge_old_logs()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  purged integer;
begin
  delete from public.creator_search_log where created_at < now() - interval '7 days';
  get diagnostics purged = row_count;
  return purged;
end;
$$;

revoke execute on function
  private.close_expired_jobs(),
  private.expire_rolling_applications(),
  private.expire_chat_requests(),
  private.purge_old_logs()
from public;

-- 등록 (같은 이름으로 다시 등록하면 덮어쓴다). 시각은 UTC. 후기 공개(process_reviews)는 후기가 MVP 이후라 등록하지 않는다
select cron.schedule('close-expired-jobs', '5 * * * *', 'select private.close_expired_jobs()');
select cron.schedule('expire-chat-requests', '10 * * * *', 'select private.expire_chat_requests()');
select cron.schedule('expire-agreements', '15 * * * *', 'select private.expire_agreements()');
select cron.schedule('lift-expired-suspensions', '20 * * * *', 'select private.lift_expired_suspensions()');
select cron.schedule('expire-rolling-applications', '30 18 * * *', 'select private.expire_rolling_applications()');
select cron.schedule('purge-old-logs', '40 18 * * *', 'select private.purge_old_logs()');
