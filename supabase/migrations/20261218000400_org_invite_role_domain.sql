-- 회사 계정 권한 3차 (2026-12-18): 초대할 때 역할 고르기, 인증 도메인이 있으면 회사 이메일 확인, 도메인이 없으면 owner 만 수락.
-- · 초대 역할: external_manager(외부 담당 매니저, 기본) | employee(사원). 둘 다 org 권한은 manager.
-- · 사원은 브랜드에 인증 도메인(verified_domain)이 있으면 그 도메인 이메일 계정만 들어올 수 있다.
-- · 인증 도메인이 없는 브랜드는 사원 합류 요청을 owner 만 수락한다 (owner 가 없으면 만든 사람).

alter table public.org_invites
  add column role_title public.member_role_title not null default 'external_manager';
grant insert (role_title) on public.org_invites to authenticated;

-- 이 사람의 가입 이메일이 브랜드 인증 도메인에 속하는가. 도메인이 없으면 true (확인할 게 없음)
create function private.email_in_org_domain(org uuid, person uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select o.verified_domain is null
            or lower(split_part((select u.email from auth.users u where u.id = person), '@', 2)) = lower(o.verified_domain)
     from public.organizations o where o.id = org),
    false);
$$;

-- 사원 합류 요청은 인증 도메인이 있으면 그 도메인 이메일만 넣을 수 있다 (가입 중 합류 · 이후 요청 모두)
create function private.check_employee_request_domain()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'requested' and new.role_title = 'employee' and not private.email_in_org_domain(new.org_id, new.profile_id) then
    perform private.raise_app_error('FORBIDDEN', 'domain_mismatch');
  end if;
  return new;
end;
$$;

create trigger org_members_check_employee_domain before insert on public.org_members
  for each row execute function private.check_employee_request_domain();

-- 합류 요청 수락: 인증 도메인이 없는 브랜드의 사원 요청은 owner 만 (owner 가 있을 때)
create or replace function public.accept_member(p_org_id uuid, p_profile_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  target public.org_members;
begin
  if not private.is_org_admin(p_org_id) then
    perform private.raise_app_error('FORBIDDEN');
  end if;

  select * into target from public.org_members
  where org_id = p_org_id and profile_id = p_profile_id and status = 'requested' for update;
  if not found then
    perform private.raise_app_error('NOT_FOUND');
  end if;

  if target.role_title = 'employee'
     and (select verified_domain is null from public.organizations where id = p_org_id)
     and exists (select 1 from public.org_members where org_id = p_org_id and role = 'owner' and status = 'active')
     and not exists (select 1 from public.org_members where org_id = p_org_id and profile_id = uid and role = 'owner' and status = 'active') then
    perform private.raise_app_error('FORBIDDEN', 'owner_only');
  end if;

  update public.org_members
  set status = 'active', accepted_at = now(), invited_by = coalesce(invited_by, uid)
  where org_id = p_org_id and profile_id = p_profile_id;

  perform private.notify(array[p_profile_id], 'member.accepted', null, jsonb_build_object('org_id', p_org_id));
end;
$$;

-- 초대 수락: 초대에 적힌 역할로 들어온다. 사원 초대는 인증 도메인 이메일이어야 한다
create or replace function public.accept_org_invite(p_invite_id uuid, p_accept boolean)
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
  if p_accept and invite.role_title = 'employee' and not private.email_in_org_domain(invite.org_id, uid) then
    perform private.raise_app_error('FORBIDDEN', 'domain_mismatch');
  end if;

  update public.org_invites
  set status = case when p_accept then 'accepted'::public.invite_status else 'declined'::public.invite_status end,
      profile_id = uid
  where id = p_invite_id;

  if p_accept then
    insert into public.org_members (org_id, profile_id, role, role_title, invited_by, status, accepted_at)
    values (invite.org_id, uid, 'manager', invite.role_title, invite.invited_by, 'active', now())
    on conflict (org_id, profile_id) do update
      set status = 'active', accepted_at = now(), invited_by = excluded.invited_by, role_title = excluded.role_title;
  end if;
end;
$$;
