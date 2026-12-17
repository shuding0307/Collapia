-- 공고 임시저장 RPC (save_job_draft): 한 번에 쓰고, 실패하면 아무것도 남지 않는다
begin;
select plan(8);
select tests.create_fixtures();

create temp table base as select jsonb_build_object(
  'title_en', 'Draft job', 'job_type', 'canvas_ugc', 'pay_type', 'fixed', 'pay_amount', 100000, 'currency', 'KRW',
  'platforms', '{tiktok}', 'headcount', 2, 'is_rolling', true
) as job;
grant select on base to authenticated;

select tests.authenticate_as('owner_v');
create temp table draft as select public.save_job_draft(tests.uid('org_v'), (select job from base),
  '[{"sort_order": 0, "kind": "yes_no", "label": "Own account?", "required": true, "knockout": {"equals": true}},
    {"sort_order": 1, "kind": "short_text", "label": "Why?"}]',
  '[{"sort_order": 0, "title": "Daily use", "require_photo": true}]') as id;
grant select on draft to authenticated;
select is((select status::text || '/' || title || '/' || posted_by::text from public.jobs where id = (select id from draft)),
  'draft/Draft job/' || tests.uid('owner_v'), '새 임시저장: 공고 행');
select is((select count(*)::int from public.job_questions where job_id = (select id from draft)), 2, '질문 2개');
select is((select count(*)::int from public.job_warmup_steps where job_id = (select id from draft)), 1, '웜업 단계 1개');

select lives_ok($$ select public.save_job_draft(tests.uid('org_v'), (select job from base) || '{"title_en": "Renamed"}',
  '[{"sort_order": 0, "kind": "number", "label": "Daily uploads"}]', '[]', (select id from draft)) $$,
  '다시 저장');
select is((select title || '/' || (select count(*) from public.job_questions where job_id = (select id from draft))
           || '/' || (select count(*) from public.job_warmup_steps where job_id = (select id from draft))
           from public.jobs where id = (select id from draft)), 'Renamed/1/0', '질문·웜업 단계를 통째로 바꾼다');

-- 질문 하나가 잘못되면 공고도 만들어지지 않는다 (반쯤 저장되지 않음)
select throws_ok($$ select public.save_job_draft(tests.uid('org_v'), (select job from base) || '{"title": "Broken"}',
  '[{"sort_order": 0, "kind": "not_a_kind", "label": "x"}]') $$, '22P02', null, '잘못된 질문 → 실패');
select is_empty($$ select 1 from public.jobs where title = 'Broken' $$, '실패하면 공고 행도 남지 않는다');

-- 다른 브랜드의 공고는 고칠 수 없다 (RLS 로 안 보임)
select tests.authenticate_as('owner_x');
select throws_ok($$ select public.save_job_draft(tests.uid('org_x'), (select job from base), '[]', '[]', (select id from draft)) $$,
  'P0001', 'NOT_FOUND', '다른 브랜드의 임시저장 → 실패');

select * from finish();
rollback;
