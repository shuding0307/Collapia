-- 브랜드 게시 중 공고 수·마지막 게시 시각 (브랜드 둘러보기 정렬용): jobs 트리거가 고치고, 사용자는 못 고친다
begin;
select plan(7);
select tests.create_fixtures();

select is((select open_job_count || '/' || (latest_job_at is not null) from public.organizations where id = tests.uid('org_u')),
  '1/true', '게시 중 공고 1개');
select is((select open_job_count from public.organizations where id = tests.uid('org_x')), 0, '공고 없는 브랜드는 0');

update public.jobs set hidden_at = now() where id = tests.uid('job_canvas');
select is((select open_job_count || '/' || (latest_job_at is null) from public.organizations where id = tests.uid('org_u')),
  '0/true', '숨긴 공고는 세지 않는다');

update public.jobs set hidden_at = null, status = 'closed' where id = tests.uid('job_canvas');
select is((select open_job_count from public.organizations where id = tests.uid('org_u')), 0, '마감한 공고는 세지 않는다');

update public.jobs set status = 'open' where id = tests.uid('job_canvas');
delete from public.jobs where id = tests.uid('job_single');
select is((select open_job_count::text || '/' || (select open_job_count from public.organizations where id = tests.uid('org_v'))
           from public.organizations where id = tests.uid('org_u')), '1/0', '다시 게시·삭제도 반영');

select tests.authenticate_as('owner_u');
select throws_ok($$ update public.organizations set open_job_count = 99 where id = tests.uid('org_u') $$,
  '42501', null, '브랜드 owner 도 집계를 고칠 수 없다');

select tests.as_anon();
select is((select open_job_count from public.organizations where id = tests.uid('org_u')), 1, '익명도 집계를 읽는다');

select * from finish();
