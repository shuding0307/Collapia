-- 게시 중 공고 수정 RPC (update_open_job): 유형·통화는 그대로, 지원자가 생기면 기존 질문은 잠기고 선택 질문만 더한다
begin;
select plan(10);
select tests.create_fixtures();

create temp table base as select jsonb_build_object(
  'title', 'Edited', 'job_type', 'single_ugc', 'pay_type', 'per_video', 'pay_amount', 3000, 'currency', 'KRW',
  'platforms', '{tiktok,instagram}', 'headcount', 3, 'is_rolling', true, 'video_length_sec', 30, 'video_count', 5,
  'usage_rights', 'organic', 'sample_required', true
) as job;
grant select on base to authenticated;

-- 지원자가 없으면 질문을 통째로 바꾼다
select tests.authenticate_as('owner_u');
select lives_ok($$ select public.update_open_job(tests.uid('job_canvas'), (select job from base),
  '[{"sort_order": 0, "kind": "yes_no", "label": "New required?", "required": true}]',
  '[{"sort_order": 0, "title": "Step A"}, {"sort_order": 1, "title": "Step B"}]') $$, '지원자 없는 공고 수정');
select is((select status::text || '/' || title || '/' || job_type::text || '/' || currency || '/' || pay_amount || '/' || headcount
           from public.jobs where id = tests.uid('job_canvas')),
  'open/Edited/canvas_ugc/USD/3000/3', '상태·유형·통화는 그대로, 나머지는 바뀜');
select is((select string_agg(label, ',') from public.job_questions where job_id = tests.uid('job_canvas')),
  'New required?', '질문을 통째로 바꿈');
select is((select count(*)::int from public.job_warmup_steps where job_id = tests.uid('job_canvas')), 2, '웜업 단계 2개');

-- 지원자가 생기면 기존 질문은 그대로 두고 새 선택 질문만 더한다
select tests.as_postgres();
delete from public.job_questions where job_id = tests.uid('job_canvas');
insert into public.job_questions (id, job_id, kind, label, required, knockout) values
  (tests.uid('q_dedicated'), tests.uid('job_canvas'), 'yes_no', 'Dedicated account?', true, '{"equals": true}');
select tests.apply_canvas_as_creator_a();

select tests.authenticate_as('owner_u');
select lives_ok($$ select public.update_open_job(tests.uid('job_canvas'), (select job from base),
  jsonb_build_array(
    jsonb_build_object('id', tests.uid('q_dedicated'), 'sort_order', 0, 'kind', 'yes_no', 'label', 'Changed label', 'required', false),
    jsonb_build_object('sort_order', 1, 'kind', 'short_text', 'label', 'Optional extra', 'required', false))) $$,
  '지원자 있는 공고에 선택 질문 추가');
select is((select string_agg(label || ':' || required, ',' order by sort_order) from public.job_questions where job_id = tests.uid('job_canvas')),
  'Dedicated account?:true,Optional extra:false', '기존 질문은 그대로, 새 질문은 뒤에');
select throws_ok($$ select public.update_open_job(tests.uid('job_canvas'), (select job from base),
  '[{"sort_order": 0, "kind": "yes_no", "label": "Required extra", "required": true}]') $$,
  'P0001', 'CONFLICT', '지원자 있는 공고에 필수 질문 추가 → 실패');

-- 임시저장·다른 브랜드 공고는 고칠 수 없다
select tests.authenticate_as('owner_v');
create temp table draft as select public.save_job_draft(tests.uid('org_v'), (select job from base)) as id;
grant select on draft to authenticated;
select throws_ok($$ select public.update_open_job((select id from draft), (select job from base)) $$,
  'P0001', 'NOT_FOUND', '임시저장 → 실패 (save_job_draft 로)');
select throws_ok($$ select public.update_open_job(tests.uid('job_canvas'), (select job from base)) $$,
  'P0001', 'NOT_FOUND', '다른 브랜드의 공고 → 실패');

select tests.authenticate_as('creator_a');
select throws_ok($$ select public.update_open_job(tests.uid('job_canvas'), (select job from base)) $$,
  'P0001', 'NOT_FOUND', '크리에이터 → 실패');

select * from finish();
rollback;
