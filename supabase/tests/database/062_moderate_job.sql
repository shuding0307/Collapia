-- 공고 관리 처리 (moderate_job): 관리자만, 임시저장 불가, 숨김·해제·삭제, 처리 사유는 등록자 쪽만 읽는다
begin;
select plan(17);
select tests.create_fixtures();

select tests.authenticate_as('creator_a');
create temp table app as select public.apply_to_job(tests.uid('job_single'), '{}', '{}', '[]', 'Hi') as id;

select tests.authenticate_as('owner_v');
select throws_ok($$ select public.moderate_job(tests.uid('job_single'), 'hide', '사유') $$, 'P0001', 'FORBIDDEN', '관리자가 아니면 처리할 수 없다');

select tests.authenticate_as('admin');
select throws_ok($$ select public.moderate_job(tests.uid('job_single'), 'hide', '  ') $$, 'P0001', 'VALIDATION_FAILED', '숨김은 사유가 필요');
select throws_ok($$ select public.moderate_job(tests.uid('job_single'), 'unhide') $$, 'P0001', 'INVALID_TRANSITION', '숨기지 않은 공고는 해제 불가');
select throws_ok($$ select public.moderate_job(gen_random_uuid(), 'clear') $$, 'P0001', 'NOT_FOUND', '없는 공고');

select lives_ok($$ select public.moderate_job(tests.uid('job_single'), 'clear') $$, '문제 없음');
select isnt((select review_cleared_at from public.job_moderation where job_id = tests.uid('job_single')), null, '검토 사유를 지운 시각');

select lives_ok($$ select public.moderate_job(tests.uid('job_single'), 'request_edit', '연락처를 빼고 다시 올려 주세요') $$, '수정 요청');
select is((select edit_requested from public.job_moderation where job_id = tests.uid('job_single')), true, '수정 요청 표시');
select tests.as_postgres();
select is((select count(*)::int from public.notifications where user_id = tests.uid('owner_v') and type = 'job.edit_requested'), 1, '등록자에게 알림');
select tests.authenticate_as('admin');

select lives_ok($$ select public.moderate_job(tests.uid('job_single'), 'hide', '외부 연락처 안내') $$, '숨김');
select isnt((select hidden_at from public.jobs where id = tests.uid('job_single')), null, 'hidden_at 이 생긴다');
select tests.as_postgres();
select is((select count(*)::int from public.notifications where user_id = tests.uid('creator_a') and type = 'job.taken_down'), 1, '지원자에게 알림');
select tests.authenticate_as('admin');
select throws_ok($$ select public.moderate_job(tests.uid('job_single'), 'request_edit', 'x') $$, 'P0001', 'INVALID_TRANSITION', '숨긴 공고는 수정 요청 불가');

-- 처리 사유: 그 브랜드 멤버와 관리자만, 지원자·다른 브랜드는 못 읽는다
select tests.authenticate_as('creator_a');
select is((select count(*)::int from public.job_moderation), 0, '크리에이터는 처리 사유를 못 읽는다');
select tests.authenticate_as('owner_v');
select is((select message from public.job_moderation where job_id = tests.uid('job_single')), '외부 연락처 안내', '등록자 브랜드는 읽는다');

select tests.authenticate_as('admin');
select public.moderate_job(tests.uid('job_single'), 'unhide');
select is((select hidden_at from public.jobs where id = tests.uid('job_single')), null, '숨김 해제');

select lives_ok($$ select public.moderate_job(tests.uid('job_canvas'), 'delete', '허위 공고') $$, '삭제');
select * from finish();
rollback;
