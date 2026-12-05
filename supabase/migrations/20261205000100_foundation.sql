-- 기반: 기본 권한, 공통 enum, 사용자 프로필, 관리자, 헬퍼 함수
-- 설계: docs/architecture/ARCHITECTURE.md 5·6장, SECURITY.md 3장, ADR-0013

create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------------
-- 기본 권한: 새 테이블·함수는 아무 권한 없이 시작하고, 테이블마다 필요한 것만 grant 한다.
-- (Supabase 기본값은 anon·authenticated 에 모든 권한을 준다)
-- ---------------------------------------------------------------------------
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated;
-- 함수의 PUBLIC 실행 권한은 전역 기본값이라 스키마 단위로는 뺄 수 없다
alter default privileges for role postgres revoke execute on functions from public;

-- RLS 헬퍼처럼 API 로 노출하지 않을 함수는 private 스키마에 둔다 (PostgREST 노출 대상 아님)
create schema if not exists private;
grant usage on schema private to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 공통 enum
-- ---------------------------------------------------------------------------
create type public.account_type as enum ('creator', 'company', 'manager');
create type public.platform as enum ('tiktok', 'instagram', 'youtube', 'facebook', 'naver_clip');
create type public.currency_code as enum ('USD', 'KRW', 'EUR');
create type public.locale_code as enum ('ko', 'en');
create type public.profile_status as enum ('active', 'suspended');

-- ---------------------------------------------------------------------------
-- 공통 함수
-- ---------------------------------------------------------------------------

-- RPC 오류: message 에 ErrorCode(src/shared/lib/action-result.ts) 를 담는다. 서비스 코드가 이 값으로 변환
create function private.raise_app_error(code text, detail text default null)
returns void
language plpgsql
as $$
begin
  raise exception using errcode = 'P0001', message = code, detail = coalesce(detail, '');
end;
$$;

create function private.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 문자열이 uuid 형식이 아니면 null (Storage 경로 검사용)
create function private.try_uuid(value text)
returns uuid
language plpgsql
immutable
as $$
begin
  return value::uuid;
exception when invalid_text_representation then
  return null;
end;
$$;

-- 허용 링크: https + SNS 5종 도메인 (+ 선택적으로 구글 드라이브). 서버는 링크를 가져오지 않는다 (ADR-0011)
create function private.is_allowed_link(url text, allow_sns boolean, allow_drive boolean)
returns boolean
language plpgsql
immutable
as $$
declare
  host text := lower(substring(url from '^https://([^/:?#@]+)(?:[/?#]|$)'));
begin
  if host is null or char_length(url) > 2000 then
    return false;
  end if;
  if allow_drive and host = 'drive.google.com' then
    return true;
  end if;
  if allow_sns then
    return host in ('tiktok.com', 'instagram.com', 'youtube.com', 'youtu.be', 'facebook.com', 'fb.watch', 'naver.com', 'naver.me')
      or host ~ '\.(tiktok\.com|instagram\.com|youtube\.com|facebook\.com|naver\.com)$';
  end if;
  return false;
end;
$$;

-- 원문 언어: 한글이 있으면 ko, 없으면 en (ADR-0017)
create function private.detect_lang(body text)
returns public.locale_code
language sql
immutable
as $$
  select case when body ~ '[가-힣]' then 'ko'::public.locale_code else 'en'::public.locale_code end;
$$;

-- ---------------------------------------------------------------------------
-- profiles: 모든 사용자 공통. 가입 트리거가 빈 행을 만들고 온보딩 RPC 가 채운다
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  account_type public.account_type,
  display_name text check (char_length(display_name) between 1 and 50),
  avatar_path text check (char_length(avatar_path) <= 300),
  country text check (country ~ '^[A-Z]{2}$'),
  languages text[] not null default '{}' check (cardinality(languages) <= 10),
  status public.profile_status not null default 'active',
  suspended_until timestamptz,
  locale public.locale_code not null default 'ko',
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();

alter table public.profiles enable row level security;

