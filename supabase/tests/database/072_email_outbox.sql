-- 메일 발송 대기열: 동의·설정이 없으면 건너뛰고, 있으면 가져가고, 실패하면 1분 → 5분 → 30분 뒤 다시, 3번째 실패면 failed. 서버(service role)만 쓴다
begin;
select plan(15);
select tests.create_fixtures();

select tests.authenticate_as('creator_a');
select throws_ok($$ select * from public.claim_email_outbox(5) $$, '42501', null, 'authenticated 는 대기열을 못 가져간다');
select tests.authenticate_as('admin');
select throws_ok($$ select public.finish_email_outbox(gen_random_uuid(), 'sent') $$, '42501', null, '관리자도 직접 못 쓴다');
select tests.as_postgres();

-- 공고·지원 소식 동의가 없는 크리에이터: 채팅 요청 알림은 앱에만 가고 메일은 건너뜀
select private.notify(array[tests.uid('creator_a')], 'chat_request.received', '/messages/x', '{}');
select is((select count(*)::int from public.notification_outbox where user_id = tests.uid('creator_a') and status = 'pending'), 1, '메일 대기열에 쌓인다');
select is((select count(*)::int from public.claim_email_outbox(10) where user_id = tests.uid('creator_a')), 0, '동의가 없으면 가져가지 않는다');
select is((select status::text from public.notification_outbox where user_id = tests.uid('creator_a')), 'skipped', '건너뜀 처리');
select is((select error from public.notification_deliveries where status = 'skipped' limit 1), 'not_allowed', '이유가 남는다');

-- 동의하면 가져간다
insert into public.consent_records (user_id, consent_type, granted, source) values (tests.uid('creator_a'), 'job_info_email', true, 'signup');
select private.notify(array[tests.uid('creator_a')], 'chat_request.received', '/messages/y', '{}');
create temp table claimed as select * from public.claim_email_outbox(10) where user_id = tests.uid('creator_a');
select is((select count(*)::int from claimed), 1, '동의하면 가져간다');
select is((select link from claimed), '/messages/y', '알림의 링크가 같이 온다');
select isnt((select email from claimed), null, '받는 사람 메일 주소가 같이 온다');

-- 그 그룹의 메일을 끄면 건너뜀
insert into public.notification_preferences (user_id, "group", email) values (tests.uid('creator_b'), 'activity', false);
insert into public.consent_records (user_id, consent_type, granted, source) values (tests.uid('creator_b'), 'job_info_email', true, 'signup');
select private.notify(array[tests.uid('creator_b')], 'chat_request.received', '/messages/z', '{}');
select is((select count(*)::int from public.claim_email_outbox(10) where user_id = tests.uid('creator_b')), 0, '그 그룹의 메일을 껐으면 건너뛴다');

-- 실패하면 다시: 1번째 → 1분 뒤, 2번째 → 5분 뒤, 3번째 → failed
select public.finish_email_outbox((select id from claimed), 'retry', null, 'timeout');
select is((select status::text from public.notification_outbox where id = (select id from claimed)), 'pending', '실패하면 다시 차례를 기다린다');
update public.notification_outbox set next_attempt_at = now() where id = (select id from claimed);
select is((select count(*)::int from public.claim_email_outbox(10) where id = (select id from claimed)), 1, '차례가 되면 다시 가져간다');
select public.finish_email_outbox((select id from claimed), 'retry', null, 'timeout');
update public.notification_outbox set next_attempt_at = now() where id = (select id from claimed);
select count(*) from public.claim_email_outbox(10) where id = (select id from claimed) \gset
select public.finish_email_outbox((select id from claimed), 'retry', null, 'timeout');
select is((select status::text from public.notification_outbox where id = (select id from claimed)), 'failed', '3번째 실패면 failed');

-- 보냈으면 sent 로 남는다
select private.notify(array[tests.uid('creator_a')], 'chat_request.received', '/messages/w', '{}');
create temp table claimed2 as select * from public.claim_email_outbox(10) where user_id = tests.uid('creator_a');
select public.finish_email_outbox((select id from claimed2), 'sent', 'resend-123');
select is((select status::text from public.notification_outbox where id = (select id from claimed2)), 'sent', '보내면 sent');
select is((select provider_message_id from public.notification_deliveries where outbox_id = (select id from claimed2) and status = 'sent'), 'resend-123', '발송 기록에 제공자 id 가 남는다');

select * from finish();
