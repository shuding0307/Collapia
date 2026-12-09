-- 크리에이터 찾기 (search_creators): 인증된 회사·매니저만, 공개·활성 크리에이터의 기본 정보만, 필터, 페이지, 하루 50페이지 한도
begin;
select plan(15);
select tests.create_fixtures();

-- 로컬 시드의 크리에이터가 섞이지 않게 이 테스트의 크리에이터만 남긴다
delete from public.creator_profiles where profile_id not in (tests.uid('creator_a'), tests.uid('creator_b'));

update public.profiles set country = 'KR', languages = '{ko,en}' where id = tests.uid('creator_a');
update public.profiles set country = 'US', languages = '{en}' where id = tests.uid('creator_b');
update public.creator_profiles set categories = '{beauty}', face_visibility = 'yes', headline = '뷰티 숏폼 100%_리뷰' where profile_id = tests.uid('creator_a');
update public.creator_profiles set categories = '{game}', face_visibility = 'no', headline = 'Game clips' where profile_id = tests.uid('creator_b');

select tests.authenticate_as('creator_a');
select throws_ok($$ select * from public.search_creators() $$, 'P0001', 'ORG_NOT_VERIFIED', '크리에이터는 못 쓴다');
select tests.authenticate_as('owner_u');
select throws_ok($$ select * from public.search_creators() $$, 'P0001', 'ORG_NOT_VERIFIED', '미인증 브랜드는 못 쓴다');
select tests.as_anon();
select throws_ok($$ select * from public.search_creators() $$, '42501', null, '익명은 실행 권한이 없다');

select tests.authenticate_as('manager_v');
select is((select count(*)::int from public.search_creators()), 2, '인증된 브랜드 멤버는 전체를 본다');
select is((select count(*)::int from public.search_creators(p_categories => '{beauty}')), 1, '카테고리 필터');
select is((select handle from public.search_creators(p_country => 'US')), 'creator_b', '국가 필터');
select is((select count(*)::int from public.search_creators(p_language => 'ko')), 1, '언어 필터');
select is((select handle from public.search_creators(p_face => 'no')), 'creator_b', '얼굴 노출 필터');
select is((select count(*)::int from public.search_creators(p_platforms => '{tiktok}')), 1, '플랫폼 필터는 등록한 SNS 계정 기준');
select is((select count(*)::int from public.search_creators(p_q => '100%_리뷰')), 1, '검색어의 % _ 는 글자 그대로');
select is(public.count_creators(p_country => 'KR'), 1::bigint, '숫자만 세는 함수도 같은 기준');

-- 비공개·정지된 크리에이터는 안 나온다
select tests.as_postgres();
update public.creator_profiles set is_public = false where profile_id = tests.uid('creator_a');
update public.profiles set status = 'suspended' where id = tests.uid('creator_b');
select tests.authenticate_as('manager_v');
select is((select count(*)::int from public.search_creators()), 0, '비공개·정지는 제외');
select is((select page from public.search_creators(p_page => 9) limit 1), null, '결과가 없으면 행이 없다');

-- 하루 50페이지
select tests.as_postgres();
insert into public.creator_search_log (viewer_id) select tests.uid('manager_v') from generate_series(1, 50);
select tests.authenticate_as('manager_v');
select throws_ok($$ select * from public.search_creators() $$, 'P0001', 'RATE_LIMITED', '하루 50페이지를 넘으면 막는다');
select is(public.count_creators(), 0::bigint, '숫자만 세는 건 한도에 안 센다');

select * from finish();
rollback;
