-- 크리에이터 프로필 저장 RPC: 한 번에 쓰고, 실패하면 아무것도 바뀌지 않는다
begin;
select plan(13);
select tests.create_fixtures();

create temp table ids as select
  (select id from public.social_accounts where creator_id = tests.uid('creator_a')) as account_id,
  tests.uid('pf_a_public') as portfolio_id;
grant select on ids to authenticated;

select tests.authenticate_as('creator_a');

-- SNS 계정: 있던 것 고치고 새 것 만들기
create temp table map1 as select public.save_social_accounts(jsonb_build_array(
  jsonb_build_object('id', (select account_id from ids), 'platform', 'tiktok', 'url', 'https://www.tiktok.com/@creator_a', 'label', 'Main'),
  jsonb_build_object('id', 'new-1', 'platform', 'instagram', 'url', 'https://www.instagram.com/creator_a')
)) as m;
grant select on map1 to authenticated;
select ok((select m ? 'new-1' from map1), '새 계정의 임시 id → 새 id');
select is((select count(*)::int from public.social_accounts where creator_id = tests.uid('creator_a')), 2, '계정 2개');
select is((select string_agg(p::text, ',' order by p::text) from public.creator_profiles c, unnest(c.platforms) as p
           where c.profile_id = tests.uid('creator_a')), 'instagram,tiktok', '찾기용 플랫폼도 함께 바뀜');

-- 하나라도 잘못되면 아무것도 바뀌지 않는다
select throws_ok($$ select public.save_social_accounts(jsonb_build_array(
  jsonb_build_object('id', (select account_id from ids), 'platform', 'tiktok', 'url', 'https://www.tiktok.com/@changed'),
  jsonb_build_object('id', 'new-2', 'platform', 'myspace', 'url', 'https://myspace.com/x'))) $$, '22P02', null, '잘못된 플랫폼 → 실패');
select is((select url from public.social_accounts where id = (select account_id from ids)), 'https://www.tiktok.com/@creator_a',
  '실패하면 앞의 고침도 되돌린다');

-- 경험 + 연결 계정
create temp table map2 as select public.save_creator_experiences(jsonb_build_array(jsonb_build_object(
  'id', 'new-e', 'company_name', 'Glow', 'start_month', '2026-01-01', 'is_current', true,
  'social_account_ids', jsonb_build_array((select account_id from ids))))) as m;
grant select on map2 to authenticated;
select is((select count(*)::int from public.experience_social_accounts where experience_id = (select (m ->> 'new-e')::uuid from map2)), 1,
  '경험에 계정 연결');
select lives_ok($$ select public.save_creator_experiences(jsonb_build_array(jsonb_build_object(
  'id', (select m ->> 'new-e' from map2), 'company_name', 'Glow Lab', 'start_month', '2026-01-01', 'is_current', true,
  'social_account_ids', '[]'::jsonb))) $$, '경험 고치기');
select is((select company_name || '/' || (select count(*) from public.experience_social_accounts where experience_id = e.id)
           from public.creator_experiences e where e.id = (select (m ->> 'new-e')::uuid from map2)), 'Glow Lab/0', '고친 이름, 연결 비움');

-- 포트폴리오: 제목만 바꾸면 그대로, 주소를 바꾸면 새 항목
select is(public.save_portfolio_items(jsonb_build_array(jsonb_build_object(
  'id', (select portfolio_id from ids), 'external_url', 'https://www.tiktok.com/@a/video/1', 'title', 'Renamed', 'platform', 'tiktok'))),
  '{}'::jsonb, '제목만 바꾸면 새 id 없음');
select is((select title from public.portfolio_items where id = (select portfolio_id from ids)), 'Renamed', '제목 바뀜');
select ok((public.save_portfolio_items(jsonb_build_array(jsonb_build_object(
  'id', (select portfolio_id from ids), 'external_url', 'https://www.tiktok.com/@a/video/9', 'title', 'New link', 'platform', 'tiktok')))
  ? (select portfolio_id from ids)::text), '주소를 바꾸면 새 항목으로');

-- 기본 정보
select lives_ok($$ select public.save_creator_basic_info(
  '{"headline": "UGC creator", "face_visibility": "yes", "categories": ["beauty"], "handle": "creator_a"}',
  '{"display_name": "Creator A", "country": "KR", "languages": ["ko", "en"]}') $$, '기본 정보 저장');

-- 다른 크리에이터의 저장은 내 행을 건드리지 않는다
select tests.authenticate_as('creator_b');
select public.save_social_accounts('[]');
select tests.as_postgres();
select is((select count(*)::int from public.social_accounts where creator_id = tests.uid('creator_a')), 2,
  '다른 크리에이터가 빈 목록으로 저장해도 내 계정은 그대로');

select * from finish();
rollback;
