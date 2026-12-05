-- RPC (1): 공통 헬퍼 · 알림 · 온보딩 · 브랜드 · 공고
-- 규칙: security definer + search_path '' + 함수 안에서 auth.uid() 로 권한 재확인 (SECURITY 3장)
-- 오류는 message 에 ErrorCode 를 담아 raise (private.raise_app_error)

-- ---------------------------------------------------------------------------
-- 공통 헬퍼
-- ---------------------------------------------------------------------------

-- 쓰기 RPC 의 첫 줄: 로그인 · 정지 · 이메일 인증 · 온보딩을 차례로 확인하고 사용자 id 를 돌려준다
create function private.require_active_user(require_onboarding boolean default true)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  p public.profiles;
begin
  if uid is null then
    perform private.raise_app_error('UNAUTHENTICATED');
  end if;
  select * into p from public.profiles where id = uid;
  if not found then
    perform private.raise_app_error('UNAUTHENTICATED');
  end if;
  if p.status <> 'active' then
    perform private.raise_app_error('FORBIDDEN', 'account suspended');
  end if;
  if not exists (select 1 from auth.users where id = uid and email_confirmed_at is not null) then
    perform private.raise_app_error('EMAIL_NOT_VERIFIED');
  end if;
  if require_onboarding and p.onboarded_at is null then
    perform private.raise_app_error('ONBOARDING_REQUIRED');
  end if;
  return uid;
end;
$$;

create function private.notification_category_for(type text)
returns public.notification_category
language sql
immutable
as $$
  select case
    when type in ('application.received', 'application.status_changed', 'offer.received', 'chat_request.received',
                  'chat_request.expiring', 'job.matched', 'job.deadline_soon') then 'job_info'::public.notification_category
    when type like 'promo.%' then 'marketing'::public.notification_category
    when type like 'consent.%' then 'legal'::public.notification_category
    else 'essential'::public.notification_category
  end;
$$;

-- 모든 알림의 단일 입구 (NOTIFICATIONS 3장). 서비스 안 알림 + 외부 채널 발송 대기열을 같은 트랜잭션에 기록
-- MVP 외부 채널은 받은 채팅 요청 메일뿐 (ADR-0012). 동의·설정 확인은 발송 Edge Function 이 한다
create function private.notify(recipients uuid[], type text, link text default null, payload jsonb default '{}')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  category public.notification_category := private.notification_category_for(type);
  recipient uuid;
  notification_id uuid;
begin
  for recipient in select distinct r from unnest(recipients) as r where r is not null loop
    insert into public.notifications (user_id, type, category, link, payload)
    values (recipient, type, category, link, payload)
    returning id into notification_id;

    if type in ('chat_request.received') then
      insert into public.notification_outbox (notification_id, user_id, type, category, payload)
      values (notification_id, recipient, type, category, payload);
    end if;
  end loop;
end;
$$;

create function private.org_member_ids(org uuid)
returns uuid[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(profile_id), '{}') from public.org_members where org_id = org and status = 'active';
$$;

-- 브랜드 ↔ 크리에이터 방을 열거나 이어서 쓴다 (ADR-0015). 거절·만료된 방은 다시 active, 차단된 방이면 FORBIDDEN
create function private.open_conversation(org uuid, creator uuid, origin public.conversation_origin)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  conversation_id uuid;
begin
  insert into public.conversations (org_id, creator_id, origin, status)
  values (org, creator, origin, 'active')
  on conflict (org_id, creator_id) do update
    set status = 'active', expires_at = null
    where public.conversations.blocked_by is null
  returning id into conversation_id;

  if conversation_id is null then
    perform private.raise_app_error('FORBIDDEN', 'conversation is blocked');
  end if;
  return conversation_id;
end;
$$;

