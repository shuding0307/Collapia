-- 회사 가입에서 "기존 브랜드에 합류"를 고를 수 있게 p_org_join_id 를 받는다 (2026-12-17).
-- 인자가 늘어 새 함수로 바꾼다 (옛 함수는 지우고 권한을 다시 준다).
drop function public.complete_onboarding(public.account_type, text, text, text[], jsonb, text, text, text[], text, text, text, text, text, public.manager_type, inet, text);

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
  p_user_agent text default null,
  p_org_join_id uuid default null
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
  elsif p_account_type = 'company' and p_org_join_id is not null then
    -- 기존 브랜드에 합류: 요청만 남기고, 그 브랜드의 owner·admin 이 accept_member 로 수락하면 사원(manager·employee)이 된다
    if not exists (select 1 from public.organizations where id = p_org_join_id) then
      perform private.raise_app_error('NOT_FOUND', 'org');
    end if;
    insert into public.org_members (org_id, profile_id, role, role_title, status)
    values (p_org_join_id, uid, 'manager', 'employee', 'requested');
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

grant execute on function public.complete_onboarding(public.account_type, text, text, text[], jsonb, text, text, text[], text, text, text, text, text, public.manager_type, inet, text, uuid) to authenticated;
