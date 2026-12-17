-- 공고 조회 기록 (record_job_view): 로그인한 사람만, 하루 1번, 브랜드 멤버·숨긴 공고·임시저장은 세지 않고, 아무도 못 읽는다
begin;
select plan(7);
select tests.create_fixtures();

select tests.authenticate_as('creator_a');
select public.record_job_view(tests.uid('job_single'));
select public.record_job_view(tests.uid('job_single'));
select tests.as_postgres();
select is((select count(*)::int from public.job_views where job_id = tests.uid('job_single')), 1, '같은 날 여러 번 봐도 1번');

select tests.authenticate_as('creator_b');
select public.record_job_view(tests.uid('job_single'));
select tests.as_postgres();
select is((select count(*)::int from public.job_views where job_id = tests.uid('job_single')), 2, '다른 사람은 따로 센다');

select tests.authenticate_as('owner_v');
select public.record_job_view(tests.uid('job_single'));
select tests.as_postgres();
select is((select count(*)::int from public.job_views where job_id = tests.uid('job_single')), 2, '그 브랜드 멤버는 세지 않는다');

update public.jobs set hidden_at = now() where id = tests.uid('job_single');
select tests.authenticate_as('owner_x');
select public.record_job_view(tests.uid('job_single'));
select tests.as_postgres();
select is((select count(*)::int from public.job_views where job_id = tests.uid('job_single')), 2, '숨긴 공고는 세지 않는다');

select tests.authenticate_as('creator_a');
select public.record_job_view(gen_random_uuid());
select throws_ok($$ select count(*) from public.job_views $$, '42501', null, '조회 기록은 아무도 읽지 못한다');

select tests.as_anon();
select throws_ok($$ select public.record_job_view(tests.uid('job_single')) $$, '42501', null, '로그인 안 한 사람은 부를 수 없다');
select tests.as_postgres();
select is((select count(*)::int from public.job_views), 2, '로그인 안 한 사람은 세지 않는다');

select * from finish();
