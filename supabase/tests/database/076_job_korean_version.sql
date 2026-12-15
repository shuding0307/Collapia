-- 공고 한국어 버전 (2026-12-15): 회사는 임시저장 때 title_ko·brief_ko 를 쓰고(ko_source=brand),
-- 관리자는 set_job_korean_version 으로 게시한 공고에도 올리고·지운다(ko_source=admin, 감사 로그). 관리자가 아니면 못 쓴다.
begin;
select plan(12);
select tests.create_fixtures();

-- 1) 회사: 임시저장에 한국어 버전을 같이 저장
select tests.authenticate_as('owner_u');
create temp table draft as
  select public.save_job_draft(
    tests.uid('org_u'),
    '{"title": "App review UGC", "brief": "Show the app", "title_ko": " 앱 리뷰 UGC ", "brief_ko": "앱을 보여 주세요"}'::jsonb
  ) as id;
grant select on draft to authenticated;
select is((select title_ko from public.jobs where id = (select id from draft)), '앱 리뷰 UGC', '한국어 제목은 앞뒤 공백 없이 저장');
select is((select ko_source from public.jobs where id = (select id from draft)), 'brand', '회사가 쓰면 출처는 brand');
select isnt((select ko_updated_at from public.jobs where id = (select id from draft)), null, '한국어 버전을 쓴 시각');

-- 한국어 칸을 비우면 출처도 지운다
select public.save_job_draft(tests.uid('org_u'), '{"title": "App review UGC", "brief": "Show the app", "title_ko": "  "}'::jsonb, '[]', '[]', (select id from draft));
select is((select ko_source from public.jobs where id = (select id from draft)), null, '한국어 버전이 비면 출처도 비운다');

-- 2) 관리자만 번역을 올릴 수 있다
select throws_ok($$ select public.set_job_korean_version(tests.uid('job_single'), '단건', '브리프') $$, 'P0001', 'FORBIDDEN', '회사는 관리자 번역을 못 쓴다');

select tests.authenticate_as('admin');
select throws_ok($$ select public.set_job_korean_version((select id from draft), '제목', '브리프') $$, 'P0001', 'INVALID_TRANSITION', '임시저장 공고는 게시 뒤에');
select throws_ok($$ select public.set_job_korean_version(tests.uid('job_single'), '제목만', ' ') $$, 'P0001', 'VALIDATION_FAILED', '제목·브리프는 함께');
select lives_ok($$ select public.set_job_korean_version(tests.uid('job_single'), '단건 공고', '브리프 번역') $$, '게시한 공고에 번역을 올린다');
select is((select ko_source from public.jobs where id = tests.uid('job_single')), 'admin', '관리자가 올리면 출처는 admin');
select is((select title from public.jobs where id = tests.uid('job_single')), 'Single job', '영어 버전은 그대로');

select lives_ok($$ select public.set_job_korean_version(tests.uid('job_single'), '', '') $$, '둘 다 비우면 지운다');
select tests.as_postgres();
select is((select count(*)::int from public.audit_logs where target_id = tests.uid('job_single') and action like 'job.korean_version_%'), 2, '올리기·지우기가 감사 로그에 남는다');

select * from finish();
rollback;
