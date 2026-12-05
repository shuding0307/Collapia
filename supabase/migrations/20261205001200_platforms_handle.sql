-- 플랫폼 3개로 축소 · 공고 기타 플랫폼 · 계정 설명 300자 · 크리에이터 handle 자동 생성 (2026-12-05 결정)
-- 결정: docs/policy/README.md 결정 기록. 클라우드 collapia-dev 에는 아직 사용자 데이터가 없다

-- ---------------------------------------------------------------------------
-- platform: TikTok · Instagram · YouTube 만. Facebook · 네이버 클립은 뺀다
-- (공고는 jobs.other_platforms 에 직접 입력할 수 있다)
-- ---------------------------------------------------------------------------
alter type public.platform rename to platform_old;
create type public.platform as enum ('tiktok', 'instagram', 'youtube');

alter table public.creator_profiles alter column platforms drop default;
alter table public.creator_profiles alter column platforms type public.platform[] using platforms::text[]::public.platform[];
alter table public.creator_profiles alter column platforms set default '{}';

alter table public.jobs alter column platforms drop default;
alter table public.jobs alter column platforms type public.platform[] using platforms::text[]::public.platform[];
alter table public.jobs alter column platforms set default '{}';

alter table public.portfolio_items alter column platform type public.platform using platform::text::public.platform;
alter table public.social_accounts alter column platform type public.platform using platform::text::public.platform;
alter table public.job_warmup_steps alter column platform type public.platform using platform::text::public.platform;
alter table public.collaboration_steps alter column platform type public.platform using platform::text::public.platform;
alter table public.application_portfolio_items alter column platform_snapshot type public.platform using platform_snapshot::text::public.platform;

drop type public.platform_old;

-- 허용 링크: https + TikTok · Instagram · YouTube (+ 선택적으로 구글 드라이브)
create or replace function private.is_allowed_link(url text, allow_sns boolean, allow_drive boolean)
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
    return host in ('tiktok.com', 'instagram.com', 'youtube.com', 'youtu.be')
      or host ~ '\.(tiktok\.com|instagram\.com|youtube\.com)$';
  end if;
  return false;
end;
$$;

-- ---------------------------------------------------------------------------
-- 공고 기타 플랫폼: 목록에 없는 플랫폼을 직접 입력 (최대 3개, 각 30자)
-- ---------------------------------------------------------------------------
create function private.text_items_within(items text[], max_length integer)
returns boolean
language sql
immutable
as $$
  select coalesce(bool_and(char_length(trim(item)) between 1 and max_length), true) from unnest(items) as item;
$$;

grant execute on function private.text_items_within(text[], integer) to anon, authenticated, service_role;

alter table public.jobs
  add column other_platforms text[] not null default '{}'
  check (cardinality(other_platforms) <= 3 and private.text_items_within(other_platforms, 30));

grant insert (other_platforms), update (other_platforms) on public.jobs to authenticated;