create function private.post_message(
  conversation uuid,
  sender uuid,
  kind public.message_kind,
  body text default null,
  job uuid default null,
  application uuid default null,
  meta jsonb default '{}',
  attachments jsonb default '[]'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  message_id uuid;
begin
  insert into public.messages (conversation_id, sender_id, kind, body, lang, job_id, application_id, meta, attachments)
  values (
    conversation, sender, kind, body,
    case when body is null then null else private.detect_lang(body) end,
    job, application, meta, attachments
  )
  returning id into message_id;

  update public.conversations set last_message_at = now() where id = conversation;
  return message_id;
end;
$$;

-- 브랜드 주소용 slug: 영문·숫자는 살리고 나머지는 하이픈, 겹치면 뒤에 짧은 난수
create function private.generate_org_slug(name text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  base text := trim(both '-' from regexp_replace(lower(name), '[^a-z0-9]+', '-', 'g'));
  candidate text;
begin
  base := left(base, 30);
  if char_length(base) < 3 then
    base := 'brand';
  end if;
  candidate := base;
  while exists (select 1 from public.organizations where slug = candidate) loop
    candidate := base || '-' || substr(md5(random()::text), 1, 6);
  end loop;
  return candidate;
end;
$$;

-- ---------------------------------------------------------------------------
-- 온보딩: 역할 · 정보 · 동의를 한 번에 저장 (API 3-1 completeOnboarding)
-- ---------------------------------------------------------------------------
create function public.complete_onboarding(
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
    if p_handle is null then
      perform private.raise_app_error('VALIDATION_FAILED', 'handle');
    end if;
    insert into public.creator_profiles (profile_id, handle, categories)
    values (uid, lower(p_handle), coalesce(p_categories, '{}'));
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

-- ---------------------------------------------------------------------------
-- 브랜드 · 멤버 (API 3-3)
-- ---------------------------------------------------------------------------

-- 브랜드 생성: 회사는 owner, 매니저(manager_profiles 가 있는 사람)는 manager 로 등록. 상태는 unverified
create function public.create_organization(
  p_name text,
  p_website text default null,
  p_industry text default null,
  p_country text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  is_manager boolean := exists (select 1 from public.manager_profiles where profile_id = uid);
  new_org_id uuid;
begin
  if private.is_creator() then
    perform private.raise_app_error('FORBIDDEN');
  end if;

  insert into public.organizations (slug, name, website, industry, country, created_by)
  values (private.generate_org_slug(p_name), p_name, p_website, p_industry, p_country, uid)
  returning id into new_org_id;

  insert into public.org_members (org_id, profile_id, role, role_title, status, accepted_at)
  values (
    new_org_id, uid,
    case when is_manager then 'manager'::public.org_role else 'owner'::public.org_role end,
    case when is_manager then 'external_manager'::public.member_role_title else 'employee'::public.member_role_title end,
    'active', now()
  );
  return new_org_id;
end;
$$;

-- 연결 요청(requested) 수락: 그 org 의 owner·admin 만
create function public.accept_member(p_org_id uuid, p_profile_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
begin
  if not private.is_org_admin(p_org_id) then
    perform private.raise_app_error('FORBIDDEN');
  end if;

  update public.org_members
  set status = 'active', accepted_at = now(), invited_by = coalesce(invited_by, uid)
  where org_id = p_org_id and profile_id = p_profile_id and status = 'requested';

  if not found then
    perform private.raise_app_error('NOT_FOUND');
  end if;

  perform private.notify(array[p_profile_id], 'member.accepted', null, jsonb_build_object('org_id', p_org_id));
end;
$$;

-- 초대 수락·거절. 수락하면 active 멤버가 되고, 인증된 브랜드면 인증도 그대로 따라온다 (인증은 org 단위)
create function public.accept_org_invite(p_invite_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  user_email text := (select email from auth.users where id = uid);
  invite public.org_invites;
begin
  select * into invite from public.org_invites where id = p_invite_id for update;
  if not found or not (invite.profile_id = uid or lower(invite.email) = lower(user_email)) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if invite.status <> 'pending' or invite.expires_at < now() then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;

  update public.org_invites
  set status = case when p_accept then 'accepted'::public.invite_status else 'declined'::public.invite_status end,
      profile_id = uid
  where id = p_invite_id;

  if p_accept then
    insert into public.org_members (org_id, profile_id, role, role_title, invited_by, status, accepted_at)
    values (invite.org_id, uid, 'manager', 'external_manager', invite.invited_by, 'active', now())
    on conflict (org_id, profile_id) do update
      set status = 'active', accepted_at = now(), invited_by = excluded.invited_by;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 공고 (API 3-5)
-- ---------------------------------------------------------------------------

-- 게시: 필수 항목 검사 + 미인증 org 는 동시 open 3개 제한 (org 행 잠금으로 동시 게시 경쟁 방지)
create function public.publish_job(p_job_id uuid)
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
  if cardinality(job.platforms) = 0 then missing := array_append(missing, 'platforms'); end if;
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

-- 마감: open → closed, 진행 중 지원자에게 안내
create function public.close_job(p_job_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  job public.jobs;
begin
  select * into job from public.jobs where id = p_job_id for update;
  if not found or not private.is_org_member(job.org_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if job.status <> 'open' then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;

  update public.jobs set status = 'closed', closed_at = now() where id = p_job_id;

  perform private.notify(
    (select coalesce(array_agg(creator_id), '{}') from public.applications
     where job_id = p_job_id and status in ('applied', 'reviewing')),
    'job.closed', '/jobs/' || p_job_id, jsonb_build_object('job_id', p_job_id)
  );
end;
$$;

-- 브랜드 멤버용 질문 조회 (knockout 포함). 크리에이터는 job_questions 를 직접 읽고 knockout 은 받지 못한다
create function public.get_job_questions_for_brand(p_job_id uuid)
returns setof public.job_questions
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_job_org_member(p_job_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  return query select * from public.job_questions where job_id = p_job_id order by sort_order, created_at;
end;
$$;

grant execute on function
  private.require_active_user(boolean),
  private.notification_category_for(text)
to authenticated, service_role;

grant execute on function
  public.complete_onboarding(public.account_type, text, text, text[], jsonb, text, text, text[], text, text, text, text, text, public.manager_type, inet, text),
  public.create_organization(text, text, text, text),
  public.accept_member(uuid, uuid),
  public.accept_org_invite(uuid, boolean),
  public.publish_job(uuid),
  public.close_job(uuid),
  public.get_job_questions_for_brand(uuid)
to authenticated;
