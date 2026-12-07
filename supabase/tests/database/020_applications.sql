-- 지원 · 샘플 · 팀 메모 · 상태 전이 · 재지원
begin;
select plan(33);
select tests.create_fixtures();

-- 지원하면 지원서 + 샘플 + 답변 + 브랜드 알림이 한 번에 생긴다 (채팅방은 열리지 않는다, ADR-0020)
create temp table app as select tests.apply_canvas_as_creator_a() as id;
grant select on app to authenticated, anon;

select is((select status::text from public.applications where id = (select id from app)), 'applied', '지원 상태 applied');
select is((select count(*)::int from public.application_samples where application_id = (select id from app)), 1, '샘플 링크 저장');
select is((select count(*)::int from public.conversations where org_id = tests.uid('org_u') and creator_id = tests.uid('creator_a')),
  0, '지원해도 채팅방이 열리지 않는다');
select is((select count(*)::int from public.messages where application_id = (select id from app) and kind = 'system'), 0, '방이 없으면 지원 카드도 없다');
select is((select count(*)::int from public.notifications where user_id = tests.uid('owner_u') and type = 'application.received'), 1,
  '공고 담당자에게 알림');

-- 남의 샘플 링크는 0건
select tests.authenticate_as('creator_b');
select is_empty($$ select 1 from public.application_samples $$, '다른 크리에이터가 남의 샘플 조회 → 0건');
select is_empty($$ select 1 from public.applications $$, '다른 크리에이터는 남의 지원서를 볼 수 없다');
select tests.authenticate_as('owner_x');
select is_empty($$ select 1 from public.application_samples $$, '상관없는 브랜드가 샘플 조회 → 0건');
select tests.authenticate_as('owner_v');
select is_empty($$ select 1 from public.application_samples $$, '인증 브랜드라도 자기 공고가 아니면 샘플 0건');

-- 그 공고 브랜드는 본다
select tests.authenticate_as('owner_u');
select is((select count(*)::int from public.application_samples), 1, '공고 브랜드는 샘플을 본다');

-- 팀 내부 메모: 브랜드 멤버만
select lives_ok($$ insert into public.application_notes (application_id, author_id, body)
                   values ((select id from app), tests.uid('owner_u'), 'Strong portfolio') $$, '브랜드 멤버가 팀 메모 작성');
select tests.authenticate_as('creator_a');
select is_empty($$ select 1 from public.application_notes $$, '크리에이터가 팀 내부 메모 조회 → 0건 (본인 지원서라도)');
select throws_ok($$ insert into public.application_notes (application_id, author_id, body)
                    values ((select id from app), tests.uid('creator_a'), 'hi') $$, '42501', null, '크리에이터는 팀 메모 작성 불가');

-- 지원서는 RPC 로만 바꾼다
select throws_ok($$ update public.applications set status = 'selected' where id = (select id from app) $$, '42501', null,
  '크리에이터가 지원 상태 직접 수정 → 권한 없음');

-- 중복 지원 불가
select throws_ok($$ select public.apply_to_job(tests.uid('job_canvas'), '{}', array['https://drive.google.com/file/d/x/view'],
                    jsonb_build_array(jsonb_build_object('questionId', tests.uid('q_dedicated'), 'value', true))) $$,
  'P0001', 'CONFLICT', '진행 중 지원이 있으면 CONFLICT');

-- 허용되지 않은 전이
select tests.authenticate_as('owner_u');
select throws_ok($$ select public.change_application_status((select id from app), 'withdrawn') $$, 'P0001', 'INVALID_TRANSITION',
  '브랜드가 withdrawn 으로 변경 → INVALID_TRANSITION');
select throws_ok($$ select public.change_application_status((select id from app), 'rejected', 'chose_other') $$, '22P02', null,
  '삭제된 불합격 사유(chose_other)는 받지 않는다');
select lives_ok($$ select public.change_application_status((select id from app), 'rejected', 'not_matching') $$, '불합격 처리');
select ok((select delete_after is not null from public.application_samples where application_id = (select id from app)),
  '불합격하면 샘플 링크 삭제 예정일이 잡힌다');

