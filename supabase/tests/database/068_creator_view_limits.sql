-- 크리에이터 프로필 열람 한도 (open_creator_profile): 열어야 전체 정보가 읽히고, 같은 날 재열람은 안 세고, 하루 100명 · 1분 20명을 넘으면 막고, 관계가 있으면 세지 않는다
begin;
select plan(14);
select tests.create_fixtures();

-- 한도를 시험할 크리에이터 120명
do $$
declare
  n integer;
begin
  for n in 1..120 loop
    perform tests.create_user('bulk' || n);
    update public.profiles set account_type = 'creator', display_name = 'Bulk', country = 'KR', onboarded_at = now() where id = tests.uid('bulk' || n);
    insert into public.creator_profiles (profile_id, handle) values (tests.uid('bulk' || n), 'bulk' || n);
  end loop;
end $$;

select tests.authenticate_as('owner_v');
select is((select count(*)::int from public.social_accounts where creator_id = tests.uid('creator_a')), 0, '열기 전에는 전체 정보(계정 링크)가 안 읽힌다');
select is(public.open_creator_profile('creator_a'), 'ok', '열면 ok');
select is((select count(*)::int from public.social_accounts where creator_id = tests.uid('creator_a')), 1, '열면 전체 정보가 읽힌다');
select lives_ok($$ select public.open_creator_profile('creator_a') $$, '같은 날 다시 열기');
select tests.as_postgres();
select is((select count(*)::int from public.creator_profile_views where viewer_id = tests.uid('owner_v')), 1, '같은 날 다시 열어도 1번만 센다');

-- 인증 안 된 회사는 열어도 전체 정보가 안 읽힌다 (세지도 않는다)
select tests.authenticate_as('owner_u');
select is(public.open_creator_profile('creator_a'), 'ok', '인증 안 된 회사는 ok 를 받아도');
select is((select count(*)::int from public.social_accounts where creator_id = tests.uid('creator_a')), 0, '전체 정보는 안 읽힌다');
select tests.as_postgres();
select is((select count(*)::int from public.creator_profile_views where viewer_id = tests.uid('owner_u')), 0, '기록도 없다');

-- 1분에 20명: 이미 1명 열었으니 19명 더 열고, 21번째부터 막힌다
select tests.authenticate_as('owner_v');
do $$
declare
  n integer;
begin
  for n in 1..19 loop
    perform public.open_creator_profile('bulk' || n);
  end loop;
end $$;
select is(public.open_creator_profile('bulk20'), 'limited', '1분에 20명을 넘으면 막는다');
select tests.as_postgres();
select is((select count(*)::int from public.creator_profile_views where viewer_id = tests.uid('owner_v')), 20, '막힌 시도는 기록하지 않는다');
select tests.authenticate_as('owner_v');
select is((select count(*)::int from public.social_accounts where creator_id = (select profile_id from public.creator_profiles where handle = 'bulk20')), 0, '막히면 전체 정보가 안 읽힌다');
select is(public.open_creator_profile('creator_a'), 'ok', '이미 연 크리에이터는 계속 ok');

-- 하루 100명: 시간을 1분 넘게 지난 것으로 돌리고 99명까지 채운 뒤 막힌다
select tests.as_postgres();
update public.creator_profile_views set first_viewed_at = now() - interval '1 hour';
insert into public.creator_profile_views (viewer_id, creator_id, viewed_on, first_viewed_at)
select tests.uid('owner_v'), tests.uid('bulk' || n), (now() at time zone 'Asia/Seoul')::date, now() - interval '1 hour' from generate_series(21, 100) n;
select tests.authenticate_as('owner_v');
select is(public.open_creator_profile('bulk101'), 'limited', '하루 100명을 넘으면 막는다');

-- 관계가 있으면 세지 않는다: creator_a 가 owner_x 의 브랜드가 아닌 org_u 공고에 지원 → owner_u 는 한도와 상관없이 읽는다
select tests.as_postgres();
create temp table app as select tests.apply_canvas_as_creator_a() as id;
select tests.authenticate_as('owner_u');
select is((select count(*)::int from public.social_accounts where creator_id = tests.uid('creator_a')), 1, '지원한 크리에이터는 열람 기록 없이도 읽힌다');

select * from finish();
