-- 브랜드(org) · 멤버 · 초대 · 인증 신청 · 웜업 템플릿
-- 설계: ARCHITECTURE 5·6·10장, ADR-0009(인증은 선택 배지), policy/brand-verification.md

create type public.verification_status as enum ('unverified', 'pending', 'verified', 'rejected');
create type public.org_role as enum ('owner', 'admin', 'manager');
create type public.member_status as enum ('invited', 'requested', 'active');
create type public.member_role_title as enum ('employee', 'external_manager');
create type public.invite_status as enum ('pending', 'accepted', 'declined', 'expired');
create type public.verification_method as enum ('domain_email', 'business_registration', 'brand_invite', 'other_proof');
create type public.verification_request_status as enum ('pending', 'approved', 'rejected', 'needs_info');
create type public.verification_approved_via as enum ('admin', 'domain_auto');

-- ---------------------------------------------------------------------------
-- organizations
-- ---------------------------------------------------------------------------
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$'),
  name text not null check (char_length(name) between 1 and 80),
  -- 공백·대소문자 정리. 인증된 org 와 같은 값이면 생성·변경 차단 (트리거)
  name_normalized text generated always as (lower(regexp_replace(name, '\s+', '', 'g'))) stored,
  website text check (website ~ '^https?://' and char_length(website) <= 300),
  logo_path text check (char_length(logo_path) <= 300),
  cover_path text check (char_length(cover_path) <= 300),
  description text check (char_length(description) <= 2000),
  industry text check (char_length(industry) <= 50),
  country text check (country ~ '^[A-Z]{2}$'),
  verification_status public.verification_status not null default 'unverified',
  verified_at timestamptz,
  verified_domain text,
  -- owner 가 없는 동안 편집 권한 (매니저가 먼저 등록한 브랜드)
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index organizations_verified_name_key on public.organizations (name_normalized)
  where verification_status = 'verified';
create index organizations_name_trgm_idx on public.organizations using gin (name extensions.gin_trgm_ops);

create trigger organizations_set_updated_at before update on public.organizations
  for each row execute function private.set_updated_at();

create function private.check_org_name_not_verified_elsewhere()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.organizations o
    where o.name_normalized = lower(regexp_replace(new.name, '\s+', '', 'g'))
      and o.verification_status = 'verified'
      and o.id <> new.id
  ) then
    perform private.raise_app_error('CONFLICT', 'verified organization with the same name exists');
  end if;
  return new;
end;
$$;

create trigger organizations_check_name before insert or update of name on public.organizations
  for each row execute function private.check_org_name_not_verified_elsewhere();

alter table public.organizations enable row level security;

