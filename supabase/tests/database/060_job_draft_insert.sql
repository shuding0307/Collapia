-- 임시저장 공고: 올린 사람은 insert 직후 바로 읽을 수 있고, 다른 브랜드는 못 본다
begin;
select plan(3);
select tests.create_fixtures();

select tests.authenticate_as('owner_u');
select lives_ok(
  $$ with created as (
       insert into public.jobs (org_id, posted_by, title_en) values (tests.uid('org_u'), tests.uid('owner_u'), 'First draft')
       returning id
     ) select id from created $$,
  '브랜드 멤버가 임시저장을 만들고 id 를 바로 돌려받는다 (insert ... returning)'
);
select is((select count(*)::int from public.jobs where title = 'First draft'), 1, '올린 사람은 자기 임시저장을 읽는다');

select tests.authenticate_as('owner_v');
select is_empty($$ select 1 from public.jobs where title = 'First draft' $$, '다른 브랜드는 그 임시저장을 볼 수 없다');

select * from finish();
rollback;
