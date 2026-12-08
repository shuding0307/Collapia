-- 공개 후기 읽기 함수 (list_org_reviews · list_creator_reviews · org_review_stats)
begin;
select plan(10);
select tests.create_fixtures();

-- creator_a → 단건 공고(org_v) 지원 → 선정 → 조건 동의 → 활동 중
select tests.authenticate_as('creator_a');
create temp table app_a as select public.apply_to_job(tests.uid('job_single'), '{}', '{}', '[]', 'Hi') as id;
grant select on app_a to authenticated, anon;
select tests.authenticate_as('owner_v');
select public.save_brand_identity(tests.uid('org_v'), 'individual', 'Owner V', '010-0000-0000');
select public.change_application_status((select id from app_a), 'selected');
select tests.authenticate_as('creator_a');
select public.accept_agreement((select a.id from public.collaboration_agreements a
  join public.collaborations c on c.id = a.collaboration_id where c.application_id = (select id from app_a)));

-- 한쪽만 쓰면 공개 전이라 어디에도 안 나온다
select public.submit_review((select id from app_a), 5::smallint, 'Great brand', 'received');
select tests.authenticate_as('creator_b');
select is_empty($$ select 1 from public.list_org_reviews(tests.uid('org_v')) $$, '한쪽만 쓴 후기는 브랜드 페이지에 없다');

-- 양쪽 다 쓰면 공개
select tests.authenticate_as('owner_v');
select public.submit_review((select id from app_a), 4::smallint, 'Reliable creator', null);

select tests.authenticate_as('creator_b');
select is((select creator_name || '/' || job_title || '/' || rating || '/' || body from public.list_org_reviews(tests.uid('org_v'))),
  'Test/Single job/5/Great brand', '로그인한 누구나 브랜드 후기를 크리에이터 이름·공고 이름과 함께 본다');
select is((select review_count || '/' || average from public.org_review_stats(array[tests.uid('org_v')])), '1/5.0',
  '브랜드별 후기 수·평균');
select tests.as_anon();
select throws_ok($$ select 1 from public.list_creator_reviews(tests.uid('creator_a')) $$, '42501', null,
  '비로그인은 함수를 직접 부를 수 없다 (브랜드 후기는 서버가 대신 읽는다)');

select tests.authenticate_as('creator_b');
select is_empty($$ select 1 from public.list_creator_reviews(tests.uid('creator_a')) $$, '다른 크리에이터는 못 본다');
select tests.authenticate_as('owner_x');
select is_empty($$ select 1 from public.list_creator_reviews(tests.uid('creator_a')) $$, '미인증 브랜드는 못 본다');
select tests.authenticate_as('owner_v');
select is((select brand_name || '/' || job_title || '/' || rating from public.list_creator_reviews(tests.uid('creator_a'))),
  'Verified Brand/Single job/4', '인증 브랜드는 크리에이터 후기를 본다');
select tests.authenticate_as('creator_a');
select is((select count(*)::int from public.list_creator_reviews(tests.uid('creator_a'))), 1, '본인은 자기 후기를 본다');

-- 숨긴 후기는 나오지 않는다
select tests.as_postgres();
update public.reviews set hidden_at = now() where direction = 'creator_to_brand';
select tests.authenticate_as('creator_b');
select is_empty($$ select 1 from public.list_org_reviews(tests.uid('org_v')) $$, '숨긴 후기는 브랜드 페이지에 없다');
select is_empty($$ select 1 from public.org_review_stats(array[tests.uid('org_v')]) $$, '숨긴 후기는 수에도 안 들어간다');

select * from finish();
rollback;