create or replace function public.publish_job(p_job_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  job public.jobs;
  org public.organizations;
  missing text[] := '{}';
begin
  select * into job from public.jobs where id = p_job_id for update;
  if not found or not private.is_org_member(job.org_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if job.status <> 'draft' then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;

  if coalesce(trim(job.title), '') = '' then missing := array_append(missing, 'title'); end if;
  if job.job_type is null then missing := array_append(missing, 'job_type'); end if;
  if coalesce(trim(job.brief), '') = '' then missing := array_append(missing, 'brief'); end if;
  if job.headcount is null then missing := array_append(missing, 'headcount'); end if;
  if job.pay_type is null then missing := array_append(missing, 'pay_type'); end if;
  if job.pay_amount is null then missing := array_append(missing, 'pay_amount'); end if;
  if job.currency is null then missing := array_append(missing, 'currency'); end if;
  if job.video_length_sec is null then missing := array_append(missing, 'video_length_sec'); end if;
  if job.video_count is null then missing := array_append(missing, 'video_count'); end if;
  if cardinality(job.platforms) = 0 and cardinality(job.other_platforms) = 0 then missing := array_append(missing, 'platforms'); end if;
  if job.usage_rights is null then missing := array_append(missing, 'usage_rights'); end if;
  if not job.is_rolling and (job.deadline is null or job.deadline <= now()) then missing := array_append(missing, 'deadline'); end if;
  if cardinality(missing) > 0 then
    perform private.raise_app_error('VALIDATION_FAILED', array_to_string(missing, ','));
  end if;

  select * into org from public.organizations where id = job.org_id for update;
  if org.verification_status <> 'verified' and (
    select count(*) from public.jobs
    where org_id = job.org_id and status = 'open' and hidden_at is null
  ) >= 3 then
    perform private.raise_app_error('ORG_POST_LIMIT');
  end if;

  update public.jobs
  set status = 'open', published_at = coalesce(published_at, now())
  where id = p_job_id;
end;
$$;


-- ---------------------------------------------------------------------------
-- SNS 계정 설명 300자
-- ---------------------------------------------------------------------------
alter table public.social_accounts drop constraint social_accounts_description_check;
alter table public.social_accounts add constraint social_accounts_description_check check (char_length(description) <= 300);

-- ---------------------------------------------------------------------------
-- 크리에이터 handle 자동 생성: 활동명의 영문·숫자·_·. 만 남기고, 짧거나 겹치면 뒤에 난수
-- ---------------------------------------------------------------------------
create function private.generate_handle(display_name text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  base text := left(regexp_replace(lower(coalesce(display_name, '')), '[^a-z0-9_.]+', '', 'g'), 20);
  candidate text;
begin
  if char_length(base) < 3 then
    base := 'creator';
  end if;
  candidate := base;
  while exists (select 1 from public.creator_profiles where handle = candidate) loop
    candidate := base || '_' || substr(md5(random()::text), 1, 6);
  end loop;
  return candidate;
end;
$$;

create or replace function public.complete_onboarding(
  p_account_type public.account_type,
  p_display_name text,
  p_country text,
  p_languages text[],
  p_consents jsonb,
  p_document_version text,
  p_handle text default null,
  p_categories text[] default '{}',
  p_org_name text default null,
  p_org_website text default null,
  p_org_industry text default null,
  p_org_country text default null,
  p_agency_name text default null,
  p_manager_type public.manager_type default 'individual',
  p_ip inet default null,
  p_user_agent text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user(false);
  required_consent text;
  consent record;
  new_org_id uuid;
begin
  if exists (select 1 from public.profiles where id = uid and onboarded_at is not null) then
    perform private.raise_app_error('CONFLICT', 'already onboarded');
  end if;

  foreach required_consent in array array['age_14', 'terms', 'privacy', 'overseas_transfer'] loop
    if coalesce((p_consents ->> required_consent)::boolean, false) is not true then
      perform private.raise_app_error('CONSENT_REQUIRED', required_consent);
    end if;
  end loop;

  update public.profiles
  set account_type = p_account_type,
      display_name = p_display_name,
      country = p_country,
      languages = coalesce(p_languages, '{}'),
      onboarded_at = now()
  where id = uid;

  if p_account_type = 'creator' then
    -- handle 은 입력하지 않으면 활동명으로 만든다. 나중에 프로필에서 바꿀 수 있다 (2026-12-05)
    insert into public.creator_profiles (profile_id, handle, categories)
    values (uid, coalesce(lower(p_handle), private.generate_handle(p_display_name)), coalesce(p_categories, '{}'));
  elsif p_account_type = 'company' then
    if p_org_name is null then
      perform private.raise_app_error('VALIDATION_FAILED', 'org_name');
    end if;
    insert into public.organizations (slug, name, website, industry, country, created_by)
    values (private.generate_org_slug(p_org_name), p_org_name, p_org_website, p_org_industry, coalesce(p_org_country, p_country), uid)
    returning id into new_org_id;
    insert into public.org_members (org_id, profile_id, role, role_title, status, accepted_at)
    values (new_org_id, uid, 'owner', 'employee', 'active', now());
  elsif p_account_type = 'manager' then
    insert into public.manager_profiles (profile_id, agency_name, manager_type)
    values (uid, p_agency_name, coalesce(p_manager_type, 'individual'));
  end if;

  for consent in select key, value from jsonb_each(p_consents) loop
    insert into public.consent_records (user_id, consent_type, granted, document_version, source, ip, user_agent)
    values (uid, consent.key::public.consent_type, (consent.value)::text::boolean, p_document_version, 'signup', p_ip, p_user_agent);
  end loop;

  insert into public.notification_preferences (user_id, "group", in_app, email)
  values (uid, 'progress', true, true), (uid, 'account', true, true)
  on conflict do nothing;
exception
  when unique_violation then
    perform private.raise_app_error('CONFLICT', 'handle or organization already exists');
end;
$$;

