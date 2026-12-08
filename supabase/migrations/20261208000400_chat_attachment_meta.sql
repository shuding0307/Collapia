-- 채팅 첨부에 원래 파일 이름·형식·크기를 함께 저장한다 (SECURITY 4장: 저장 경로는 서버가 만든 UUID, 사용자가 올린 파일명은 DB 메타데이터로만).
-- p_attachments 원소: { "path": "{conversation_id}/{uuid}.{ext}", "name": "견적서.pdf", "type": "application/pdf", "size": 12345 }
-- 예전 형식(경로 문자열)도 그대로 받는다. 시그니처·반환값은 그대로라서 create or replace (권한 grant 유지).
create or replace function public.send_message(
  p_conversation_id uuid,
  p_body text,
  p_attachments jsonb default '[]',
  p_job_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  conversation public.conversations;
  attachments jsonb := coalesce(p_attachments, '[]');
  path_pattern text := '^' || p_conversation_id || '/[0-9a-f-]{36}\.(jpg|jpeg|png|webp|pdf)$';
begin
  select * into conversation from public.conversations where id = p_conversation_id;
  if not found or not private.is_conversation_participant(p_conversation_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if conversation.blocked_by is not null or conversation.status <> 'active' then
    perform private.raise_app_error('FORBIDDEN');
  end if;
  if jsonb_typeof(attachments) <> 'array' or jsonb_array_length(attachments) > 5 then
    perform private.raise_app_error('VALIDATION_FAILED', 'attachments');
  end if;
  if coalesce(trim(p_body), '') = '' and jsonb_array_length(attachments) = 0 then
    perform private.raise_app_error('VALIDATION_FAILED', 'body');
  end if;
  if exists (
    select 1 from jsonb_array_elements(attachments) as a
    where not (
      (jsonb_typeof(a) = 'string' and (a #>> '{}') ~ path_pattern)
      or (
        jsonb_typeof(a) = 'object'
        and coalesce(a ->> 'path', '') ~ path_pattern
        and char_length(coalesce(trim(a ->> 'name'), '')) between 1 and 200
        and coalesce(a ->> 'type', '') in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')
        and jsonb_typeof(a -> 'size') = 'number'
        and (a ->> 'size')::numeric between 1 and 10485760
      )
    )
  ) then
    perform private.raise_app_error('VALIDATION_FAILED', 'attachments');
  end if;
  if p_job_id is not null and not exists (select 1 from public.jobs where id = p_job_id and org_id = conversation.org_id) then
    perform private.raise_app_error('VALIDATION_FAILED', 'job_id');
  end if;
  if (select count(*) from public.messages where sender_id = uid and created_at > now() - interval '1 minute') >= 30 then
    perform private.raise_app_error('RATE_LIMITED');
  end if;

  -- 객체 원소는 필요한 키만 남겨 저장한다
  select coalesce(jsonb_agg(
    case when jsonb_typeof(a) = 'object'
      then jsonb_build_object('path', a ->> 'path', 'name', trim(a ->> 'name'), 'type', a ->> 'type',
                              'size', (a ->> 'size')::bigint)
      else a end
  ), '[]') into attachments
  from jsonb_array_elements(attachments) as a;

  return private.post_message(p_conversation_id, uid, 'user', nullif(trim(p_body), ''), p_job_id, null, '{}', attachments);
end;
$$;
