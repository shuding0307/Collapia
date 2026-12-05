-- 지원 · 샘플 · 팀 메모 · 상태 전이 · 재지원
begin;
select plan(22);
select tests.create_fixtures();

-- 지원하면 지원서 + 샘플 + 답변 + 채팅방 + 시스템 메시지 + 브랜드 알림이 한 번에 생긴다
create temp table app as select tests.apply_canvas_as_creator_a() as id;
grant select on app to authenticated, anon;

select is((select status::text from public.applications where id = (select id from app)), 'applied', '지원 상태 applied');
select is((select count(*)::int from public.application_samples where application_id = (select id from app)), 1, '샘플 링크 저장');
select is((select count(*)::int from public.conversations where org_id = tests.uid('org_u') and creator_id = tests.uid('creator_a') and status = 'active'),
  1, '브랜드와의 채팅방이 열린다');
select is((select count(*)::int from public.messages where application_id = (select id from app) and kind = 'system'), 1, '시스템 메시지');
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

-- 취소한 공고는 재지원 가능 (같은 채팅방을 이어서 쓴다)
select tests.authenticate_as('creator_b');
create temp table app_b as select public.apply_to_job(tests.uid('job_single'), '{}', '{}', '[]') as id;
select public.withdraw_application((select id from app_b));
select lives_ok($$ select public.apply_to_job(tests.uid('job_single'), '{}', '{}', '[]') $$, '취소 뒤 재지원 가능');
select tests.as_postgres();
select is((select count(*)::int from public.conversations where creator_id = tests.uid('creator_b')), 1, '재지원해도 채팅방은 하나');

select * from finish();
rollback;
