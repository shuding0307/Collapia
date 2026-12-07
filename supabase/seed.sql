-- 로컬 개발용 시드 (supabase db reset 때 실행. 클라우드에는 들어가지 않는다)
-- 모든 계정 비밀번호: collapia-local-1
--   admin@collapia.local     관리자
--   brand@collapia.local     인증 브랜드 Glow Lab owner
--   manager@collapia.local   Glow Lab 에 연결된 외부 매니저
--   startup@collapia.local   미인증 브랜드 Tiny App owner
--   creator1@collapia.local  크리에이터 (지원·채팅 있음)
--   creator2@collapia.local  크리에이터

create function pg_temp.seed_user(email text)
returns uuid
language plpgsql
as $$
declare
  user_id uuid := gen_random_uuid();
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000', user_id, 'authenticated', 'authenticated', email,
    extensions.crypt('collapia-local-1', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
  );
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), user_id, user_id::text,
          jsonb_build_object('sub', user_id::text, 'email', email, 'email_verified', true), 'email', now(), now(), now());
  return user_id;
end;
$$;

create function pg_temp.act_as(email text)
returns void
language sql
as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', (select id from auth.users u where u.email = act_as.email), 'role', 'authenticated', 'email', email)::text, true);
$$;

do $$
declare
  consents jsonb := '{"age_14":true,"terms":true,"privacy":true,"overseas_transfer":true,"marketing_use":false}';
  glow uuid;
  tiny uuid;
  canvas_job uuid := gen_random_uuid();
  single_job uuid := gen_random_uuid();
  tiny_job uuid := gen_random_uuid();
  q_dedicated uuid := gen_random_uuid();
  application uuid;
  conversation uuid;
