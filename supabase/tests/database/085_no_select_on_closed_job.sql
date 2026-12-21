-- 마감된 공고에서는 지원자를 선정할 수 없다 (change_application_status, 2026-12-22). 검토 중 · 불합격은 마감 뒤에도 된다
begin;
select plan(4);
select tests.create_fixtures();
select tests.apply_canvas_as_creator_a();

select tests.authenticate_as('owner_u');
select lives_ok($$ select public.change_application_status(
  (select id from public.applications where job_id = tests.uid('job_canvas')), 'reviewing') $$, '게시 중에는 검토 중으로 바꿀 수 있다');

select public.close_job(tests.uid('job_canvas'));
select throws_ok($$ select public.change_application_status(
  (select id from public.applications where job_id = tests.uid('job_canvas')), 'selected') $$,
  'P0001', 'JOB_CLOSED', '마감된 공고에서는 선정할 수 없다');
select is((select status::text from public.applications where job_id = tests.uid('job_canvas')), 'reviewing', '선정이 막히면 상태는 그대로다');
select lives_ok($$ select public.change_application_status(
  (select id from public.applications where job_id = tests.uid('job_canvas')), 'rejected', 'other', null) $$, '마감된 공고에서도 불합격 처리는 할 수 있다');

select * from finish();
rollback;
