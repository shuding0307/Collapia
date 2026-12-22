-- 새 메시지 웹 푸시 규칙 (claim_message_push, 2026-12-22): 읽은 지 10분 안이면 건너뛰고, 대화방마다 1시간에 한 번만 통과한다.
-- 서버가 service role 로만 부른다 (로그인한 사용자는 실행할 수 없다).
begin;
select plan(7);
select tests.create_fixtures();

insert into public.conversations (id, org_id, creator_id, origin, status)
values ('00000000-0000-0000-0000-0000000000a1', tests.uid('org_v'), tests.uid('creator_a'), 'direct_request', 'active');

-- 로그인한 사용자와 비로그인은 실행할 수 없다
select tests.authenticate_as('creator_a');
select throws_ok($$ select public.claim_message_push('00000000-0000-0000-0000-0000000000a1', array[tests.uid('creator_a')]) $$,
  '42501', null, '로그인한 사용자는 실행할 수 없다');
select tests.as_anon();
select throws_ok($$ select public.claim_message_push('00000000-0000-0000-0000-0000000000a1', array[tests.uid('creator_a')]) $$,
  '42501', null, '비로그인은 실행할 수 없다');

-- 읽음 기록이 없는 사람은 처음에 통과하고, 이어서 다시 부르면 1시간 제한으로 막힌다
select tests.as_postgres();
select is(public.claim_message_push('00000000-0000-0000-0000-0000000000a1', array[tests.uid('creator_a')]),
  array[tests.uid('creator_a')], '아직 읽은 적 없는 사람은 첫 푸시가 통과한다');
select is(public.claim_message_push('00000000-0000-0000-0000-0000000000a1', array[tests.uid('creator_a')]),
  '{}'::uuid[], '1시간 안에 한 번 더 보내려 하면 막힌다');

-- 1시간이 지나면 다시 통과한다
update public.conversation_reads set last_push_at = now() - interval '2 hours'
  where conversation_id = '00000000-0000-0000-0000-0000000000a1' and profile_id = tests.uid('creator_a');
select is(public.claim_message_push('00000000-0000-0000-0000-0000000000a1', array[tests.uid('creator_a')]),
  array[tests.uid('creator_a')], '1시간이 지나면 다시 통과한다');

-- 그 대화방을 10분 안에 읽은 사람은 건너뛴다 (지금 보고 있다고 본다)
update public.conversation_reads set last_push_at = now() - interval '2 hours', last_read_at = now() - interval '2 minutes'
  where conversation_id = '00000000-0000-0000-0000-0000000000a1' and profile_id = tests.uid('creator_a');
select is(public.claim_message_push('00000000-0000-0000-0000-0000000000a1', array[tests.uid('creator_a')]),
  '{}'::uuid[], '10분 안에 읽은 사람은 푸시를 받지 않는다');

-- 읽은 지 10분이 지나면 통과한다
update public.conversation_reads set last_read_at = now() - interval '30 minutes'
  where conversation_id = '00000000-0000-0000-0000-0000000000a1' and profile_id = tests.uid('creator_a');
select is(public.claim_message_push('00000000-0000-0000-0000-0000000000a1', array[tests.uid('creator_a')]),
  array[tests.uid('creator_a')], '읽은 지 10분이 지나면 통과한다');

select * from finish();
rollback;