-- ---------------------------------------------------------------------------
-- org_members: 권한은 status='active' 일 때만 (ADR-0009)
-- ---------------------------------------------------------------------------
create table public.org_members (
  org_id uuid not null references public.organizations (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  role public.org_role not null default 'manager',
  role_title public.member_role_title not null default 'employee',
  description text check (char_length(description) <= 300),
  invited_by uuid references public.profiles (id) on delete set null,
  status public.member_status not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (org_id, profile_id)
);

create index org_members_profile_idx on public.org_members (profile_id);

alter table public.org_members enable row level security;

create table public.org_invites (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  email text not null check (char_length(email) <= 320),
  profile_id uuid references public.profiles (id) on delete cascade,
  invited_by uuid not null references public.profiles (id),
  status public.invite_status not null default 'pending',
  expires_at timestamptz not null default now() + interval '14 days',
  created_at timestamptz not null default now()
);

create index org_invites_org_idx on public.org_invites (org_id);
create index org_invites_profile_idx on public.org_invites (profile_id);

alter table public.org_invites enable row level security;

create table public.verification_requests (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  submitted_by uuid not null references public.profiles (id),
  role_title public.member_role_title not null,
  methods public.verification_method[] not null check (cardinality(methods) >= 1),
  evidence_paths text[] not null default '{}' check (cardinality(evidence_paths) <= 5),
  email_domain text check (char_length(email_domain) <= 253),
  note text check (char_length(note) <= 1000),
  status public.verification_request_status not null default 'pending',
  approved_via public.verification_approved_via,
  post_reviewed_at timestamptz,
  reviewed_by uuid references public.profiles (id),
  review_note text check (char_length(review_note) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index verification_requests_org_idx on public.verification_requests (org_id);
create index verification_requests_status_idx on public.verification_requests (status, created_at);

create trigger verification_requests_set_updated_at before update on public.verification_requests
  for each row execute function private.set_updated_at();

alter table public.verification_requests enable row level security;

-- 브랜드 기본 웜업 템플릿 (ADR-0018). steps 는 공고 웜업 단계와 같은 모양의 배열, 최대 10개
create table public.warmup_templates (
  org_id uuid primary key references public.organizations (id) on delete cascade,
  steps jsonb not null default '[]' check (jsonb_typeof(steps) = 'array' and jsonb_array_length(steps) <= 10),
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

create trigger warmup_templates_set_updated_at before update on public.warmup_templates
  for each row execute function private.set_updated_at();

alter table public.warmup_templates enable row level security;

-- ---------------------------------------------------------------------------
-- 헬퍼
-- ---------------------------------------------------------------------------
create function private.is_org_member(org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.org_members
    where org_id = org and profile_id = (select auth.uid()) and status = 'active'
  );
$$;

-- active owner·admin, 또는 owner 가 없는 org 를 만든 사람
create function private.is_org_admin(org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.org_members
    where org_id = org and profile_id = (select auth.uid()) and status = 'active' and role in ('owner', 'admin')
  )
  or exists (
    select 1 from public.organizations o
    where o.id = org
      and o.created_by = (select auth.uid())
      and not exists (select 1 from public.org_members m where m.org_id = o.id and m.role = 'owner' and m.status = 'active')
  );
$$;

create function private.is_verified_org(org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.organizations where id = org and verification_status = 'verified');
$$;

-- 인증된 org 의 active 멤버 (크리에이터 찾기 · 프로필 전체 열람)
create function private.is_verified_brand_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.org_members m
    join public.organizations o on o.id = m.org_id
    where m.profile_id = (select auth.uid()) and m.status = 'active' and o.verification_status = 'verified'
  );
$$;

grant execute on function
  private.is_org_member(uuid),
  private.is_org_admin(uuid),
  private.is_verified_org(uuid),
  private.is_verified_brand_member()
to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 정책
-- ---------------------------------------------------------------------------

-- organizations: 누구나 읽기. 생성은 create_organization RPC (org + 멤버 행). 인증 컬럼은 관리자 함수로만
grant select on public.organizations to anon, authenticated;
grant update (name, website, logo_path, cover_path, description, industry, country) on public.organizations to authenticated;

create policy organizations_select on public.organizations
  for select to anon, authenticated
  using (true);

create policy organizations_update_admin on public.organizations
  for update to authenticated
  using ((select private.is_org_admin(id)) and (select private.is_onboarded()))
  with check ((select private.is_org_admin(id)));

-- org_members: 같은 org 멤버와 본인 행. 연결 요청은 본인이 requested·manager 로만 넣는다
grant select, delete on public.org_members to authenticated;
grant insert (org_id, profile_id, role_title, description, status) on public.org_members to authenticated;
grant update (role_title, description) on public.org_members to authenticated;

create policy org_members_select on public.org_members
  for select to authenticated
  using (profile_id = (select auth.uid()) or (select private.is_org_member(org_id)) or (select private.is_admin()));

create policy org_members_insert_request on public.org_members
  for insert to authenticated
  with check (
    profile_id = (select auth.uid())
    and status = 'requested'
    and (select private.is_onboarded())
  );

create policy org_members_update_own on public.org_members
  for update to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));

-- 탈퇴는 본인, 내보내기는 owner·admin (담당 공고 이관은 removeMember 서비스에서 먼저 처리)
create policy org_members_delete on public.org_members
  for delete to authenticated
  using (profile_id = (select auth.uid()) or (select private.is_org_admin(org_id)));

-- org_invites: owner·admin 이 만들고 취소. 초대받은 본인은 읽기만 (수락은 accept_org_invite RPC)
grant select on public.org_invites to authenticated;
grant insert (org_id, email, profile_id, invited_by) on public.org_invites to authenticated;
grant update (status) on public.org_invites to authenticated;

create policy org_invites_select on public.org_invites
  for select to authenticated
  using (
    (select private.is_org_admin(org_id))
    or profile_id = (select auth.uid())
    or lower(email) = lower((select auth.jwt() ->> 'email'))
  );

create policy org_invites_insert_admin on public.org_invites
  for insert to authenticated
  with check ((select private.is_org_admin(org_id)) and invited_by = (select auth.uid()) and (select private.is_onboarded()));

create policy org_invites_update_admin on public.org_invites
  for update to authenticated
  using ((select private.is_org_admin(org_id)))
  with check ((select private.is_org_admin(org_id)) and status = 'expired');

-- verification_requests: 그 org 멤버가 신청, 승인·반려는 관리자 함수(service role)
grant select on public.verification_requests to authenticated;
grant insert (org_id, submitted_by, role_title, methods, evidence_paths, email_domain, note) on public.verification_requests to authenticated;

create policy verification_requests_select on public.verification_requests
  for select to authenticated
  using ((select private.is_org_member(org_id)) or (select private.is_admin()));

create policy verification_requests_insert_member on public.verification_requests
  for insert to authenticated
  with check (
    (select private.is_org_member(org_id))
    and submitted_by = (select auth.uid())
    and (select private.is_onboarded())
  );

-- warmup_templates: 그 org 멤버
grant select, insert, update on public.warmup_templates to authenticated;

create policy warmup_templates_select on public.warmup_templates
  for select to authenticated
  using ((select private.is_org_member(org_id)));

create policy warmup_templates_insert on public.warmup_templates
  for insert to authenticated
  with check ((select private.is_org_member(org_id)) and (select private.is_onboarded()));

create policy warmup_templates_update on public.warmup_templates
  for update to authenticated
  using ((select private.is_org_member(org_id)) and (select private.is_onboarded()))
  with check ((select private.is_org_member(org_id)));
