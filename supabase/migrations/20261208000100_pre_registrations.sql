-- 사전 신청 (출시 전 모드, NEXT_PUBLIC_PRELAUNCH_MODE). 크리에이터 · 기업 파트너가 출시 안내를 받으려고 남기는 정보.
-- 회원 계정과 따로 둔다. 누구나(anon) 넣을 수만 있고 읽기 · 고치기 · 지우기는 막는다 (관리자는 대시보드 · service role 로 본다).
-- 동의 시각 · 생성 시각은 클라이언트가 정하지 못하게 트리거가 채운다. 보관 기한: 정식 출시 후 6개월 또는 동의 철회 시까지.

-- ---------------------------------------------------------------------------
-- 동의 시각 · 생성 시각을 서버 시간으로 채운다
-- ---------------------------------------------------------------------------
create function private.set_pre_registration_times()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.created_at := now();
  new.privacy_consented_at := now();
  new.marketing_consented_at := case when new.marketing_opt_in then now() end;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 크리에이터 사전 신청
-- ---------------------------------------------------------------------------
create table public.creator_pre_registrations (
  id uuid primary key default gen_random_uuid(),
  -- 이름 또는 활동명
  name text not null check (char_length(btrim(name)) between 1 and 50),
  -- 소문자 · 앞뒤 공백 없이 저장한다 (같은 이메일 두 번 방지)
  email text not null check (
    char_length(email) <= 254
    and email = lower(btrim(email))
    and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  ),
  platforms text[] not null check (
    cardinality(platforms) > 0
    and platforms <@ array['instagram', 'tiktok', 'youtube']::text[]
  ),
  ugc_experience text not null check (ugc_experience in ('experienced', 'none')),
  -- 선택 항목
  face_on_camera text check (face_on_camera in ('available', 'unavailable', 'depends')),
  privacy_consented_at timestamptz not null default now(),
  marketing_opt_in boolean not null default false,
  marketing_consented_at timestamptz,
  consent_version text not null check (char_length(consent_version) between 1 and 40),
  locale text check (locale in ('ko', 'en')),
  created_at timestamptz not null default now(),
  constraint creator_pre_registrations_email_key unique (email),
  check ((marketing_opt_in and marketing_consented_at is not null) or (not marketing_opt_in and marketing_consented_at is null))
);

create trigger creator_pre_registrations_times
  before insert on public.creator_pre_registrations
  for each row execute function private.set_pre_registration_times();

alter table public.creator_pre_registrations enable row level security;

-- 넣기만 연다. 동의 시각 · id · 생성 시각 컬럼은 권한을 주지 않는다 (트리거 · 기본값이 채움)
revoke all on public.creator_pre_registrations from anon, authenticated;
grant insert (name, email, platforms, ugc_experience, face_on_camera, marketing_opt_in, consent_version, locale)
  on public.creator_pre_registrations to anon, authenticated;

create policy creator_pre_registrations_insert on public.creator_pre_registrations
  for insert to anon, authenticated
  with check (privacy_consented_at is not null);

-- ---------------------------------------------------------------------------
-- 기업 파트너 사전 신청
-- ---------------------------------------------------------------------------
create table public.brand_pre_registrations (
  id uuid primary key default gen_random_uuid(),
  company_name text not null check (char_length(btrim(company_name)) between 1 and 100),
  contact_name text not null check (char_length(btrim(contact_name)) between 1 and 50),
  -- 업무용 이메일. 소문자 · 앞뒤 공백 없이 저장한다
  email text not null check (
    char_length(email) <= 254
    and email = lower(btrim(email))
    and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  ),
  -- 선택 항목. 서버가 https:// 를 붙여 저장한다
  website text check (char_length(website) <= 200 and website ~ '^https?://'),
  creator_types text[] not null check (
    cardinality(creator_types) > 0
    and creator_types <@ array['review_unboxing', 'beauty', 'fashion', 'food', 'tech_app', 'lifestyle', 'other']::text[]
  ),
  creator_types_other text check (char_length(creator_types_other) between 1 and 200),
  expected_creators text not null check (expected_creators in ('1_5', '6_20', '21_50', '50_plus', 'undecided')),
  -- 월 기준
  monthly_campaigns text not null check (monthly_campaigns in ('1', '2_3', '4_plus', 'undecided')),
  recruiting_methods text[] not null check (
    cardinality(recruiting_methods) > 0
    and recruiting_methods <@ array['direct_dm', 'agency', 'other_platform', 'none', 'other']::text[]
  ),
  recruiting_methods_other text check (char_length(recruiting_methods_other) between 1 and 200),
  privacy_consented_at timestamptz not null default now(),
  marketing_opt_in boolean not null default false,
  marketing_consented_at timestamptz,
  consent_version text not null check (char_length(consent_version) between 1 and 40),
  locale text check (locale in ('ko', 'en')),
  created_at timestamptz not null default now(),
  constraint brand_pre_registrations_email_key unique (email),
  check ((marketing_opt_in and marketing_consented_at is not null) or (not marketing_opt_in and marketing_consented_at is null))
);

create trigger brand_pre_registrations_times
  before insert on public.brand_pre_registrations
  for each row execute function private.set_pre_registration_times();

alter table public.brand_pre_registrations enable row level security;

revoke all on public.brand_pre_registrations from anon, authenticated;
grant insert (
  company_name, contact_name, email, website, creator_types, creator_types_other,
  expected_creators, monthly_campaigns, recruiting_methods, recruiting_methods_other,
  marketing_opt_in, consent_version, locale
) on public.brand_pre_registrations to anon, authenticated;

create policy brand_pre_registrations_insert on public.brand_pre_registrations
  for insert to anon, authenticated
  with check (privacy_consented_at is not null);
