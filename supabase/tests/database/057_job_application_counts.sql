-- 공고 지원 수·선정 수: applications 트리거가 고치고, 사용자는 못 고치고, 익명도 숫자는 읽는다
begin;
select plan(7);
select tests.create_fixtures();

select is((select applicant_count || '/' || selected_count from public.jobs where id = tests.uid('job_canvas')), '0/0', '처음에는 0');

create temp table app as select tests.apply_canvas_as_creator_a() as id;
select is((select applicant_count from public.jobs where id = tests.uid('job_canvas')), 1, '지원하면 1');

update public.applications set status = 'selected' where id = (select id from app);
select is((select applicant_count || '/' || selected_count from public.jobs where id = tests.uid('job_canvas')), '1/1', '선정하면 선정 수도');

update public.applications set status = 'withdrawn' where id = (select id from app);
select is((select applicant_count || '/' || selected_count from public.jobs where id = tests.uid('job_canvas')), '0/0', '취소한 지원은 세지 않는다');

update public.applications set status = 'applied' where id = (select id from app);
delete from public.applications where id = (select id from app);
select is((select applicant_count from public.jobs where id = tests.uid('job_canvas')), 0, '삭제도 반영');

select tests.authenticate_as('owner_u');
select throws_ok($$ update public.jobs set applicant_count = 99 where id = tests.uid('job_canvas') $$,
  '42501', null, '브랜드도 지원 수를 고칠 수 없다');

select tests.as_anon();
select is((select applicant_count from public.jobs where id = tests.uid('job_canvas')), 0, '익명도 숫자는 읽는다');

select * from finish();
