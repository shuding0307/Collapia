-- 신고·분쟁 접수 (submit_report)
begin;
select plan(14);
select tests.create_fixtures();

-- creator_a → 단건 공고(org_v) 지원 → 선정 (분쟁 대상 협업)
select tests.authenticate_as('creator_a');
create temp table app_a as select public.apply_to_job(tests.uid('job_single'), '{}', '{}', '[]', 'Hi') as id;
select tests.authenticate_as('owner_v');
select public.save_brand_identity(tests.uid('org_v'), 'individual', 'Owner V', '010-0000-0000');
select public.change_application_status((select id from app_a), 'selected');
select tests.as_postgres();
create temp table collab_a as select id from public.collaborations where application_id = (select id from app_a);
grant select on collab_a to authenticated;

select tests.authenticate_as('creator_a');
select lives_ok($$ select public.submit_report('job', tests.uid('job_single'), 'scam', null) $$, '공고 신고');
select throws_ok($$ insert into public.reports (reporter_id, target_type, target_id, reason) values (tests.uid('creator_a'), 'job', tests.uid('job_single'), 'scam') $$,
  '42501', null, '직접 insert 는 막힌다');
select throws_ok($$ select public.submit_report('user', tests.uid('creator_a'), 'scam', null) $$, 'P0001', 'NOT_FOUND', '자기 자신 신고 → 실패');
select throws_ok($$ select public.submit_report('job', gen_random_uuid(), 'scam', null) $$, 'P0001', 'NOT_FOUND', '없는 대상 → 실패');
select throws_ok($$ select public.submit_report('job', tests.uid('job_single'), 'other', '  ') $$, 'P0001', 'VALIDATION_FAILED',
  '기타는 설명이 필요');
select throws_ok($$ select public.submit_report('job', tests.uid('job_single'), 'unpaid', 'x') $$, 'P0001', 'VALIDATION_FAILED',
  '분쟁 사유로 공고 신고 → 실패');

-- 분쟁: 그 협업의 당사자만, 분쟁 사유와 설명이 있어야
select lives_ok($$ select public.submit_report('collaboration', (select id from collab_a), 'unpaid', '약속한 날짜가 지났어요') $$,
  '크리에이터가 분쟁 접수');
select throws_ok($$ select public.submit_report('collaboration', (select id from collab_a), 'scam', 'x') $$, 'P0001', 'VALIDATION_FAILED',
  '신고 사유로 분쟁 → 실패');
select throws_ok($$ select public.submit_report('collaboration', (select id from collab_a), 'terms_mismatch', null) $$, 'P0001', 'VALIDATION_FAILED',
  '분쟁은 설명이 필요');
select tests.authenticate_as('manager_v');
select lives_ok($$ select public.submit_report('collaboration', (select id from collab_a), 'content_misuse', '영상이 계약 밖에서 쓰였어요') $$,
  '같은 브랜드 매니저도 분쟁 접수');
select tests.authenticate_as('creator_b');
select throws_ok($$ select public.submit_report('collaboration', (select id from collab_a), 'unpaid', 'x') $$, 'P0001', 'NOT_FOUND',
  '당사자가 아니면 분쟁 접수 → 실패');

-- 대화방 신고: 참여자만
select tests.authenticate_as('owner_v');
create temp table conv as select (public.send_chat_request(tests.uid('org_v'), tests.uid('creator_b'), 'Hello') ->> 'conversationId')::uuid as id;
grant select on conv to authenticated;
select tests.authenticate_as('creator_a');
select throws_ok($$ select public.submit_report('conversation', (select id from conv), 'scam', null) $$, 'P0001', 'NOT_FOUND',
  '남의 대화방 신고 → 실패');
select tests.authenticate_as('creator_b');
select lives_ok($$ select public.submit_report('conversation', (select id from conv), 'external_contact', null) $$, '참여자는 대화방 신고');

-- 하루 10건 한도
select tests.authenticate_as('creator_b');
select throws_ok($$ select public.submit_report('job', tests.uid('job_single'), 'scam', null) from generate_series(1, 10) $$,
  'P0001', 'RATE_LIMITED', '하루 10건을 넘기면 RATE_LIMITED');

select * from finish();
rollback;
