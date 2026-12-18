-- 공고 삭제는 임시저장만 (2026-12-18): 그 브랜드 멤버는 임시저장을 지울 수 있고, 게시한 공고 · 다른 브랜드 임시저장은 못 지운다
begin;
select plan(4);
select tests.create_fixtures();

select tests.as_postgres();
insert into public.jobs (id, org_id, posted_by, status)
values ('00000000-0000-4000-8000-0000000d0001', tests.uid('org_v'), tests.uid('owner_v'), 'draft');

select tests.authenticate_as('owner_x');
delete from public.jobs where id = '00000000-0000-4000-8000-0000000d0001';
select tests.as_postgres();
select is((select count(*)::int from public.jobs where id = '00000000-0000-4000-8000-0000000d0001'), 1,
  '다른 브랜드 멤버는 임시저장을 지울 수 없다');

select tests.authenticate_as('owner_v');
delete from public.jobs where id = tests.uid('job_single');
select tests.as_postgres();
select is((select count(*)::int from public.jobs where id = tests.uid('job_single')), 1, '게시한 공고는 지울 수 없다');

select tests.authenticate_as('owner_v');
select lives_ok($$ delete from public.jobs where id = '00000000-0000-4000-8000-0000000d0001' $$, '그 브랜드 멤버는 임시저장을 지운다');
select tests.as_postgres();
select is((select count(*)::int from public.jobs where id = '00000000-0000-4000-8000-0000000d0001'), 0, '임시저장이 지워졌다');

select * from finish();
rollback;
