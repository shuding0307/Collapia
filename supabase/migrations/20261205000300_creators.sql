-- 크리에이터 · 매니저 프로필, 포트폴리오 링크, 경험, SNS 계정
-- 설계: ARCHITECTURE 5·6장, ADR-0010(색인 범위), ADR-0011(영상은 링크), policy/crawling.md(누가 무엇을 보나)

create type public.face_visibility as enum ('yes', 'no', 'any');
create type public.manager_type as enum ('individual', 'agency');
create type public.portfolio_kind as enum ('upload', 'link');
create type public.portfolio_visibility as enum ('public', 'private');

-- ---------------------------------------------------------------------------
-- creator_profiles: 행이 있으면 크리에이터 (권한은 account_type 이 아니라 역할 행으로 판단)
-- ---------------------------------------------------------------------------
create table public.creator_profiles (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  handle text not null unique check (handle ~ '^[a-z0-9_.]{3,30}$'),
  handle_changed_at timestamptz,
  headline text check (char_length(headline) <= 80),
  bio text check (char_length(bio) <= 1000),
  platforms public.platform[] not null default '{}',
  categories text[] not null default '{}' check (cardinality(categories) <= 10),
  face_visibility public.face_visibility not null default 'any',
  rate_amount bigint check (rate_amount >= 0),
  currency public.currency_code,
  -- 크리에이터 찾기 노출
  is_public boolean not null default true,
  -- 검색엔진 노출 (끄면 noindex·sitemap 제외)
  search_indexable boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((rate_amount is null) = (currency is null))
);

create trigger creator_profiles_set_updated_at before update on public.creator_profiles
  for each row execute function private.set_updated_at();

-- handle 변경은 30일에 1번 (API 3-2)
create function private.limit_handle_change()
returns trigger
language plpgsql
as $$
begin
  if new.handle is distinct from old.handle then
    if old.handle_changed_at is not null and old.handle_changed_at > now() - interval '30 days' then
      perform private.raise_app_error('RATE_LIMITED', 'handle can be changed once every 30 days');
    end if;
    new.handle_changed_at = now();
  end if;
  return new;
end;
$$;

create trigger creator_profiles_limit_handle_change before update of handle on public.creator_profiles
  for each row execute function private.limit_handle_change();

alter table public.creator_profiles enable row level security;

create table public.manager_profiles (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  agency_name text check (char_length(agency_name) <= 80),
  manager_type public.manager_type not null default 'individual',
  countries text[] not null default '{}' check (cardinality(countries) <= 20),
  specialties text[] not null default '{}' check (cardinality(specialties) <= 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger manager_profiles_set_updated_at before update on public.manager_profiles
  for each row execute function private.set_updated_at();

alter table public.manager_profiles enable row level security;

-- ---------------------------------------------------------------------------
-- 포트폴리오 · 경험 · SNS 계정 (프로필 "전체" 정보)
-- ---------------------------------------------------------------------------
create table public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.creator_profiles (profile_id) on delete cascade,
  kind public.portfolio_kind not null default 'link',
  video_path text,
  external_url text,
  thumbnail_path text,
  title text check (char_length(title) <= 100),
  -- SNS 링크일 때 플랫폼, 드라이브면 null
  platform public.platform,
  duration_sec integer check (duration_sec between 1 and 90),
  visibility public.portfolio_visibility not null default 'public',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  -- MVP 는 링크만 (ADR-0011). 직접 업로드를 열 때 이 제약을 바꾼다
  check (kind = 'link' and video_path is null and external_url is not null
         and private.is_allowed_link(external_url, true, true))
);

create index portfolio_items_creator_idx on public.portfolio_items (creator_id, sort_order);

alter table public.portfolio_items enable row level security;

create table public.creator_experiences (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.creator_profiles (profile_id) on delete cascade,
  company_name text not null check (char_length(company_name) between 1 and 100),
  project_name text check (char_length(project_name) <= 100),
  start_month date not null check (extract(day from start_month) = 1),
  end_month date check (extract(day from end_month) = 1),
  is_current boolean not null default false,
  description text check (char_length(description) <= 1000),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  check (end_month is null or end_month >= start_month),
  check (not is_current or end_month is null)
);

create index creator_experiences_creator_idx on public.creator_experiences (creator_id);

alter table public.creator_experiences enable row level security;

create table public.social_accounts (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.creator_profiles (profile_id) on delete cascade,
  platform public.platform not null,
  url text not null check (private.is_allowed_link(url, true, false)),
  label text check (char_length(label) <= 30),
  description text check (char_length(description) <= 200),
  is_dedicated_app_account boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index social_accounts_creator_idx on public.social_accounts (creator_id);

alter table public.social_accounts enable row level security;

create table public.experience_social_accounts (
  experience_id uuid not null references public.creator_experiences (id) on delete cascade,
  social_account_id uuid not null references public.social_accounts (id) on delete cascade,
  primary key (experience_id, social_account_id)
);

create index experience_social_accounts_account_idx on public.experience_social_accounts (social_account_id);

alter table public.experience_social_accounts enable row level security;

-- 개수 상한 (API 3-2: 경험 30개, 경험당 SNS 계정 10개)
create function private.limit_rows()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  max_rows integer := tg_argv[1]::integer;
  column_name text := tg_argv[0];
  current_count integer;
begin
  execute format('select count(*) from %I.%I where %I::text = $1', tg_table_schema, tg_table_name, column_name)
    into current_count
    using (to_jsonb(new) ->> column_name);
  if current_count >= max_rows then
    perform private.raise_app_error('VALIDATION_FAILED', format('%s allows at most %s rows', tg_table_name, max_rows));
  end if;
  return new;
end;
$$;

create trigger creator_experiences_limit before insert on public.creator_experiences
  for each row execute function private.limit_rows('creator_id', '30');
create trigger portfolio_items_limit before insert on public.portfolio_items
  for each row execute function private.limit_rows('creator_id', '50');
create trigger social_accounts_limit before insert on public.social_accounts
  for each row execute function private.limit_rows('creator_id', '20');
create trigger experience_social_accounts_limit before insert on public.experience_social_accounts
  for each row execute function private.limit_rows('experience_id', '10');

-- 경험과 SNS 계정은 같은 크리에이터 것끼리만 연결
create function private.check_experience_account_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select creator_id from public.creator_experiences where id = new.experience_id)
     is distinct from (select creator_id from public.social_accounts where id = new.social_account_id) then
    perform private.raise_app_error('VALIDATION_FAILED', 'experience and social account must belong to the same creator');
  end if;
  return new;
end;
$$;

create trigger experience_social_accounts_check_owner before insert or update on public.experience_social_accounts
  for each row execute function private.check_experience_account_owner();

-- ---------------------------------------------------------------------------
-- 헬퍼
-- ---------------------------------------------------------------------------
create function private.is_creator()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.creator_profiles where profile_id = (select auth.uid()));
$$;

