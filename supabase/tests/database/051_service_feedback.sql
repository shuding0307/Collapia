-- 서비스 의견: 보내기(본인), 관리자 처리(상태·메모·답변 + 알림 + 감사 로그)
begin;
select plan(11);
select tests.create_fixtures();

select tests.authenticate_as('creator_a');
create temp table fb as with ins as (
  insert into public.service_feedback (user_id, category, body, page_url, user_agent)
  values (tests.uid('creator_a'), 'bug', 'Submit button does nothing', '/jobs', 'Chrome')
  returning id
) select id from ins;
grant select on fb to authenticated;
select is((select count(*)::int from public.service_feedback), 1, '보낸 사람은 자기 의견을 본다');
select throws_ok($$ select internal_note from public.service_feedback $$, '42501', null, '보낸 사람은 내부 메모 칸을 읽을 수 없다');
select throws_ok($$ insert into public.service_feedback (user_id, category, body) values (tests.uid('creator_b'), 'bug', 'x') $$,
  '42501', null, '남의 이름으로 보낼 수 없다');

-- 관리자만 처리
select throws_ok($$ select public.update_feedback((select id from fb), 'reviewing', null) $$, 'P0001', 'FORBIDDEN',
  '보낸 사람이 상태를 바꿀 수 없다');
select throws_ok($$ select public.reply_to_feedback((select id from fb), 'Thanks') $$, 'P0001', 'FORBIDDEN',
  '보낸 사람이 답변할 수 없다');

select tests.authenticate_as('admin');
select lives_ok($$ select public.update_feedback((select id from fb), 'reviewing', ' Repro on Safari ') $$, '관리자 상태·메모');
select throws_ok($$ select public.reply_to_feedback((select id from fb), '  ') $$, 'P0001', 'VALIDATION_FAILED', '빈 답변 → 실패');
select lives_ok($$ select public.reply_to_feedback((select id from fb), 'Fixed, thanks!') $$, '관리자 답변');

select tests.as_postgres();
select is((select status::text || '/' || internal_note || '/' || reply from public.service_feedback where id = (select id from fb)),
  'reviewing/Repro on Safari/Fixed, thanks!', '상태·메모(앞뒤 공백 없이)·답변 저장');
select is((select link from public.notifications where user_id = tests.uid('creator_a') and type = 'feedback.replied'),
  '/me/feedback', '보낸 사람에게 답변 알림');
select is((select count(*)::int from public.audit_logs where target_id = (select id from fb)), 2, '처리 기록 2건');

select * from finish();
rollback;
