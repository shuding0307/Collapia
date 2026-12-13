-- 매니저 프로필 저장: 본인 행만, 매니저만, 한 번에 (이름·언어 + 소속·유형·국가·전문 분야)
begin;
select plan(7);
select tests.create_fixtures();

select tests.authenticate_as('manager_v');
select lives_ok($$ select public.save_manager_profile(
  '{"agency_name":"Bright Agency","manager_type":"agency","countries":["KR","US"],"specialties":["beauty","app"]}'::jsonb,
  '{"display_name":"Alex","languages":["ko","en"]}'::jsonb) $$, '매니저가 저장한다');
select is((select agency_name || ':' || manager_type::text from public.manager_profiles where profile_id = tests.uid('manager_v')), 'Bright Agency:agency', '소속과 유형');
select is((select countries from public.manager_profiles where profile_id = tests.uid('manager_v')), array['KR','US'], '활동 국가');
select is((select display_name || ':' || array_to_string(languages, ',') from public.profiles where id = tests.uid('manager_v')), 'Alex:ko,en', '이름과 언어');

-- 비우면 소속이 없어진다
select public.save_manager_profile('{"agency_name":"","manager_type":"individual","countries":[],"specialties":[]}'::jsonb, '{"display_name":"Alex","languages":["ko"]}'::jsonb);
select is((select agency_name from public.manager_profiles where profile_id = tests.uid('manager_v')), null, '빈 소속은 비움');

-- 다른 사람의 행은 건드리지 못하고, 매니저가 아니면 거절
select is((select display_name from public.profiles where id = tests.uid('manager_req')), 'Test', '다른 매니저는 그대로');
select tests.authenticate_as('creator_a');
select throws_ok($$ select public.save_manager_profile('{"manager_type":"individual"}'::jsonb, '{"display_name":"x","languages":[]}'::jsonb) $$, 'P0001', 'FORBIDDEN', '매니저가 아니면 못 한다');

select * from finish();
