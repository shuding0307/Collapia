-- 선정한 크리에이터에게 채팅 걸기 (ADR-0020 길 2, policy/chat 선정 뒤 채팅)
-- 그 협업 브랜드의 회사·매니저가 첫 메시지를 보내면 수락 없이 방이 열린다. 미인증 브랜드도 가능.
-- send_chat_request 는 인증 브랜드의 프로필 요청 전용으로 그대로 둔다.
-- 반환: 대화방 id. 이미 열린 방이 있으면 CONFLICT, 차단된 방이면 FORBIDDEN
create function public.start_chat_with_selected(p_collaboration_id uuid, p_message text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  collab public.collaborations;
  conversation public.conversations;
  conversation_id uuid;
  body text := trim(p_message);
begin
  select * into collab from public.collaborations where id = p_collaboration_id;
  if not found or not private.is_org_member(collab.org_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if coalesce(body, '') = '' or char_length(body) > 2000 then
    perform private.raise_app_error('VALIDATION_FAILED', 'message');
  end if;

  select * into conversation from public.conversations
  where org_id = collab.org_id and creator_id = collab.creator_id for update;
  if found then
    if conversation.blocked_by is not null then
      perform private.raise_app_error('FORBIDDEN', 'conversation is blocked');
    end if;
    if conversation.status = 'active' then
      perform private.raise_app_error('CONFLICT', 'existing');
    end if;
  end if;

  -- 대기 중인 프로필 요청이 있어도 선정한 사이라 수락 없이 연다
  conversation_id := private.open_conversation(collab.org_id, collab.creator_id, 'application');
  perform private.post_message(conversation_id, uid, 'user', body, collab.job_id, collab.application_id);
  perform private.notify(array[collab.creator_id], 'chat.started', '/messages/' || conversation_id,
    jsonb_build_object('conversation_id', conversation_id, 'org_id', collab.org_id, 'collaboration_id', collab.id));
  return conversation_id;
end;
$$;

grant execute on function public.start_chat_with_selected(uuid, text) to authenticated;
