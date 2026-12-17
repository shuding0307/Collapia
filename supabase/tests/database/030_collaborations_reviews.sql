-- 협업 · 웜업 · 인증 사진 · 활동 시작 · 후기
begin;
select plan(23);
select tests.create_fixtures();

create temp table app as select tests.apply_canvas_as_creator_a() as id;
grant select on app to authenticated, anon;

-- 캔버스 UGC 선정 → 장기 협업 (플랫폼별 활동 계정 단계 + 공고 웜업 단계 복사). 조건 확인은 040 에서 자세히
select tests.authenticate_as('owner_u');
select public.save_brand_identity(tests.uid('org_u'), 'individual', 'Unverified Brand', '010-0000-0000');
select lives_ok($$ select public.change_application_status((select id from app), 'selected') $$, '선정');
select tests.as_postgres();
create temp table collab as select id from public.collaborations where application_id = (select id from app);
grant select on collab to authenticated, anon;
select tests.authenticate_as('creator_a');
select is(public.accept_agreement(
            (select id from public.collaboration_agreements where collaboration_id = (select id from collab)))::text,
  'warmup', '조건에 동의하면 장기 협업이 warmup 으로');
select tests.as_postgres();
select is((select count(*)::int from public.collaboration_steps where collaboration_id = (select id from collab)), 2,
  '활동 계정 1 + 웜업 1 단계');

-- 미승인 단계가 있으면 활동 시작 불가
select tests.authenticate_as('owner_u');
select throws_ok($$ select public.activate_collaboration((select id from collab)) $$, 'P0001', 'INVALID_TRANSITION',
  '웜업 미승인 단계가 있는데 활동 시작 → 실패');

-- 웜업 인증 사진: 그 크리에이터와 그 브랜드만
select tests.as_postgres();
insert into storage.objects (bucket_id, name)
values ('warmup-proofs', (select id from collab) || '/' || gen_random_uuid() || '.jpg');
select tests.authenticate_as('owner_x');
select is_empty($$ select 1 from storage.objects where bucket_id = 'warmup-proofs' $$, '다른 브랜드가 웜업 인증 사진 조회 → 0건');
select tests.authenticate_as('owner_v');
select is_empty($$ select 1 from storage.objects where bucket_id = 'warmup-proofs' $$, '인증 브랜드라도 남의 협업 사진은 0건');
select tests.authenticate_as('creator_b');
select is_empty($$ select 1 from storage.objects where bucket_id = 'warmup-proofs' $$, '다른 크리에이터도 0건');
select tests.authenticate_as('creator_a');
select is((select count(*)::int from storage.objects where bucket_id = 'warmup-proofs'), 1, '본인은 자기 인증 사진을 본다');
select tests.authenticate_as('owner_u');
select is((select count(*)::int from storage.objects where bucket_id = 'warmup-proofs'), 1, '그 브랜드는 인증 사진을 본다');
select tests.authenticate_as('owner_x');
select is_empty($$ select 1 from public.collaboration_steps $$, '다른 브랜드는 협업 단계(제출물)도 볼 수 없다');

-- 제출: 켜진 제출물이 빠지면 거절
select tests.authenticate_as('creator_a');
select throws_ok($$ select public.submit_warmup_step(
                      (select id from public.collaboration_steps where kind = 'warmup' and collaboration_id = (select id from collab)),
                      null, '{}', 'note only') $$,
  'P0001', 'VALIDATION_FAILED', '인증 사진이 필요한 단계에 사진 없이 제출 → 실패');
select lives_ok($$ select public.submit_warmup_step(
                     (select id from public.collaboration_steps where kind = 'activity_account' and collaboration_id = (select id from collab)),
                     'https://www.tiktok.com/@canvas_account') $$, '활동 계정 등록');
select is(public.submit_warmup_step(
            (select id from public.collaboration_steps where kind = 'warmup' and collaboration_id = (select id from collab)),
            null, array[(select id from collab) || '/' || gen_random_uuid() || '.jpg'], 'Done 7 days')::text,
  'review', '모든 단계를 내면 회사 확인 단계로');

-- 하나만 승인한 상태로는 활동 시작 불가, 모두 승인하면 가능
select tests.authenticate_as('owner_u');
select public.review_warmup_step(
  (select id from public.collaboration_steps where kind = 'activity_account' and collaboration_id = (select id from collab)), true);
select throws_ok($$ select public.activate_collaboration((select id from collab)) $$, 'P0001', 'INVALID_TRANSITION',
  '한 단계라도 미승인이면 활동 시작 실패');
select public.review_warmup_step(
  (select id from public.collaboration_steps where kind = 'warmup' and collaboration_id = (select id from collab)), true);
select lives_ok($$ select public.activate_collaboration((select id from collab)) $$, '모두 승인 → 활동 시작');

-- 후기: 공개 전에는 작성자 본인만
select tests.authenticate_as('creator_a');
select is(public.submit_review((select id from app), 5::smallint, 'Great brand', 'received')::text, 'submitted', '크리에이터 후기 제출');
select tests.authenticate_as('owner_u');
select is_empty($$ select 1 from public.reviews $$, '공개 전 상대 후기 조회 → 0건');
select tests.as_anon();
select is_empty($$ select 1 from public.reviews $$, '공개 전 후기는 비로그인도 0건');

-- 양쪽 다 쓰면 즉시 공개
select tests.authenticate_as('owner_u');
select is(public.submit_review((select id from app), 4::smallint, 'Reliable creator')::text, 'published', '브랜드 후기 제출 → 둘 다 공개');
select tests.as_anon();
select is((select count(*)::int from public.reviews), 1, '비로그인은 크리에이터→브랜드 후기만 본다');
select tests.authenticate_as('owner_v');
select lives_ok($$ select public.open_creator_profile('creator_a') $$, '프로필을 열면 (열람 한도에 센다)');
select is((select count(*)::int from public.reviews), 2, '인증 브랜드는 브랜드→크리에이터 후기도 본다');
select throws_ok($$ select payment_received from public.reviews $$, '42501', null, '정산 여부 응답은 관리자만 (컬럼 권한 없음)');

select * from finish();
rollback;
