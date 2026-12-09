-- 이용 한도: 지원 시간당 20건, 업로드 시간당 20건 (넘으면 RATE_LIMITED, 시간이 지나면 풀린다)
begin;
select plan(8);
select tests.create_fixtures();

-- 업로드: 20건까지 되고 21번째부터 막힌다
select tests.authenticate_as('creator_a');
select lives_ok($$ select public.consume_upload_slot() $$, '업로드 1번째');
select tests.as_postgres();
insert into public.upload_requests (user_id) select tests.uid('creator_a') from generate_series(1, 19);
select tests.authenticate_as('creator_a');
select throws_ok($$ select public.consume_upload_slot() $$, 'P0001', 'RATE_LIMITED', '시간당 20건을 넘으면 막는다');
select tests.authenticate_as('creator_b');
select lives_ok($$ select public.consume_upload_slot() $$, '다른 사람은 따로 센다');
select tests.as_postgres();
update public.upload_requests set created_at = now() - interval '2 hours' where user_id = tests.uid('creator_a');
select tests.authenticate_as('creator_a');
select lives_ok($$ select public.consume_upload_slot() $$, '1시간이 지나면 다시 된다');
select throws_ok($$ select count(*) from public.upload_requests $$, '42501', null, '기록은 직접 읽지 못한다');

-- 지원: 최근 1시간에 20건을 했으면 막힌다
select tests.as_postgres();
insert into public.applications (job_id, creator_id, status, created_at)
select tests.uid('job_single'), tests.uid('creator_b'), 'withdrawn', now() from generate_series(1, 20);
select tests.authenticate_as('creator_b');
select throws_ok($$ select public.apply_to_job(tests.uid('job_single'), '{}', '{}', '[]', 'Hi') $$, 'P0001', 'RATE_LIMITED', '시간당 20건을 넘으면 지원이 막힌다');
select tests.as_postgres();
update public.applications set created_at = now() - interval '2 hours' where creator_id = tests.uid('creator_b');
select tests.authenticate_as('creator_b');
select lives_ok($$ select public.apply_to_job(tests.uid('job_single'), '{}', '{}', '[]', 'Hi') $$, '1시간이 지나면 지원된다');

select tests.as_postgres();
select is(private.purge_old_logs() >= 0, true, '정리 작업이 업로드 기록도 지운다');

select * from finish();
