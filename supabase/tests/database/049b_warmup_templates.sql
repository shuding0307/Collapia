-- 브랜드 기본 웜업 템플릿: 멤버는 읽고, 저장은 owner · admin 만
begin;
select plan(5);
select tests.create_fixtures();

select tests.authenticate_as('owner_v');
select lives_ok($$ insert into public.warmup_templates (org_id, steps, updated_by)
                   values (tests.uid('org_v'), '[{"title": "Daily use"}]', tests.uid('owner_v')) $$, 'owner 가 템플릿 저장');

select tests.authenticate_as('manager_v');
select is((select steps -> 0 ->> 'title' from public.warmup_templates where org_id = tests.uid('org_v')), 'Daily use',
  '매니저도 템플릿을 읽는다 (공고 등록 때 불러온다)');
update public.warmup_templates set steps = '[]' where org_id = tests.uid('org_v');
select tests.as_postgres();
select is((select jsonb_array_length(steps) from public.warmup_templates where org_id = tests.uid('org_v')), 1,
  '매니저는 템플릿을 고칠 수 없다 (바뀌지 않음)');

select tests.authenticate_as('owner_x');
select is_empty($$ select 1 from public.warmup_templates where org_id = tests.uid('org_v') $$, '다른 브랜드는 템플릿을 못 본다');
select throws_ok($$ insert into public.warmup_templates (org_id, steps) values (tests.uid('org_v'), '[]') $$,
  '42501', null, '다른 브랜드는 템플릿을 저장할 수 없다');

select * from finish();
rollback;