-- 불합격된 공고는 재지원 불가
select tests.authenticate_as('creator_a');
select throws_ok($$ select public.apply_to_job(tests.uid('job_canvas'), '{}', array['https://drive.google.com/file/d/x/view'],
                    jsonb_build_array(jsonb_build_object('questionId', tests.uid('q_dedicated'), 'value', true))) $$,
  'P0001', 'CONFLICT', '불합격된 공고에 재지원 → CONFLICT');

-- 취소한 공고는 재지원 가능
select tests.authenticate_as('creator_b');
create temp table app_b as select public.apply_to_job(tests.uid('job_single'), '{}', '{}', '[]') as id;
select public.withdraw_application((select id from app_b));
select lives_ok($$ select public.apply_to_job(tests.uid('job_single'), '{}', '{}', '[]') $$, '취소 뒤 재지원 가능');
select tests.as_postgres();
select is((select count(*)::int from public.conversations where creator_id = tests.uid('creator_b')), 0, '재지원해도 채팅방은 열리지 않는다');

-- 이미 열린 방이 있으면 지원 카드(시스템 메시지)가 그 방에 들어간다
insert into public.conversations (org_id, creator_id, origin, status)
select org_id, tests.uid('creator_b'), 'direct_request', 'active' from public.jobs where id = tests.uid('job_single');
select tests.authenticate_as('creator_b');
select public.withdraw_application((select id from public.applications where creator_id = tests.uid('creator_b') and status = 'applied' limit 1));
select lives_ok($$ select public.apply_to_job(tests.uid('job_single'), '{}', '{}', '[]') $$, '방이 있는 브랜드에 다시 지원');
select tests.as_postgres();
select ok(exists (
  select 1 from public.messages m join public.conversations c on c.id = m.conversation_id
  where c.creator_id = tests.uid('creator_b') and m.kind = 'system' and m.application_id is not null
), '이미 열린 방에는 지원 카드가 들어간다');

-- 브랜드 의견: 방이 없어도 보내고, 지원자 본인과 그 브랜드만 본다. 메일은 같은 지원에 하루 1통, 의견을 받으면 지원 취소 불가
select tests.authenticate_as('creator_a');
create temp table app_fb as select public.apply_to_job(tests.uid('job_single'), '{}', '{}', '[]') as id;
grant select on app_fb to authenticated, anon;
select tests.authenticate_as('owner_v');
select lives_ok($$ select public.send_application_feedback((select id from app_fb), 'Could you try a shorter hook?') $$,
  '채팅방이 없어도 브랜드 의견을 보낸다');
select lives_ok($$ select public.send_application_feedback((select id from app_fb), 'One more note') $$, '의견을 한 번 더 보낸다');
select throws_ok($$ insert into public.application_feedback (application_id, author_id, body)
                    values ((select id from app_fb), tests.uid('owner_v'), 'direct') $$, '42501', null, '의견 직접 쓰기 → 권한 없음');
select tests.authenticate_as('creator_a');
select is((select count(*)::int from public.application_feedback), 2, '지원자 본인은 받은 의견을 본다');
select throws_ok($$ select public.withdraw_application((select id from app_fb)) $$, 'P0001', 'INVALID_TRANSITION',
  '의견을 받은 지원은 취소할 수 없다');
select tests.authenticate_as('creator_b');
select is_empty($$ select 1 from public.application_feedback $$, '다른 크리에이터는 남의 의견 0건');
select tests.authenticate_as('owner_x');
select is_empty($$ select 1 from public.application_feedback $$, '상관없는 브랜드는 의견 0건');
select tests.as_postgres();
select is((select count(*)::int from public.notifications
  where user_id = tests.uid('creator_a') and type = 'application.feedback_received'), 2, '의견마다 서비스 안 알림');
select is((select count(*)::int from public.notification_outbox
  where user_id = tests.uid('creator_a') and type = 'application.feedback_received'), 1, '메일은 같은 지원에 하루 1통');

select * from finish();
rollback;
