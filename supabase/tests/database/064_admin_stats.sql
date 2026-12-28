-- 통계 (admin_stats): 관리자만, 기간 검사, 관리자 계정은 회원으로 세지 않고, 날짜별·합계 숫자가 서로 맞는다
begin;
select plan(10);
select tests.create_fixtures();

select tests.authenticate_as('owner_v');
select throws_ok($$ select public.admin_stats(current_date - 3, current_date) $$, 'P0001', 'FORBIDDEN', '관리자가 아니면 볼 수 없다');

select tests.authenticate_as('admin');
select throws_ok($$ select public.admin_stats(current_date, current_date - 1) $$, 'P0001', 'VALIDATION_FAILED', '시작이 끝보다 늦으면 안 된다');
select throws_ok($$ select public.admin_stats(current_date - 400, current_date) $$, 'P0001', 'VALIDATION_FAILED', '기간은 1년까지');

create temp table s as select public.admin_stats(current_date - 2, current_date + 1) as j;
grant select on s to authenticated;

select is(jsonb_array_length((select j -> 'days' from s)), 4, '기간의 날마다 한 줄');
select tests.as_postgres();
select is(((select j from s) -> 'totals' ->> 'members')::int,
  (select count(*)::int from public.profiles p where not exists (select 1 from public.admins a where a.profile_id = p.id)),
  '관리자 계정은 회원으로 세지 않는다');
select is(((select j from s) -> 'totals' ->> 'jobsPosted')::int,
  (select sum((d ->> 'jobs')::int)::int from s, jsonb_array_elements(s.j -> 'days') d),
  '공고 합계는 날짜별 합과 같다');
select is(((select j from s) -> 'totals' ->> 'membersGained')::int,
  (select sum((d ->> 'creators')::int + (d ->> 'companies')::int + (d ->> 'managers')::int)::int from s, jsonb_array_elements(s.j -> 'days') d),
  '가입 합계는 날짜별 합과 같다');
select ok(((select j from s) -> 'operations') ? 'openChatRooms', '운영 숫자가 있다');
select ok(((select j from s) -> 'topJobs') is not null, '공고 성과 목록이 있다');
select ok(((select j from s) -> 'funnel') ? 'firstActivation', '전환 흐름에 활동 시작 단계가 있다');

select * from finish();
