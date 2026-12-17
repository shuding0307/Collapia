-- 서비스 의견함(A7) 처리 RPC (API 3-9 updateFeedback, policy/feedback-and-reviews 서비스 의견).
-- 관리자만: 상태 바꾸기·내부 메모, 답변(보낸 사람에게 서비스 안 알림 feedback.replied, 메일 없음). 모두 audit_logs 에 남긴다.
-- 답변은 의견 하나에 하나 (다시 쓰면 바뀐다). 보낸 사람은 답변까지 보고 내부 메모는 못 본다 (컬럼 권한 그대로).

create function public.update_feedback(
  p_feedback_id uuid,
  p_status public.feedback_status default null,
  p_internal_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  feedback public.service_feedback;
begin
  if not private.is_admin() then
    perform private.raise_app_error('FORBIDDEN');
  end if;
  select * into feedback from public.service_feedback where id = p_feedback_id for update;
  if not found then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if p_internal_note is not null and char_length(trim(p_internal_note)) > 2000 then
    perform private.raise_app_error('VALIDATION_FAILED', 'internal_note');
  end if;

  update public.service_feedback
  set status = coalesce(p_status, status),
      internal_note = case when p_internal_note is null then internal_note else nullif(trim(p_internal_note), '') end
  where id = p_feedback_id;

  insert into public.audit_logs (actor_id, action, target_type, target_id, detail)
  values (uid, 'feedback.updated', 'service_feedback', p_feedback_id,
    jsonb_strip_nulls(jsonb_build_object('status', p_status, 'note_changed', p_internal_note is not null)));
end;
$$;

create function public.reply_to_feedback(p_feedback_id uuid, p_reply text)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  feedback public.service_feedback;
  reply_text text := trim(p_reply);
  replied timestamptz := now();
begin
  if not private.is_admin() then
    perform private.raise_app_error('FORBIDDEN');
  end if;
  select * into feedback from public.service_feedback where id = p_feedback_id for update;
  if not found then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if coalesce(reply_text, '') = '' or char_length(reply_text) > 2000 then
    perform private.raise_app_error('VALIDATION_FAILED', 'reply');
  end if;

  update public.service_feedback set reply = reply_text, replied_at = replied where id = p_feedback_id;
  perform private.notify(array[feedback.user_id], 'feedback.replied', '/me/feedback',
    jsonb_build_object('feedback_id', p_feedback_id));
  insert into public.audit_logs (actor_id, action, target_type, target_id, detail)
  values (uid, 'feedback.replied', 'service_feedback', p_feedback_id, '{}');
  return replied;
end;
$$;

grant execute on function
  public.update_feedback(uuid, public.feedback_status, text),
  public.reply_to_feedback(uuid, text)
to authenticated;
