-- 알림·수신 동의 설정: 동의 항목은 바꿀 때마다 기록이 쌓이고, 메일 설정은 동의 규칙과 함께 움직이고, 메일 발송 규칙과 맞물린다
begin;
select plan(13);
select tests.create_fixtures();

select tests.authenticate_as('creator_a');
select throws_ok($$ select public.update_notification_setting('unknown', true) $$, 'P0001', 'VALIDATION_FAILED', '모르는 항목은 거절');

-- 브랜드 의견 메일: 동의 기록 없이 progress 그룹만 바뀐다
select is(public.update_notification_setting('brandFeedbackEmail', false) ->> 'changedOn' is not null, true, '브랜드 의견 메일 끄기');
select is((select email from public.notification_preferences where user_id = tests.uid('creator_a') and "group" = 'progress'), false, 'progress 그룹 메일이 꺼진다');
select is((select count(*)::int from public.consent_records where user_id = tests.uid('creator_a')), 0, '동의 기록은 안 남는다');

-- 공고·지원 소식: 동의가 기록되고 두 그룹의 메일이 같이 켜진다
select lives_ok($$ select public.update_notification_setting('jobInfoEmail', true, 'doc-v1', '203.0.113.7'::inet, 'test-agent') $$, '공고·지원 소식 켜기');
select is((select granted from public.user_consents where user_id = tests.uid('creator_a') and consent_type = 'job_info_email'), true, '동의가 기록된다');
select is((select count(*)::int from public.notification_preferences where user_id = tests.uid('creator_a') and "group" in ('activity', 'recommendation') and email), 2, '두 그룹의 메일이 켜진다');
select is((select document_version || ':' || source::text from public.consent_records where user_id = tests.uid('creator_a') and consent_type = 'job_info_email'), 'doc-v1:settings', '문서 버전과 출처가 남는다');

-- 끄면 철회가 쌓이고(지우지 않는다) 그룹도 꺼진다
select public.update_notification_setting('jobInfoEmail', false);
select is((select count(*)::int from public.consent_records where user_id = tests.uid('creator_a') and consent_type = 'job_info_email'), 2, '동의와 철회가 둘 다 남는다');
select is((select count(*)::int from public.notification_preferences where user_id = tests.uid('creator_a') and "group" in ('activity', 'recommendation') and email), 0, '그룹의 메일도 꺼진다');

-- 마케팅 이용 동의는 기록만
select public.update_notification_setting('marketingUse', true);
select is((select granted from public.user_consents where user_id = tests.uid('creator_a') and consent_type = 'marketing_use'), true, '마케팅 이용 동의가 기록된다');

-- 관리자는 쓰지 않는다
select tests.authenticate_as('admin');
select throws_ok($$ select public.update_notification_setting('jobInfoEmail', true) $$, 'P0001', 'FORBIDDEN', '관리자는 못 바꾼다');

select tests.as_anon();
select throws_ok($$ select public.update_notification_setting('jobInfoEmail', true) $$, '42501', null, '로그인 안 하면 못 부른다');

select * from finish();