-- 가입 시 빈 프로필 (ARCHITECTURE 9장). locale 은 가입 화면 언어를 user_metadata.locale 로 받는다
create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, locale)
  values (
    new.id,
    case when new.raw_user_meta_data ->> 'locale' = 'en' then 'en'::public.locale_code else 'ko'::public.locale_code end
  );
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- admins: 관리자 계정 (account_type 으로 판단하지 않음). 행 추가는 SQL 편집기·service role 로만
-- ---------------------------------------------------------------------------
create table public.admins (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

-- ---------------------------------------------------------------------------
-- 헬퍼 (security definer, search_path 고정). RLS 정책에서 호출
-- ---------------------------------------------------------------------------
create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where profile_id = (select auth.uid()));
$$;

-- 온보딩 완료 + 이메일 인증 + 정지 아님. 공고 작성·지원·채팅 같은 쓰기의 공통 조건
create function private.is_onboarded()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    join auth.users u on u.id = p.id
    where p.id = (select auth.uid())
      and p.onboarded_at is not null
      and p.status = 'active'
      and u.email_confirmed_at is not null
  );
$$;

create function private.is_profile_active(profile uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = profile and status = 'active');
$$;

-- 위 함수는 아래 정책·RPC 에서 쓴다. 정책은 호출자 권한으로 평가되므로 anon 에게도 실행 권한이 필요
grant execute on function
  private.raise_app_error(text, text),
  private.try_uuid(text),
  private.is_allowed_link(text, boolean, boolean),
  private.detect_lang(text),
  private.is_admin(),
  private.is_onboarded(),
  private.is_profile_active(uuid)
to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- profiles 정책: 기본 정보는 누구나, 수정은 본인. account_type·status·onboarded_at 은 컬럼 권한으로 막는다
-- ---------------------------------------------------------------------------
grant select on public.profiles to anon, authenticated;
grant update (display_name, avatar_path, country, languages, locale) on public.profiles to authenticated;

create policy profiles_select on public.profiles
  for select to anon, authenticated
  using (true);

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

grant select on public.admins to authenticated;

create policy admins_select on public.admins
  for select to authenticated
  using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- 연락처 · 관리자 열람 기록 · 경고 · 감사 로그 (SECURITY 8장, API 8장)
-- ---------------------------------------------------------------------------

-- 연락처는 별도 테이블. 본인만 읽고 쓴다. 관리자는 reveal_contact() 로만 (기록 남김, 9단계)
create table public.profile_contacts (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  email text check (char_length(email) <= 320),
  phone text check (char_length(phone) <= 30),
  updated_at timestamptz not null default now()
);

create trigger profile_contacts_set_updated_at before update on public.profile_contacts
  for each row execute function private.set_updated_at();

alter table public.profile_contacts enable row level security;

grant select, insert, update on public.profile_contacts to authenticated;

create policy profile_contacts_select_own on public.profile_contacts
  for select to authenticated
  using (profile_id = (select auth.uid()));

create policy profile_contacts_insert_own on public.profile_contacts
  for insert to authenticated
  with check (profile_id = (select auth.uid()));

create policy profile_contacts_update_own on public.profile_contacts
  for update to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));

create table public.contact_reveal_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id),
  target_profile_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (char_length(reason) between 1 and 500),
  ip inet,
  created_at timestamptz not null default now()
);

alter table public.contact_reveal_logs enable row level security;

grant select on public.contact_reveal_logs to authenticated;

create policy contact_reveal_logs_select_admin on public.contact_reveal_logs
  for select to authenticated
  using ((select private.is_admin()));

create table public.user_warnings (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (char_length(reason) between 1 and 1000),
  report_id uuid,
  issued_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);

create index user_warnings_profile_idx on public.user_warnings (profile_id);

alter table public.user_warnings enable row level security;

grant select on public.user_warnings to authenticated;

create policy user_warnings_select_admin on public.user_warnings
  for select to authenticated
  using ((select private.is_admin()));

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  target_type text not null,
  target_id uuid,
  detail jsonb not null default '{}',
  ip inet,
  created_at timestamptz not null default now()
);

create index audit_logs_created_idx on public.audit_logs (created_at desc);

alter table public.audit_logs enable row level security;

grant select on public.audit_logs to authenticated;

create policy audit_logs_select_admin on public.audit_logs
  for select to authenticated
  using ((select private.is_admin()));
