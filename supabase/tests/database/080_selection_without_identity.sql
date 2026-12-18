-- 신원정보 없이 선정 (2026-12-18): 조건서에는 브랜드 이름만 담긴다
begin;
select plan(3);
select tests.create_fixtures();

select tests.authenticate_as('creator_a');
create temp table app_a as select public.apply_to_job(tests.uid('job_single'), '{}', '{}', '[]', 'Hi') as id;
grant select on app_a to authenticated, anon;

select is_empty($$ select 1 from public.brand_identities where org_id = tests.uid('org_v') $$, '신원정보 없음');

select tests.authenticate_as('owner_v');
select lives_ok($$ select public.change_application_status((select id from app_a), 'selected') $$, '신원정보 없이 선정');

select tests.as_postgres();
select is(
  (select brand_identity ->> 'name' from public.collaboration_agreements
    where collaboration_id = (select id from public.collaborations where application_id = (select id from app_a))),
  (select name from public.organizations where id = tests.uid('org_v')),
  '조건서에 브랜드 이름만 들어감');

select * from finish();
rollback;