-- 크리에이터 프로필 "전체"를 볼 수 있는지 (policy/crawling.md):
-- 본인, 관리자, 인증된 회사·매니저, 그리고 이 크리에이터가 지원한 공고의 브랜드 멤버 (인증 여부 무관)
create function private.can_view_full_creator(creator uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  return creator = (select auth.uid())
    or private.is_admin()
    or private.is_verified_brand_member()
    or exists (
      select 1
      from public.applications a
      join public.jobs j on j.id = a.job_id
      join public.org_members m on m.org_id = j.org_id
      where a.creator_id = creator
        and m.profile_id = (select auth.uid())
        and m.status = 'active'
    );
end;
$$;

grant execute on function
  private.is_creator(),
  private.can_view_full_creator(uuid)
to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 정책
-- ---------------------------------------------------------------------------

-- creator_profiles: 기본 정보. is_public 이면 누구나, 아니면 전체 열람 가능한 사람만. 정지된 계정은 숨김
-- 생성은 complete_onboarding RPC
grant select on public.creator_profiles to anon, authenticated;
grant update (handle, headline, bio, platforms, categories, face_visibility, rate_amount, currency, is_public, search_indexable)
  on public.creator_profiles to authenticated;

create policy creator_profiles_select on public.creator_profiles
  for select to anon, authenticated
  using (
    profile_id = (select auth.uid())
    or (select private.is_admin())
    or (private.is_profile_active(profile_id) and (is_public or private.can_view_full_creator(profile_id)))
  );

create policy creator_profiles_update_own on public.creator_profiles
  for update to authenticated
  using (profile_id = (select auth.uid()) and (select private.is_onboarded()))
  with check (profile_id = (select auth.uid()));

grant select on public.manager_profiles to anon, authenticated;
grant update (agency_name, manager_type, countries, specialties) on public.manager_profiles to authenticated;

create policy manager_profiles_select on public.manager_profiles
  for select to anon, authenticated
  using (private.is_profile_active(profile_id) or profile_id = (select auth.uid()));

create policy manager_profiles_update_own on public.manager_profiles
  for update to authenticated
  using (profile_id = (select auth.uid()) and (select private.is_onboarded()))
  with check (profile_id = (select auth.uid()));

-- 포트폴리오: 전체 열람 가능한 사람 + 공개 항목만 (비공개는 본인·관리자)
grant select, delete on public.portfolio_items to authenticated;
grant insert (creator_id, external_url, title, platform, duration_sec, visibility, sort_order) on public.portfolio_items to authenticated;
grant update (title, platform, duration_sec, visibility, sort_order) on public.portfolio_items to authenticated;

create policy portfolio_items_select on public.portfolio_items
  for select to authenticated
  using (
    creator_id = (select auth.uid())
    or (select private.is_admin())
    or (visibility = 'public' and private.is_profile_active(creator_id) and private.can_view_full_creator(creator_id))
  );

create policy portfolio_items_insert_own on public.portfolio_items
  for insert to authenticated
  with check (creator_id = (select auth.uid()) and (select private.is_onboarded()));

create policy portfolio_items_update_own on public.portfolio_items
  for update to authenticated
  using (creator_id = (select auth.uid()) and (select private.is_onboarded()))
  with check (creator_id = (select auth.uid()));

create policy portfolio_items_delete_own on public.portfolio_items
  for delete to authenticated
  using (creator_id = (select auth.uid()));

-- 경험 · SNS 계정: 전체 열람 가능한 사람
grant select, delete on public.creator_experiences to authenticated;
grant insert (creator_id, company_name, project_name, start_month, end_month, is_current, description, sort_order)
  on public.creator_experiences to authenticated;
grant update (company_name, project_name, start_month, end_month, is_current, description, sort_order)
  on public.creator_experiences to authenticated;

create policy creator_experiences_select on public.creator_experiences
  for select to authenticated
  using (private.can_view_full_creator(creator_id) and (creator_id = (select auth.uid()) or private.is_profile_active(creator_id)));

create policy creator_experiences_insert_own on public.creator_experiences
  for insert to authenticated
  with check (creator_id = (select auth.uid()) and (select private.is_onboarded()));

create policy creator_experiences_update_own on public.creator_experiences
  for update to authenticated
  using (creator_id = (select auth.uid()) and (select private.is_onboarded()))
  with check (creator_id = (select auth.uid()));

create policy creator_experiences_delete_own on public.creator_experiences
  for delete to authenticated
  using (creator_id = (select auth.uid()));

grant select, delete on public.social_accounts to authenticated;
grant insert (creator_id, platform, url, label, description, is_dedicated_app_account, sort_order)
  on public.social_accounts to authenticated;
grant update (platform, url, label, description, is_dedicated_app_account, sort_order)
  on public.social_accounts to authenticated;

create policy social_accounts_select on public.social_accounts
  for select to authenticated
  using (private.can_view_full_creator(creator_id) and (creator_id = (select auth.uid()) or private.is_profile_active(creator_id)));

create policy social_accounts_insert_own on public.social_accounts
  for insert to authenticated
  with check (creator_id = (select auth.uid()) and (select private.is_onboarded()));

create policy social_accounts_update_own on public.social_accounts
  for update to authenticated
  using (creator_id = (select auth.uid()) and (select private.is_onboarded()))
  with check (creator_id = (select auth.uid()));

create policy social_accounts_delete_own on public.social_accounts
  for delete to authenticated
  using (creator_id = (select auth.uid()));

grant select, insert, delete on public.experience_social_accounts to authenticated;

create policy experience_social_accounts_select on public.experience_social_accounts
  for select to authenticated
  using (exists (select 1 from public.creator_experiences e where e.id = experience_id));

create policy experience_social_accounts_insert_own on public.experience_social_accounts
  for insert to authenticated
  with check (
    exists (select 1 from public.creator_experiences e where e.id = experience_id and e.creator_id = (select auth.uid()))
    and (select private.is_onboarded())
  );

create policy experience_social_accounts_delete_own on public.experience_social_accounts
  for delete to authenticated
  using (exists (select 1 from public.creator_experiences e where e.id = experience_id and e.creator_id = (select auth.uid())));

-- 크리에이터 프로필 열람 기록 (policy/crawling.md 열람 한도). 기록·조회는 서버 함수(4단계)
create table public.creator_profile_views (
  viewer_id uuid not null references public.profiles (id) on delete cascade,
  creator_id uuid not null references public.creator_profiles (profile_id) on delete cascade,
  viewed_on date not null default current_date,
  first_viewed_at timestamptz not null default now(),
  primary key (viewer_id, viewed_on, creator_id)
);

create index creator_profile_views_creator_idx on public.creator_profile_views (creator_id, viewed_on);

alter table public.creator_profile_views enable row level security;

grant select on public.creator_profile_views to authenticated;

create policy creator_profile_views_select_admin on public.creator_profile_views
  for select to authenticated
  using ((select private.is_admin()));