begin
  perform pg_temp.seed_user(e) from unnest(array[
    'admin@collapia.local', 'brand@collapia.local', 'manager@collapia.local', 'startup@collapia.local',
    'creator1@collapia.local', 'creator2@collapia.local'
  ]) as e;

  -- 온보딩은 실제 RPC 로
  perform pg_temp.act_as('admin@collapia.local');
  perform public.complete_onboarding('company', 'Admin', 'KR', array['ko'], consents, 'v1', p_org_name => 'COLLAPIA Ops');
  perform pg_temp.act_as('brand@collapia.local');
  perform public.complete_onboarding('company', '김브랜드', 'KR', array['ko', 'en'], consents, 'v1',
    p_org_name => 'Glow Lab', p_org_website => 'https://glowlab.example', p_org_industry => 'beauty');
  perform pg_temp.act_as('manager@collapia.local');
  perform public.complete_onboarding('manager', 'Alex Manager', 'US', array['en'], consents, 'v1',
    p_agency_name => 'Bright Agency', p_manager_type => 'agency');
  perform pg_temp.act_as('startup@collapia.local');
  perform public.complete_onboarding('company', '박스타트업', 'KR', array['ko'], consents, 'v1',
    p_org_name => 'Tiny App', p_org_website => 'https://tinyapp.example', p_org_industry => 'app');
  perform pg_temp.act_as('creator1@collapia.local');
  perform public.complete_onboarding('creator', '하나', 'KR', array['ko', 'en'], consents, 'v1', 'hana', array['beauty', 'lifestyle']);
  perform pg_temp.act_as('creator2@collapia.local');
  perform public.complete_onboarding('creator', 'Mia', 'US', array['en'], consents, 'v1', 'mia.ugc', array['app', 'tech']);

  insert into public.admins (profile_id) select id from auth.users where email = 'admin@collapia.local';

  select id into glow from public.organizations where slug = 'glow-lab';
  select id into tiny from public.organizations where slug = 'tiny-app';

  -- 인증 승인은 9단계 관리자 화면에서 만든다. 지금은 직접 인증 상태로
  update public.organizations set verification_status = 'verified', verified_at = now(), verified_domain = 'glowlab.example'
  where id = glow;

  -- 매니저: Glow Lab 연결 요청 → owner 수락
  insert into public.org_members (org_id, profile_id, role_title, description, status)
  select glow, id, 'external_manager', 'TikTok 캠페인 담당', 'requested' from auth.users where email = 'manager@collapia.local';
  perform pg_temp.act_as('brand@collapia.local');
  perform public.accept_member(glow, (select id from auth.users where email = 'manager@collapia.local'));

  update public.creator_profiles
  set headline = '피부 루틴 UGC 를 찍어요', platforms = array['tiktok', 'instagram']::public.platform[], face_visibility = 'yes',
      rate_amount = 50000, currency = 'KRW'
  where handle = 'hana';
  update public.creator_profiles
  set headline = 'App demo videos that convert', platforms = array['tiktok', 'youtube']::public.platform[], face_visibility = 'no',
      rate_amount = 3000, currency = 'USD'
  where handle = 'mia.ugc';

  insert into public.social_accounts (creator_id, platform, url, label)
  select profile_id, 'tiktok', 'https://www.tiktok.com/@hana_skin', '메인 계정' from public.creator_profiles where handle = 'hana';
  insert into public.portfolio_items (creator_id, external_url, title, platform)
  select profile_id, 'https://www.tiktok.com/@hana_skin/video/7300000000000000001', '수분크림 리뷰', 'tiktok'
  from public.creator_profiles where handle = 'hana';

  -- 공고: Glow Lab 캔버스 UGC(질문·웜업), Glow Lab 단건, Tiny App 단건
  insert into public.jobs (id, org_id, posted_by, title, job_type, brief, headcount, pay_type, pay_amount, currency, platforms,
                           languages, countries, video_length_sec, video_count, is_rolling, usage_rights, sample_required)
  select canvas_job, glow, id, '새 계정으로 스킨케어 캔버스 운영', 'canvas_ugc',
         '전용 TikTok 계정을 만들어 4주 동안 하루 1개씩 올려 주세요.', 3, 'per_video', 20000, 'KRW',
         array['tiktok']::public.platform[], array['ko'], array['KR'], 30, 20, true, 'ads_90d', true
  from auth.users where email = 'brand@collapia.local';
  insert into public.jobs (id, org_id, posted_by, title, job_type, brief, headcount, pay_type, pay_amount, currency, platforms,
                           languages, video_length_sec, video_count, deadline, usage_rights)
  select single_job, glow, id, 'Serum unboxing video', 'review_unboxing', 'Unbox and review our new serum.', 2, 'fixed', 15000, 'USD',
         array['instagram', 'youtube']::public.platform[], array['en'], 45, 1, now() + interval '20 days', 'organic'
  from auth.users where email = 'manager@collapia.local';
  insert into public.jobs (id, org_id, posted_by, title, job_type, brief, headcount, pay_type, pay_amount, currency, platforms,
                           video_length_sec, video_count, deadline, usage_rights)
  select tiny_job, tiny, id, '앱 사용 후기 영상', 'single_ugc', '우리 앱을 써 보고 솔직한 후기를 남겨 주세요.', 5, 'per_video', 30000, 'KRW',
         array['tiktok', 'instagram']::public.platform[], 60, 1, now() + interval '10 days', 'organic'
  from auth.users where email = 'startup@collapia.local';

  insert into public.job_questions (id, job_id, sort_order, kind, label, required, knockout, preset_key)
  values (q_dedicated, canvas_job, 0, 'yes_no', '이 공고 전용 계정을 새로 만들어 운영할 수 있나요?', true, '{"equals": true}', 'dedicated_account');
  insert into public.job_warmup_steps (job_id, sort_order, title, description, require_photo, require_note)
  values (canvas_job, 0, '7일 동안 계정 데우기', '뷰티 영상을 하루 30분씩 보고 좋아요를 눌러 주세요.', true, true);

  perform pg_temp.act_as('brand@collapia.local');
  perform public.publish_job(canvas_job);
  perform public.publish_job(single_job);
  perform pg_temp.act_as('startup@collapia.local');
  perform public.publish_job(tiny_job);

  -- 지원 → (회사가 채팅을 걸어) 채팅방 + 메시지
  perform pg_temp.act_as('creator1@collapia.local');
  application := public.apply_to_job(
    canvas_job,
    array(select id from public.portfolio_items limit 1),
    array['https://drive.google.com/file/d/seed-sample/view'],
    jsonb_build_array(jsonb_build_object('questionId', q_dedicated, 'value', true)),
    '스킨케어 계정을 운영해 본 경험이 있어요.'
  );
  -- 지원은 방을 열지 않는다 (ADR-0020). 시드에서는 회사가 채팅을 걸어 방이 열린 것으로 만든다
  conversation := private.open_conversation(glow, (select id from auth.users where email = 'creator1@collapia.local'), 'direct_request');
  perform public.send_message(conversation, '안녕하세요! 지원했어요.');
  perform pg_temp.act_as('brand@collapia.local');
  perform public.change_application_status(application, 'reviewing');
  perform public.send_message(conversation, '포트폴리오 잘 봤어요. 샘플도 확인해 볼게요.');

  perform set_config('request.jwt.claims', '', true);
end;
$$;
