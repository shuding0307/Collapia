-- 채팅 요청 알림 링크를 실제 채팅 경로(/messages/<id>)로 고친다. 이전 링크 /me/messages · /studio/messages 는 없는 경로였다.
-- 시그니처·반환값은 그대로라서 create or replace 로 바꾼다 (권한 grant 도 유지). 함수 본문은 링크 말고 그대로.

create or replace function public.send_chat_request(p_org_id uuid, p_creator_id uuid, p_message text, p_job_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  conversation public.conversations;
begin
  if not private.is_org_member(p_org_id) then
    perform private.raise_app_error('FORBIDDEN');
  end if;
  if not private.is_verified_org(p_org_id) then
    perform private.raise_app_error('ORG_NOT_VERIFIED');
  end if;
  if coalesce(trim(p_message), '') = '' or char_length(p_message) > 1000 then
    perform private.raise_app_error('VALIDATION_FAILED', 'message');
  end if;
  if p_job_id is not null and not exists (select 1 from public.jobs where id = p_job_id and org_id = p_org_id) then
    perform private.raise_app_error('VALIDATION_FAILED', 'job_id');
  end if;
  if not exists (
    select 1 from public.creator_profiles cp
    join public.profiles p on p.id = cp.profile_id
    where cp.profile_id = p_creator_id and p.status = 'active'
  ) then
    perform private.raise_app_error('NOT_FOUND', 'creator');
  end if;

  select * into conversation from public.conversations where org_id = p_org_id and creator_id = p_creator_id for update;
  if found then
    if conversation.blocked_by is not null then
      perform private.raise_app_error('FORBIDDEN', 'conversation is blocked');
    end if;
    if conversation.status = 'active' then
      return jsonb_build_object('conversationId', conversation.id, 'existing', true);
    end if;
    if conversation.status = 'pending' then
      perform private.raise_app_error('CONFLICT', 'request pending');
    end if;
  end if;

  if (select count(*) from public.conversations where org_id = p_org_id and requested_at > now() - interval '1 day') >= 20 then
    perform private.raise_app_error('RATE_LIMITED');
  end if;

  insert into public.conversations (org_id, creator_id, origin, status, requested_by, requested_at, expires_at)
  values (p_org_id, p_creator_id, 'direct_request', 'pending', uid, now(), now() + interval '14 days')
  on conflict (org_id, creator_id) do update
    set status = 'pending', requested_by = uid, requested_at = now(), expires_at = now() + interval '14 days'
  returning * into conversation;

  perform private.post_message(conversation.id, uid, 'user', p_message, p_job_id);
  perform private.notify(array[p_creator_id], 'chat_request.received', '/messages/' || conversation.id,
    jsonb_build_object('conversation_id', conversation.id, 'org_id', p_org_id));
  return jsonb_build_object('conversationId', conversation.id, 'existing', false);
end;
$$;

create or replace function public.respond_to_chat_request(p_conversation_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  conversation public.conversations;
begin
  update public.conversations
  set status = case when p_accept then 'active'::public.conversation_status else 'declined'::public.conversation_status end,
      expires_at = null
  where id = p_conversation_id and creator_id = uid and status = 'pending'
  returning * into conversation;
  if not found then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if p_accept then
    perform private.notify(array[conversation.requested_by], 'chat_request.accepted', '/messages/' || conversation.id,
      jsonb_build_object('conversation_id', conversation.id));
  end if;
end;
$$;

-- 이미 보낸 알림의 링크도 고친다
update public.notifications
set link = regexp_replace(link, '^/(me|studio)/messages/', '/messages/')
where link ~ '^/(me|studio)/messages/';
