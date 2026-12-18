-- 합류·연결 요청(requested)이 들어오면 그 브랜드의 owner·admin 에게 알린다 (2026-12-18).
-- 회사 가입의 "기존 브랜드에 합류"와 매니저의 연결 요청이 모두 org_members 에 requested 로 들어오므로 한 곳에서 처리한다.
create function private.notify_member_requested()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requester text;
  admin_ids uuid[];
begin
  select display_name into requester from public.profiles where id = new.profile_id;
  select coalesce(array_agg(profile_id), '{}') into admin_ids
  from public.org_members
  where org_id = new.org_id and status = 'active' and role in ('owner', 'admin');

  perform private.notify(
    admin_ids,
    'member.requested',
    '/studio/brands/' || new.org_id || '/managers',
    jsonb_build_object('org_id', new.org_id, 'name', coalesce(requester, ''))
  );
  return new;
end;
$$;

create trigger org_members_notify_requested
after insert on public.org_members
for each row
when (new.status = 'requested')
execute function private.notify_member_requested();
