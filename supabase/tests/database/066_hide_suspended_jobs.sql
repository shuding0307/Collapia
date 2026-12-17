-- 정지한 계정의 공고: 공개 목록에서 빠지고, 지원·제안이 막히고, 브랜드의 게시 중 공고 수에서 빠지고, 정지가 풀리면 돌아온다
begin;
select plan(9);
select tests.create_fixtures();

select tests.as_anon();
select is((select count(*)::int from public.jobs where id = tests.uid('job_single')), 1, '정상 계정의 공고는 공개로 보인다');
select tests.as_postgres();
select is((select open_job_count from public.organizations where id = tests.uid('org_v')), 1, '브랜드 게시 중 공고 수에 센다');

update public.profiles set status = 'suspended' where id = tests.uid('owner_v');

select tests.as_anon();
select is((select count(*)::int from public.jobs where id = tests.uid('job_single')), 0, '정지한 사람의 공고는 공개로 안 보인다');
select tests.authenticate_as('creator_a');
select is((select count(*)::int from public.jobs where id = tests.uid('job_single')), 0, '다른 로그인 사용자에게도 안 보인다');
select throws_ok($$ select public.apply_to_job(tests.uid('job_single'), '{}', '{}', '[]', 'Hi') $$, 'P0001', null, '지원할 수 없다');
select tests.as_postgres();
select is((select open_job_count from public.organizations where id = tests.uid('org_v')), 0, '브랜드 게시 중 공고 수에서 빠진다');
select tests.authenticate_as('admin');
select is((select count(*)::int from public.jobs where id = tests.uid('job_single')), 1, '관리자는 계속 본다');

select tests.as_postgres();
update public.profiles set status = 'active' where id = tests.uid('owner_v');
select tests.as_anon();
select is((select count(*)::int from public.jobs where id = tests.uid('job_single')), 1, '정지가 풀리면 공고가 다시 보인다');
select tests.as_postgres();
select is((select open_job_count from public.organizations where id = tests.uid('org_v')), 1, '게시 중 공고 수도 돌아온다');

select * from finish();
