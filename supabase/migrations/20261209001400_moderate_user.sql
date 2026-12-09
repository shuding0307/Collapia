-- 회원 관리 (API 3-9 moderateUser · revealUserContact, spec/admin A4). 관리자만, 모두 audit_logs 에 남긴다.
--   moderate_user        warn 경고 / suspend 이용 정지(7일 · 30일 · 기간 없음) / unsuspend 정지 해제 / revoke_verification 인증 취소
--   reveal_user_contact  연락처 열람. 사유 필수(200자까지), 관리자당 시간당 20회, contact_reveal_logs 에 기록
-- 경고·정지의 사유는 회원에게 알림으로 그대로 간다 (신고 처리와 달리 신고자가 없어서 가릴 것이 없다).
-- 관리자 MFA(aal2) 확인은 MFA 등록 화면이 생길 때 같이 건다 (SECURITY 7장).

create function public.moderate_user(
  p_user_id uuid,
  p_action text,
  p_note text default null,
  p_suspend_days integer default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  target public.profiles;
  note_text text := nullif(trim(p_note), '');
  org_ids uuid[];
begin
  if not private.is_admin() then
    perform private.raise_app_error('FORBIDDEN');
  end if;
  if p_action not in ('warn', 'suspend', 'unsuspend', 'revoke_verification') then
    perform private.raise_app_error('VALIDATION_FAILED', 'action');
  end if;
  select * into target from public.profiles where id = p_user_id for update;
  if not found then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  -- 관리자 계정은 이 화면에서 처리하지 않는다
  if p_user_id = uid or exists (select 1 from public.admins where profile_id = p_user_id) then
    perform private.raise_app_error('INVALID_TRANSITION', 'admin');
  end if;
  if p_action <> 'unsuspend' and (note_text is null or char_length(note_text) > 500) then
    perform private.raise_app_error('VALIDATION_FAILED', 'note');
  end if;
  if p_action = 'suspend' and p_suspend_days is not null and p_suspend_days not in (7, 30) then
    perform private.raise_app_error('VALIDATION_FAILED', 'duration');
  end if;

  if p_action in ('warn', 'suspend') and target.status <> 'active' then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;
  if p_action = 'unsuspend' and target.status <> 'suspended' then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;

  if p_action = 'warn' then
    insert into public.user_warnings (profile_id, reason, issued_by) values (p_user_id, note_text, uid);
    perform private.notify(array[p_user_id], 'account.warned', null, jsonb_build_object('note', note_text));
  elsif p_action = 'suspend' then
    update public.profiles
    set status = 'suspended',
        suspended_until = case when p_suspend_days is null then null else now() + make_interval(days => p_suspend_days) end
    where id = p_user_id;
    perform private.notify(array[p_user_id], 'account.suspended', null,
      jsonb_build_object('days', p_suspend_days, 'note', note_text));
  elsif p_action = 'unsuspend' then
    update public.profiles set status = 'active', suspended_until = null where id = p_user_id;
  else
    -- 그 회원이 속한 인증된 브랜드의 배지를 취소한다
    select coalesce(array_agg(o.id), '{}') into org_ids
    from public.org_members m
    join public.organizations o on o.id = m.org_id
    where m.profile_id = p_user_id and m.status = 'active' and o.verification_status = 'verified';
    if cardinality(org_ids) = 0 then
      perform private.raise_app_error('INVALID_TRANSITION');
    end if;
    update public.organizations
    set verification_status = 'unverified', verified_at = null, verified_domain = null
    where id = any (org_ids);
    update public.verification_requests
    set status = 'revoked', reviewed_by = uid, review_note = note_text, post_reviewed_at = now()
    where org_id = any (org_ids) and status = 'approved';
    perform private.notify(array[p_user_id], 'verification.revoked', '/me/verify',
      jsonb_build_object('org_id', org_ids[1], 'note', note_text));
  end if;

  insert into public.audit_logs (actor_id, action, target_type, target_id, detail)
  values (uid, 'user.' || p_action, 'user', p_user_id,
    jsonb_strip_nulls(jsonb_build_object('note', note_text, 'suspend_days', p_suspend_days, 'org_ids', org_ids)));
end;
$$;

grant execute on function public.moderate_user(uuid, text, text, integer) to authenticated;

create function public.reveal_user_contact(p_user_id uuid, p_reason text)
returns table (email text, phone text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  reason_text text := nullif(trim(p_reason), '');
begin
  if not private.is_admin() then
    perform private.raise_app_error('FORBIDDEN');
  end if;
  if reason_text is null or char_length(reason_text) > 200 then
    perform private.raise_app_error('VALIDATION_FAILED', 'reason');
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if (select count(*) from public.contact_reveal_logs
      where admin_id = uid and created_at > now() - interval '1 hour') >= 20 then
    perform private.raise_app_error('RATE_LIMITED');
  end if;

  insert into public.contact_reveal_logs (admin_id, target_profile_id, reason) values (uid, p_user_id, reason_text);
  insert into public.audit_logs (actor_id, action, target_type, target_id, detail)
  values (uid, 'user.reveal_contact', 'user', p_user_id, jsonb_build_object('reason', reason_text));

  return query
    select coalesce(c.email, u.email::text), c.phone
    from auth.users u
    left join public.profile_contacts c on c.profile_id = u.id
    where u.id = p_user_id;
end;
$$;

grant execute on function public.reveal_user_contact(uuid, text) to authenticated;

-- 회원 목록(A4)이 service role 로 읽는다: 이메일·가입 경로·활동 수. anon·authenticated 에는 실행 권한이 없다 (기본 권한)
create function public.admin_user_facts(p_user_ids uuid[])
returns table (
  user_id uuid,
  email text,
  provider text,
  jobs integer,
  drafts integer,
  applications integer,
  selections integer,
  chat_rooms integer,
  reports_received integer
)
language sql
stable
security definer
set search_path = ''
as $$
  with received as (
    select s.person_id, count(*)::integer as total
    from public.reports r, private.report_subject(r) s
    where s.person_id = any (p_user_ids)
    group by s.person_id
  )
  select
    p.id,
    u.email::text,
    coalesce((select i.provider from auth.identities i where i.user_id = p.id order by i.created_at limit 1), 'email'),
    (select count(*)::integer from public.jobs j where j.posted_by = p.id and j.status <> 'draft'),
    (select count(*)::integer from public.jobs j where j.posted_by = p.id and j.status = 'draft'),
    (select count(*)::integer from public.applications a where a.creator_id = p.id),
    (select count(*)::integer from public.applications a where a.status = 'selected'
       and (a.creator_id = p.id or a.job_id in (select j.id from public.jobs j where j.posted_by = p.id))),
    (select count(*)::integer from public.conversations c where c.creator_id = p.id or c.requested_by = p.id),
    coalesce((select total from received where person_id = p.id), 0)
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.id = any (p_user_ids);
$$;
