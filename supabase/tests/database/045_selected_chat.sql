-- 선정한 크리에이터에게 채팅 걸기 (ADR-0020 길 2)
begin;
select plan(11);
select tests.create_fixtures();

-- creator_b → 미인증 브랜드(org_u) 캔버스 공고 지원 → 선정
select tests.authenticate_as('creator_b');
create temp table app_b as select public.apply_to_job(
  tests.uid('job_canvas'), '{}', array['https://drive.google.com/file/d/sample-b/view'],
  jsonb_build_array(jsonb_build_object('questionId', tests.uid('q_dedicated'), 'value', true)), 'Hi'
) as id;
select tests.authenticate_as('owner_u');
select public.save_brand_identity(tests.uid('org_u'), 'individual', 'Unverified Owner', '010-0000-0000');
select public.change_application_status((select id from app_b), 'selected');
select tests.as_postgres();
create temp table collab_b as select id from public.collaborations where application_id = (select id from app_b);
grant select on app_b, collab_b to authenticated, anon;

select is_empty($$ select 1 from public.conversations where creator_id = tests.uid('creator_b') $$, '선정만으로는 방이 열리지 않는다');

-- 당사자 브랜드의 회사·매니저만
select tests.authenticate_as('creator_b');
select throws_ok($$ select public.start_chat_with_selected((select id from collab_b), 'Hello') $$, 'P0001', 'NOT_FOUND',
  '크리에이터는 이 함수로 방을 열 수 없다');
select tests.authenticate_as('owner_x');
select throws_ok($$ select public.start_chat_with_selected((select id from collab_b), 'Hello') $$, 'P0001', 'NOT_FOUND',
  '다른 브랜드 → 실패');
select tests.authenticate_as('owner_u');
select throws_ok($$ select public.start_chat_with_selected((select id from collab_b), '   ') $$, 'P0001', 'VALIDATION_FAILED',
  '빈 메시지 → 실패');

-- 미인증 브랜드도 수락 없이 연다
create temp table conv as select public.start_chat_with_selected((select id from collab_b), ' Welcome aboard ') as id;
select tests.as_postgres();
select is((select origin::text || '/' || status::text from public.conversations where id = (select id from conv)),
  'application/active', '수락 없이 active 방');
select is((select body from public.messages where conversation_id = (select id from conv)), 'Welcome aboard',
  '첫 메시지가 앞뒤 공백 없이 저장');
select is((select sender_id from public.messages where conversation_id = (select id from conv)), tests.uid('owner_u'),
  '보낸 사람은 회사');
select is((select link from public.notifications where user_id = tests.uid('creator_b') and type = 'chat.started'),
  '/messages/' || (select id from conv), '크리에이터에게 새 채팅 알림');
grant select on conv to authenticated;

-- 이미 열린 방이 있으면 CONFLICT, 차단된 방이면 FORBIDDEN
select tests.authenticate_as('owner_u');
select throws_ok($$ select public.start_chat_with_selected((select id from collab_b), 'Again') $$, 'P0001', 'CONFLICT',
  '이미 열린 방 → CONFLICT');
select tests.as_postgres();
update public.conversations set status = 'declined', blocked_by = 'creator' where id = (select id from conv);
select tests.authenticate_as('owner_u');
select throws_ok($$ select public.start_chat_with_selected((select id from collab_b), 'Again') $$, 'P0001', 'FORBIDDEN',
  '차단된 방 → FORBIDDEN');

-- 대기 중인 프로필 요청이 있어도 선정한 사이면 바로 연다
select tests.as_postgres();
update public.conversations set status = 'pending', blocked_by = null where id = (select id from conv);
select tests.authenticate_as('owner_u');
select is(public.start_chat_with_selected((select id from collab_b), 'Open now'), (select id from conv),
  '대기 중인 방도 같은 방으로 열림');

select * from finish();
rollback;
