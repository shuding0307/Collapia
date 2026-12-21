-- 공고 첨부 파일 (2026-12-22): 경로는 그 브랜드 폴더({org_id}/{uuid}.ext)만, 이름과 개수가 맞아야 하고 저장 · 수정이 함께 쓴다
begin;
select plan(7);
select tests.create_fixtures();

create temp table att_base as select jsonb_build_object(
  'title_en', 'With files', 'brief_en', 'Brief', 'job_type', 'single_ugc', 'pay_type', 'fixed',
  'pay_amount', 200000, 'currency', 'KRW', 'platforms', '{instagram}', 'headcount', 3, 'video_length_sec', 30,
  'video_count_text', '2개', 'is_rolling', true, 'face_requirement', 'any', 'sample_required', false,
  'usage_rights', 'organic'
) as job;
grant select on att_base to authenticated;

-- org_v 의 멤버가 자기 브랜드 폴더 경로로 임시저장
select tests.authenticate_as('owner_v');
select lives_ok(format($$ select public.save_job_draft(tests.uid('org_v'),
  (select job from att_base) || jsonb_build_object(
    'attachment_paths', jsonb_build_array(%L), 'attachment_names', jsonb_build_array('brief.pdf')), '[]', '[]', null) $$,
  tests.uid('org_v')::text || '/' || gen_random_uuid()::text || '.pdf'), '자기 브랜드 폴더의 첨부를 저장한다');
select tests.as_postgres();
select is((select cardinality(attachment_paths) || '/' || attachment_names[1]
  from public.jobs where org_id = tests.uid('org_v') and title_en = 'With files'), '1/brief.pdf', '경로와 이름이 함께 저장된다');

-- 다른 브랜드 폴더 경로는 거절
select tests.authenticate_as('owner_v');
select throws_ok(format($$ select public.save_job_draft(tests.uid('org_v'),
  (select job from att_base) || jsonb_build_object(
    'attachment_paths', jsonb_build_array(%L), 'attachment_names', jsonb_build_array('x.pdf')), '[]', '[]', null) $$,
  tests.uid('org_u')::text || '/' || gen_random_uuid()::text || '.pdf'),
  'P0001', 'VALIDATION_FAILED', '다른 브랜드 폴더의 파일은 달 수 없다');

-- 이름과 개수가 안 맞으면 거절
select throws_ok(format($$ select public.save_job_draft(tests.uid('org_v'),
  (select job from att_base) || jsonb_build_object(
    'attachment_paths', jsonb_build_array(%L), 'attachment_names', '[]'::jsonb), '[]', '[]', null) $$,
  tests.uid('org_v')::text || '/' || gen_random_uuid()::text || '.pdf'),
  'P0001', 'VALIDATION_FAILED', '경로와 이름의 개수가 다르면 거절');

-- 형식이 맞지 않는 경로는 거절
select throws_ok(format($$ select public.save_job_draft(tests.uid('org_v'),
  (select job from att_base) || jsonb_build_object(
    'attachment_paths', jsonb_build_array(%L), 'attachment_names', jsonb_build_array('x.exe')), '[]', '[]', null) $$,
  tests.uid('org_v')::text || '/' || gen_random_uuid()::text || '.exe'),
  'P0001', 'VALIDATION_FAILED', '허용하지 않는 확장자는 거절');

-- 게시한 공고 수정에서도 첨부를 고친다
select lives_ok(format($$ select public.update_open_job(tests.uid('job_single'),
  (select job from att_base) || jsonb_build_object(
    'attachment_paths', jsonb_build_array(%L), 'attachment_names', jsonb_build_array('new.pdf')), '[]', '[]') $$,
  tests.uid('org_v')::text || '/' || gen_random_uuid()::text || '.pdf'), '게시한 공고를 고칠 때 첨부도 바꾼다');
select tests.as_postgres();
select is((select attachment_names[1] from public.jobs where id = tests.uid('job_single')), 'new.pdf', '수정한 첨부 이름이 저장된다');

select * from finish();
rollback;
