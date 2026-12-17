-- 제안은 채팅방을 열지 않는다 (ADR-0020)
begin;
select plan(8);
select tests.create_fixtures();

-- 방이 없는 크리에이터(creator_a)에게 제안
select tests.authenticate_as('owner_v');
create temp table offer_a as select public.send_offer(tests.uid('job_single'), tests.uid('creator_a'), 'Join us') as id;
grant select on offer_a to authenticated;
select tests.as_postgres();
select is_empty($$ select 1 from public.conversations where creator_id = tests.uid('creator_a') $$, '제안해도 방이 열리지 않는다');
select is((select conversation_id from public.offers where id = (select id from offer_a)), null, '제안에 방이 없다');
select is((select link from public.notifications where user_id = tests.uid('creator_a') and type = 'offer.received'),
  '/me/applications', '받은 제안 알림은 내 지원 현황으로');

select tests.authenticate_as('owner_v');
select throws_ok($$ select public.send_offer(tests.uid('job_single'), tests.uid('creator_a'), 'Again') $$, 'P0001', 'CONFLICT',
  '같은 공고로 다시 제안 → CONFLICT');

-- 이미 열린 방이 있으면(creator_b: 채팅 요청 수락) 제안 카드를 그 방에 넣는다
create temp table conv as select (public.send_chat_request(tests.uid('org_v'), tests.uid('creator_b'), 'Hi') ->> 'conversationId')::uuid as id;
grant select on conv to authenticated;
select tests.authenticate_as('creator_b');
select public.respond_to_chat_request((select id from conv), true);
select tests.authenticate_as('owner_v');
create temp table offer_b as select public.send_offer(tests.uid('job_single'), tests.uid('creator_b'), 'Offer in room') as id;
select tests.as_postgres();
select is((select conversation_id from public.offers where id = (select id from offer_b)), (select id from conv),
  '열린 방이 있으면 제안에 그 방을 붙인다');
select is((select body from public.messages where conversation_id = (select id from conv) and kind = 'offer'), 'Offer in room',
  '열린 방에 제안 카드 메시지');
select is((select count(*)::int from public.conversations where creator_id = tests.uid('creator_b')), 1, '방은 하나 그대로');

-- 크리에이터가 방을 차단하면 그 브랜드의 제안도 막힌다
update public.conversations set blocked_by = 'creator' where id = (select id from conv);
delete from public.offers where id = (select id from offer_b);
select tests.authenticate_as('owner_v');
select throws_ok($$ select public.send_offer(tests.uid('job_single'), tests.uid('creator_b'), 'Blocked?') $$, 'P0001', 'FORBIDDEN',
  '차단된 사이에는 제안 → FORBIDDEN');

select * from finish();
rollback;
