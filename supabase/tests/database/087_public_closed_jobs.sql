-- 마감된 공고도 누구나 읽는다 (jobs_select, 2026-12-31). 숨긴 공고 · 임시저장은 그대로 안 보인다
begin;
select plan(5);
select tests.create_fixtures();

select tests.authenticate_as('owner_u');
select public.close_job(tests.uid('job_canvas'));

select tests.as_anon();
select is((select count(*)::int from public.jobs where id = tests.uid('job_canvas')), 1, '마감된 공고를 비로그인도 읽는다');
select is((select status::text from public.jobs where id = tests.uid('job_canvas')), 'closed', '상태는 마감이다');

select tests.as_postgres();
update public.jobs set hidden_at = now() where id = tests.uid('job_canvas');
select tests.as_anon();
select is((select count(*)::int from public.jobs where id = tests.uid('job_canvas')), 0, '운영팀이 숨긴 마감 공고는 안 보인다');

select tests.as_postgres();
update public.jobs set hidden_at = null, status = 'draft' where id = tests.uid('job_canvas');
select tests.as_anon();
select is((select count(*)::int from public.jobs where id = tests.uid('job_canvas')), 0, '임시저장은 여전히 안 보인다');

select tests.as_postgres();
select is((select count(*)::int from public.jobs where status = 'open' and hidden_at is null and published_at is not null) >= 1, true, '게시 중 공고는 그대로 있다');

select * from finish();
rollback;
