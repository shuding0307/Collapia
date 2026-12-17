-- 테스트 헬퍼 (supabase test db 가 파일 이름 순서로 실행. 이 파일만 롤백하지 않고 tests 스키마를 남긴다)
-- 테스트 데이터는 각 테스트 파일이 트랜잭션 안에서 tests.create_fixtures() 로 만들고 끝나면 롤백한다
create extension if not exists pgtap with schema extensions;

create schema if not exists tests;
grant usage on schema tests to anon, authenticated, service_role;

-- 이름 → 고정 uuid (테스트끼리 같은 이름이면 같은 id)
create or replace function tests.uid(name text)
returns uuid
language sql
immutable
as $$
  select md5('collapia-test:' || name)::uuid;
$$;

create or replace function tests.create_user(name text, confirmed boolean default true)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  id uuid := tests.uid(name);
begin
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                          raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  values ('00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', name || '@test.local', '',
          case when confirmed then now() end, '{"provider":"email","providers":["email"]}', '{}', now(), now());
  return id;
end;
$$;

-- 이 사용자로 로그인한 것처럼 (auth.uid()·auth.jwt() 가 이 값을 읽는다)
create or replace function tests.authenticate_as(name text)
returns void
language plpgsql
as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', tests.uid(name), 'role', 'authenticated', 'email', name || '@test.local', 'aal', 'aal2')::text, true);
end;
$$;

-- MFA 를 아직 마치지 않은 세션 (aal1)
create or replace function tests.authenticate_as_aal1(name text)
returns void
language plpgsql
as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', tests.uid(name), 'role', 'authenticated', 'email', name || '@test.local', 'aal', 'aal1')::text, true);
end;
$$;

create or replace function tests.as_anon()
returns void
language plpgsql
as $$
begin
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
end;
$$;

create or replace function tests.as_postgres()
returns void
language plpgsql
as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
end;
$$;

grant execute on all functions in schema tests to anon, authenticated, service_role;

-- 기본 테스트 데이터 (postgres 로 실행: RLS 를 거치지 않고 만든다)
--   org_v: 인증 브랜드 (owner_v, 매니저 manager_v)       org_u: 미인증 브랜드 (owner_u, 연결 요청 중 manager_req)
--   org_x: 상관없는 다른 브랜드 (owner_x)                 creator_a, creator_b: 크리에이터     admin: 관리자
--   job_canvas: org_u 의 캔버스 UGC open 공고 (샘플 필수, 질문 1개 + knockout, 웜업 단계 1개)
--   job_single: org_v 의 단건 UGC open 공고
create or replace function tests.create_fixtures()
returns void
language plpgsql
as $$
declare
  name text;
begin
  foreach name in array array['owner_v', 'manager_v', 'owner_u', 'manager_req', 'owner_x', 'creator_a', 'creator_b', 'admin'] loop
    perform tests.create_user(name);
  end loop;

  update public.profiles
  set display_name = 'Test', country = 'KR', onboarded_at = now(),
      account_type = case
        when id in (tests.uid('creator_a'), tests.uid('creator_b')) then 'creator'::public.account_type
        when id in (tests.uid('manager_v'), tests.uid('manager_req')) then 'manager'::public.account_type
        else 'company'::public.account_type
      end
  where id in (select tests.uid(n) from unnest(array['owner_v', 'manager_v', 'owner_u', 'manager_req', 'owner_x', 'creator_a', 'creator_b', 'admin']) as n);

  insert into public.admins (profile_id) values (tests.uid('admin'));

  insert into public.creator_profiles (profile_id, handle) values
    (tests.uid('creator_a'), 'creator_a'),
    (tests.uid('creator_b'), 'creator_b');
  insert into public.manager_profiles (profile_id) values (tests.uid('manager_v')), (tests.uid('manager_req'));

  insert into public.organizations (id, slug, name, verification_status, verified_at, created_by) values
    (tests.uid('org_v'), 'org-v', 'Verified Brand', 'verified', now(), tests.uid('owner_v')),
    (tests.uid('org_u'), 'org-u', 'Unverified Brand', 'unverified', null, tests.uid('owner_u')),
    (tests.uid('org_x'), 'org-x', 'Other Brand', 'unverified', null, tests.uid('owner_x'));

  insert into public.org_members (org_id, profile_id, role, role_title, status, accepted_at) values
    (tests.uid('org_v'), tests.uid('owner_v'), 'owner', 'employee', 'active', now()),
    (tests.uid('org_v'), tests.uid('manager_v'), 'manager', 'external_manager', 'active', now()),
    (tests.uid('org_u'), tests.uid('owner_u'), 'owner', 'employee', 'active', now()),
    (tests.uid('org_u'), tests.uid('manager_req'), 'manager', 'external_manager', 'requested', null),
    (tests.uid('org_x'), tests.uid('owner_x'), 'owner', 'employee', 'active', now());

  insert into public.jobs (id, org_id, posted_by, title, job_type, brief, status, headcount, pay_type, pay_amount, currency,
                           platforms, video_length_sec, video_count, is_rolling, usage_rights, sample_required, published_at)
  values
    (tests.uid('job_canvas'), tests.uid('org_u'), tests.uid('owner_u'), 'Canvas job', 'canvas_ugc', 'Brief', 'open', 2,
     'per_video', 2000, 'USD', array['tiktok']::public.platform[], 30, 5, true, 'organic', true, now()),
    (tests.uid('job_single'), tests.uid('org_v'), tests.uid('owner_v'), 'Single job', 'single_ugc', 'Brief', 'open', 1,
     'fixed', 100000, 'KRW', array['instagram']::public.platform[], 30, 1, true, 'organic', false, now());

  insert into public.job_questions (id, job_id, kind, label, required, knockout) values
    (tests.uid('q_dedicated'), tests.uid('job_canvas'), 'yes_no', 'Dedicated account?', true, '{"equals": true}');

  insert into public.job_warmup_steps (job_id, sort_order, title, require_photo, require_note) values
    (tests.uid('job_canvas'), 0, 'Warm up 7 days', true, true);

  insert into public.portfolio_items (id, creator_id, external_url, title, platform, visibility) values
    (tests.uid('pf_a_public'), tests.uid('creator_a'), 'https://www.tiktok.com/@a/video/1', 'Public', 'tiktok', 'public'),
    (tests.uid('pf_a_private'), tests.uid('creator_a'), 'https://www.tiktok.com/@a/video/2', 'Private', 'tiktok', 'private');

  insert into public.social_accounts (creator_id, platform, url) values
    (tests.uid('creator_a'), 'tiktok', 'https://www.tiktok.com/@creator_a');
end;
$$;

-- creator_a 가 job_canvas 에 지원 (샘플 링크 + 질문 통과)
create or replace function tests.apply_canvas_as_creator_a()
returns uuid
language plpgsql
as $$
declare
  application_id uuid;
begin
  perform tests.authenticate_as('creator_a');
  application_id := public.apply_to_job(
    tests.uid('job_canvas'),
    array[tests.uid('pf_a_public')],
    array['https://drive.google.com/file/d/sample-a/view'],
    jsonb_build_array(jsonb_build_object('questionId', tests.uid('q_dedicated'), 'value', true)),
    'Hello'
  );
  perform tests.as_postgres();
  return application_id;
end;
$$;

grant execute on all functions in schema tests to anon, authenticated, service_role;

select plan(1);
select pass('test helpers installed');
select * from finish();
