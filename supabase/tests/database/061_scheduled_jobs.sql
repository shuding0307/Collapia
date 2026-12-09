-- 예약 작업: 마감 공고 닫기, 상시모집 90일 지원 만료, 채팅 요청 만료, 오래된 열람 기록 정리, pg_cron 등록
begin;
select plan(11);
select tests.create_fixtures();

select is((select count(*)::int from cron.job where jobname in
  ('close-expired-jobs', 'expire-chat-requests', 'expire-agreements', 'lift-expired-suspensions', 'expire-rolling-applications', 'purge-old-logs')),
  6, '예약 작업 6개가 등록돼 있다');

-- 마감일이 지난 공고만 닫는다. 상시모집은 대상이 아니다
create temp table app as select tests.apply_canvas_as_creator_a() as id;
update public.jobs set is_rolling = false, deadline = now() - interval '1 hour' where id = tests.uid('job_canvas');
update public.jobs set is_rolling = false, deadline = now() + interval '1 day' where id = tests.uid('job_single');
select is(private.close_expired_jobs(), 1, '마감일이 지난 공고 1개를 닫는다');
select is((select status::text from public.jobs where id = tests.uid('job_canvas')), 'closed', '닫힘');
select is((select status::text from public.jobs where id = tests.uid('job_single')), 'open', '아직 안 지난 공고는 그대로');
select is((select count(*)::int from public.notifications where user_id = tests.uid('creator_a') and type = 'job.closed'), 1,
  '결과를 못 받은 지원자에게 알린다');
update public.jobs set is_rolling = true, deadline = null where id = tests.uid('job_single');
select is(private.close_expired_jobs(), 0, '다시 돌려도 더 닫을 게 없다');

-- 상시모집 지원: 90일이 안 지나면 그대로, 지나면 만료 + 이력 + 알림 + 샘플 삭제 예정
update public.jobs set status = 'open', closed_at = null, is_rolling = true, deadline = null where id = tests.uid('job_canvas');
select is(private.expire_rolling_applications(), 0, '90일이 안 지났으면 만료하지 않는다');
update public.applications set status_changed_at = now() - interval '91 days' where id = (select id from app);
select is(private.expire_rolling_applications(), 1, '90일 넘게 무응답이면 만료');
select is((select count(*)::int from public.application_status_history
  where application_id = (select id from app) and to_status = 'expired' and changed_by is null), 1, '시스템 이력이 남는다');

-- 채팅 요청 만료
select tests.authenticate_as('owner_v');
create temp table conv as select (public.send_chat_request(tests.uid('org_v'), tests.uid('creator_b'), 'Hello') ->> 'conversationId')::uuid as id;
select tests.as_postgres();
update public.conversations set expires_at = now() - interval '1 minute' where id = (select id from conv);
select is(private.expire_chat_requests(), 1, '14일 지난 채팅 요청을 닫는다');

-- 오래된 열람 기록 정리
insert into public.creator_search_log (viewer_id, created_at) values (tests.uid('owner_v'), now() - interval '10 days'), (tests.uid('owner_v'), now());
select is(private.purge_old_logs(), 1, '7일 지난 열람 기록만 지운다');

select * from finish();
rollback;
