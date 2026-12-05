-- 공고 · 브랜드 권한
begin;
select plan(14);
select tests.create_fixtures();

-- 미인증 브랜드: 동시 open 3개까지. org_u 는 job_canvas 1개가 이미 open
insert into public.jobs (id, org_id, posted_by, title, job_type, brief, headcount, pay_type, pay_amount, currency,
                         platforms, video_length_sec, video_count, is_rolling, usage_rights)
select tests.uid('draft_u_' || n), tests.uid('org_u'), tests.uid('owner_u'), 'Draft ' || n, 'single_ugc', 'Brief', 1,
       'fixed', 1000, 'USD', array['tiktok']::public.platform[], 30, 1, true, 'organic'
from generate_series(1, 3) as n;

select tests.authenticate_as('owner_u');
select lives_ok($$ select public.publish_job(tests.uid('draft_u_1')) $$, '미인증 브랜드 2번째 공고 게시');
select lives_ok($$ select public.publish_job(tests.uid('draft_u_2')) $$, '미인증 브랜드 3번째 공고 게시');
select throws_ok($$ select public.publish_job(tests.uid('draft_u_3')) $$, 'P0001', 'ORG_POST_LIMIT',
  '미인증 브랜드 4번째 공고 open → ORG_POST_LIMIT');

-- 인증 브랜드는 제한 없음
select tests.as_postgres();
insert into public.jobs (id, org_id, posted_by, title, job_type, brief, headcount, pay_type, pay_amount, currency,
                         platforms, video_length_sec, video_count, is_rolling, usage_rights)
select tests.uid('draft_v_' || n), tests.uid('org_v'), tests.uid('owner_v'), 'Draft ' || n, 'single_ugc', 'Brief', 1,
       'fixed', 1000, 'USD', array['tiktok']::public.platform[], 30, 1, true, 'organic'
from generate_series(1, 4) as n;
select tests.authenticate_as('owner_v');
select lives_ok($$ select public.publish_job(tests.uid('draft_v_' || n)) from generate_series(1, 4) as n $$,
  '인증 브랜드는 4개 넘게 게시 가능');

-- 필수 항목이 빠진 초안은 게시 불가
select tests.as_postgres();
insert into public.jobs (id, org_id, posted_by, title) values (tests.uid('empty_v'), tests.uid('org_v'), tests.uid('owner_v'), 'Only title');
select tests.authenticate_as('owner_v');
select throws_ok($$ select public.publish_job(tests.uid('empty_v')) $$, 'P0001', 'VALIDATION_FAILED', '필수 항목 없는 초안 게시 → 실패');

-- 연결 요청 중(requested) 매니저는 그 브랜드로 공고 작성 불가
select tests.authenticate_as('manager_req');
select throws_ok(
  $$ insert into public.jobs (org_id, posted_by, title) values (tests.uid('org_u'), tests.uid('manager_req'), 'Sneaky') $$,
  '42501', null, '연결 요청 중 매니저가 그 브랜드로 공고 작성 → 실패'
);
select is_empty($$ select 1 from public.jobs where status = 'draft' $$, '연결 요청 중 매니저는 그 브랜드 초안을 볼 수 없다');

-- owner 가 수락하면 작성 가능
select tests.authenticate_as('owner_u');
select lives_ok($$ select public.accept_member(tests.uid('org_u'), tests.uid('manager_req')) $$, 'owner 가 연결 요청 수락');
select tests.authenticate_as('manager_req');
select lives_ok(
  $$ insert into public.jobs (org_id, posted_by, title) values (tests.uid('org_u'), tests.uid('manager_req'), 'Now allowed') $$,
  '수락된 매니저는 공고 작성 가능'
);

-- 게시 상태는 직접 바꿀 수 없다 (컬럼 권한)
select throws_ok($$ update public.jobs set status = 'open' where id = tests.uid('draft_u_3') $$, '42501', null,
  'status 컬럼 직접 수정 → 권한 없음');

-- 비로그인: open 공고는 보이고 초안은 안 보인다
select tests.as_anon();
select ok(exists (select 1 from public.jobs where id = tests.uid('job_canvas')), '비로그인도 open 공고를 본다');
select is_empty($$ select 1 from public.jobs where status = 'draft' $$, '비로그인은 초안을 볼 수 없다');

-- 크리에이터는 자동 불합격 조건(knockout)을 읽을 수 없다
select tests.authenticate_as('creator_a');
select throws_ok($$ select knockout from public.job_questions $$, '42501', null, '크리에이터는 knockout 컬럼 조회 불가');

-- 지원자가 생기면 기존 질문은 잠긴다
select tests.as_postgres();
select tests.apply_canvas_as_creator_a();
select tests.authenticate_as('owner_u');
select throws_ok($$ update public.job_questions set label = 'Changed' where id = tests.uid('q_dedicated') $$, 'P0001', 'CONFLICT',
  '지원자가 생긴 뒤 기존 질문 수정 → 실패');

select * from finish();
rollback;
