-- 공고 영어 · 한국어 버전 (2026-12-15): 회사는 둘 중 하나 이상을 쓰고(출처 brand), 대표 글 title · brief 는 트리거가 채운다
-- (영어가 있으면 영어). 관리자는 set_job_translation 으로 회사가 쓰지 않은 언어만 올리고 · 지운다(출처 admin, 감사 로그).
begin;
select plan(16);
select tests.create_fixtures();

-- 1) 회사: 한국어로만 쓴 임시저장
select tests.authenticate_as('owner_u');
create temp table draft as
  select public.save_job_draft(tests.uid('org_u'), '{"title_ko": " 앱 리뷰 UGC ", "brief_ko": "앱을 보여 주세요"}'::jsonb) as id;
grant select on draft to authenticated;
select is((select title from public.jobs where id = (select id from draft)), '앱 리뷰 UGC', '대표 제목은 한국어 버전 (앞뒤 공백 없이)');
select is((select content_lang::text from public.jobs where id = (select id from draft)), 'ko', '대표 글 언어는 ko');
select is((select ko_source from public.jobs where id = (select id from draft)), 'brand', '회사가 쓰면 출처는 brand');

-- 영어 버전을 더하면 대표 글은 영어
select public.save_job_draft(tests.uid('org_u'),
  '{"title_en": "App review UGC", "brief_en": "Show the app", "title_ko": "앱 리뷰 UGC", "brief_ko": "앱을 보여 주세요"}'::jsonb,
  '[]', '[]', (select id from draft));
select is((select title from public.jobs where id = (select id from draft)), 'App review UGC', '영어 버전이 있으면 대표 제목은 영어');
select is((select content_lang::text from public.jobs where id = (select id from draft)), 'en', '대표 글 언어는 en');

-- 대표 글은 직접 못 쓴다
select throws_ok($$ update public.jobs set title = 'x' where id = (select id from draft) $$, '42501', null, 'title 은 트리거만 고친다');

-- 2) 예전 방식(title · brief 만)으로 넣은 공고는 언어 칸으로 옮겨진다 (픽스처 job_single 은 영어)
select is((select title_en from public.jobs where id = tests.uid('job_single')), 'Single job', '영어 칸으로 옮겨진다');
select is((select en_source from public.jobs where id = tests.uid('job_single')), 'brand', '출처는 brand');

-- 3) 관리자 번역
select throws_ok($$ select public.set_job_translation(tests.uid('job_single'), 'ko', '단건', '브리프') $$, 'P0001', 'FORBIDDEN', '회사는 관리자 번역을 못 쓴다');

select tests.authenticate_as('admin');
select throws_ok($$ select public.set_job_translation((select id from draft), 'ko', '제목', '브리프') $$, 'P0001', 'INVALID_TRANSITION', '임시저장 공고는 게시 뒤에');
select throws_ok($$ select public.set_job_translation(tests.uid('job_single'), 'en', 'Edited', 'Brief') $$, 'P0001', 'INVALID_TRANSITION', '회사가 쓴 버전은 못 고친다');
select throws_ok($$ select public.set_job_translation(tests.uid('job_single'), 'ko', '제목만', ' ') $$, 'P0001', 'VALIDATION_FAILED', '제목·브리프는 함께');
select lives_ok($$ select public.set_job_translation(tests.uid('job_single'), 'ko', '단건 공고', '브리프 번역') $$, '빈 언어(한국어)로 번역을 올린다');
select is((select ko_source from public.jobs where id = tests.uid('job_single')), 'admin', '관리자가 올리면 출처는 admin');
select is((select title from public.jobs where id = tests.uid('job_single')), 'Single job', '대표 글은 그대로 영어');

select lives_ok($$ select public.set_job_translation(tests.uid('job_single'), 'ko', '', '') $$, '둘 다 비우면 지운다');

select * from finish();
rollback;
