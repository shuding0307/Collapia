-- 채팅 요청 · 메시지 · 차단 · 제안 · 프로필 열람 범위
begin;
select plan(25);
select tests.create_fixtures();

-- 프로필 채팅 요청은 인증 브랜드만
select tests.authenticate_as('owner_u');
select throws_ok($$ select public.send_chat_request(tests.uid('org_u'), tests.uid('creator_b'), 'Hi') $$, 'P0001', 'ORG_NOT_VERIFIED',
  '미인증 브랜드의 채팅 요청 → ORG_NOT_VERIFIED');

select tests.authenticate_as('owner_v');
create temp table conv as select (public.send_chat_request(tests.uid('org_v'), tests.uid('creator_b'), 'Hello creator') ->> 'conversationId')::uuid as id;
grant select on conv to authenticated, anon;
select is((select status::text from public.conversations where id = (select id from conv)), 'pending', '요청 → pending');
select throws_ok($$ select public.send_message((select id from conv), 'one more') $$, 'P0001', 'FORBIDDEN',
  'pending 방에서 회사 추가 메시지 → 실패');
select throws_ok($$ select public.send_chat_request(tests.uid('org_v'), tests.uid('creator_b'), 'Again') $$, 'P0001', 'CONFLICT',
  '대기 중 요청이 있으면 CONFLICT');

select tests.authenticate_as('manager_v');
select is((select count(*)::int from public.messages where conversation_id = (select id from conv)), 1, '같은 브랜드 매니저도 방을 본다');
select tests.authenticate_as('owner_x');
select is_empty($$ select 1 from public.conversations $$, '다른 브랜드는 대화방을 볼 수 없다');
select is_empty($$ select 1 from public.messages $$, '다른 브랜드는 메시지를 볼 수 없다');
select tests.authenticate_as('creator_a');
select is_empty($$ select 1 from public.messages $$, '다른 크리에이터는 메시지를 볼 수 없다');

-- 크리에이터가 수락하면 대화 가능
select tests.authenticate_as('creator_b');
select is((select count(*)::int from public.messages where conversation_id = (select id from conv)), 1, '크리에이터는 첫 메시지를 본다');
select lives_ok($$ select public.respond_to_chat_request((select id from conv), true) $$, '크리에이터 수락');
select tests.as_postgres();
select is((select link from public.notifications where user_id = tests.uid('creator_b') and type = 'chat_request.received'),
  '/messages/' || (select id from conv), '받은 채팅 요청 알림은 채팅 경로로');
select is((select link from public.notifications where user_id = tests.uid('owner_v') and type = 'chat_request.accepted'),
  '/messages/' || (select id from conv), '수락 알림도 채팅 경로로');
select tests.authenticate_as('owner_v');
select lives_ok($$ select public.send_message((select id from conv), 'Thanks!') $$, '수락 뒤 회사 메시지 가능');
select is((public.send_chat_request(tests.uid('org_v'), tests.uid('creator_b'), 'Again') ->> 'existing'), 'true',
  '이미 active 방이 있으면 새 요청 없이 그 방을 알려준다');
select throws_ok($$ insert into public.messages (conversation_id, sender_id, body) values ((select id from conv), tests.uid('owner_v'), 'direct') $$,
  '42501', null, '메시지 직접 insert → 권한 없음 (RPC 전용)');

-- 차단: 크리에이터가 막으면 회사는 보낼 수 없고, 해제도 크리에이터만
select tests.authenticate_as('creator_b');
select lives_ok($$ select public.block_conversation((select id from conv)) $$, '크리에이터가 차단');
select tests.authenticate_as('owner_v');
select throws_ok($$ select public.send_message((select id from conv), 'blocked?') $$, 'P0001', 'FORBIDDEN', '차단된 방에 메시지 → 실패');
select throws_ok($$ select public.unblock_conversation((select id from conv)) $$, 'P0001', 'FORBIDDEN', '차단 해제는 차단한 쪽만');

-- 제안은 인증 브랜드만
select tests.authenticate_as('owner_u');
select throws_ok($$ select public.send_offer(tests.uid('job_canvas'), tests.uid('creator_b'), 'Join us') $$, 'P0001', 'ORG_NOT_VERIFIED',
  '미인증 브랜드의 제안 → ORG_NOT_VERIFIED');

-- 프로필 열람 범위 (policy/crawling.md)
select tests.authenticate_as('creator_b');
select is_empty($$ select 1 from public.social_accounts where creator_id = tests.uid('creator_a') $$, '다른 크리에이터는 SNS 계정을 볼 수 없다');
select tests.authenticate_as('owner_x');
select is_empty($$ select 1 from public.portfolio_items where creator_id = tests.uid('creator_a') $$, '미인증 브랜드는 포트폴리오를 볼 수 없다');
select tests.authenticate_as('owner_v');
select lives_ok($$ select public.open_creator_profile('creator_a') $$, '프로필을 열면 (열람 한도에 센다)');
select is((select count(*)::int from public.portfolio_items where creator_id = tests.uid('creator_a')), 1,
  '인증 브랜드는 공개 포트폴리오만 본다 (비공개 제외)');

-- 지원하면 그 브랜드는 인증 여부와 상관없이 전체를 본다
select tests.as_postgres();
select tests.apply_canvas_as_creator_a();
select tests.authenticate_as('owner_u');
select is((select count(*)::int from public.social_accounts where creator_id = tests.uid('creator_a')), 1,
  '지원받은 미인증 브랜드는 지원자의 SNS 계정을 본다');

-- 계정 유형은 바꿀 수 없다
select tests.authenticate_as('creator_b');
select throws_ok($$ update public.profiles set account_type = 'company' where id = tests.uid('creator_b') $$, '42501', null,
  'account_type 직접 수정 → 권한 없음');

select * from finish();
rollback;
