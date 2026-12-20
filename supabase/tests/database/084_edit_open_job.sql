-- 게시한 공고 수정 (update_open_job, 2026-12-19): 지원이 하나도 없는 게시 중 공고만, 그 브랜드 멤버만
begin;
select plan(11);
select tests.create_fixtures();

create temp table edit_base as select jsonb_build_object(
  'title_en', 'Edited job', 'brief_en', 'Edited brief', 'job_type', 'single_ugc', 'pay_type', 'fixed',
  'pay_amount', 200000, 'currency', 'KRW', 'platforms', '{instagram}', 'headcount', 3, 'video_length_sec', 30,
  'video_count_text', '2개', 'is_rolling', true, 'face_requirement', 'any', 'sample_required', false,
  'usage_rights', 'organic'
) as job;
grant select on edit_base to authenticated;

-- 지원이 없는 게시 공고: 내용 · 질문이 바뀌고 상태 · 게시 시각은 그대로
select tests.authenticate_as('owner_v');
select lives_ok($$ select public.update_open_job(tests.uid('job_single'), (select job from edit_base),
  '[{"sort_order": 0, "kind": "short_text", "label": "Why you?"}]', '[]') $$, '지원이 없으면 게시한 공고를 고칠 수 있다');
select tests.as_postgres();
select is((select status::text || '/' || title || '/' || headcount from public.jobs where id = tests.uid('job_single')),
  'open/Edited job/3', '내용이 바뀌고 상태는 게시 중 그대로');
select is((select count(*)::int from public.job_questions where job_id = tests.uid('job_single')), 1, '질문을 통째로 바꾼다');

-- 필수 항목이 빠지면 실패하고 아무것도 바뀌지 않는다
select tests.authenticate_as('owner_v');
select throws_ok($$ select public.update_open_job(tests.uid('job_single'),
  (select job from edit_base) || '{"title_en": "Broken", "brief_en": null}', '[]', '[]') $$,
  'P0001', 'VALIDATION_FAILED', '필수 항목(브리프)이 비면 실패');
select tests.as_postgres();
select is((select title from public.jobs where id = tests.uid('job_single')), 'Edited job', '실패하면 공고가 그대로다');

-- 다른 브랜드 멤버는 고칠 수 없다
select tests.authenticate_as('owner_x');
select throws_ok($$ select public.update_open_job(tests.uid('job_single'), (select job from edit_base), '[]', '[]') $$,
  'P0001', 'NOT_FOUND', '다른 브랜드 멤버는 고칠 수 없다');

-- 지원이 생기면 잠긴다
select tests.apply_canvas_as_creator_a();
select tests.authenticate_as('owner_u');
select throws_ok($$ select public.update_open_job(tests.uid('job_canvas'), (select job from edit_base), '[]', '[]') $$,
  'P0001', 'CONFLICT', '지원이 있으면 고칠 수 없다');

-- 취소한 지원도 지원 기록이라 계속 잠긴다
select tests.as_postgres();
update public.applications set status = 'withdrawn' where job_id = tests.uid('job_canvas');
select tests.authenticate_as('owner_u');
select throws_ok($$ select public.update_open_job(tests.uid('job_canvas'), (select job from edit_base), '[]', '[]') $$,
  'P0001', 'CONFLICT', '취소된 지원이 있어도 고칠 수 없다');

-- 마감한 공고 · 임시저장 · 운영팀이 숨긴 공고는 이 함수로 못 고친다
select tests.authenticate_as('owner_v');
select public.close_job(tests.uid('job_single'));
select throws_ok($$ select public.update_open_job(tests.uid('job_single'), (select job from edit_base), '[]', '[]') $$,
  'P0001', 'INVALID_TRANSITION', '마감한 공고는 고칠 수 없다');

select tests.as_postgres();
update public.jobs set status = 'open', closed_at = null, hidden_at = now() where id = tests.uid('job_single');
select tests.authenticate_as('owner_v');
select throws_ok($$ select public.update_open_job(tests.uid('job_single'), (select job from edit_base), '[]', '[]') $$,
  'P0001', 'FORBIDDEN', '숨긴 공고는 고칠 수 없다');

-- 로그인하지 않으면 실행 권한이 없다
select tests.as_anon();
select throws_ok($$ select public.update_open_job(tests.uid('job_single'), (select job from edit_base), '[]', '[]') $$,
  '42501', null, '비로그인은 실행할 수 없다');

select * from finish();
rollback;
