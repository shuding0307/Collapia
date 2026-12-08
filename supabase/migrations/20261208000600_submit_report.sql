-- 신고·분쟁 접수를 RPC 로 (ADR-0013 다중 검사 쓰기는 RPC 전용, policy/reports-and-sanctions).
-- 화면의 신고 대상(채팅 대화방, 협업 분쟁)과 분쟁 사유가 enum 에 없어서 더한다. 대상이 있는지·볼 수 있는지,
-- 분쟁은 그 협업의 당사자인지 확인한다. 하루 10건 한도는 기존 트리거(reports_daily_limit)가 그대로 막는다.
alter type public.report_target add value if not exists 'conversation';
alter type public.report_target add value if not exists 'collaboration';
alter type public.report_reason add value if not exists 'unpaid';
alter type public.report_reason add value if not exists 'terms_mismatch';
alter type public.report_reason add value if not exists 'content_misuse';

-- 직접 insert 는 막고 submit_report 로만 접수한다
drop policy reports_insert on public.reports;
revoke insert on public.reports from authenticated;

create function public.submit_report(
  p_target_type public.report_target,
  p_target_id uuid,
  p_reason public.report_reason,
  p_detail text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  detail text := nullif(trim(p_detail), '');
  is_dispute boolean := p_target_type::text = 'collaboration';
  report_id uuid;
  found_target boolean := false;
begin
  if not private.is_onboarded() then
    perform private.raise_app_error('FORBIDDEN');
  end if;

  -- 대상이 있고 신고하는 사람이 볼 수 있어야 한다
  if p_target_type::text = 'user' then
    found_target := exists (select 1 from public.profiles where id = p_target_id and id <> uid);
  elsif p_target_type::text = 'job' then
    found_target := exists (select 1 from public.jobs where id = p_target_id);
  elsif p_target_type::text = 'organization' then
    found_target := exists (select 1 from public.organizations where id = p_target_id);
  elsif p_target_type::text = 'review' then
    found_target := exists (select 1 from public.reviews where id = p_target_id);
  elsif p_target_type::text = 'message' then
    found_target := exists (
      select 1 from public.messages m
      where m.id = p_target_id and private.is_conversation_participant(m.conversation_id)
    );
  elsif p_target_type::text = 'conversation' then
    found_target := private.is_conversation_participant(p_target_id);
  elsif p_target_type::text = 'collaboration' then
    found_target := exists (
      select 1 from public.collaborations c
      where c.id = p_target_id and (c.creator_id = uid or private.is_org_member(c.org_id))
    );
  end if;
  if not found_target then
    perform private.raise_app_error('NOT_FOUND');
  end if;

  -- 분쟁(협업)은 분쟁 사유, 나머지는 신고 사유. 기타·분쟁은 설명이 필요하다
  if (is_dispute and p_reason::text not in ('unpaid', 'terms_mismatch', 'content_misuse', 'other'))
     or (not is_dispute and p_reason::text in ('unpaid', 'terms_mismatch', 'content_misuse')) then
    perform private.raise_app_error('VALIDATION_FAILED', 'reason');
  end if;
  if (is_dispute or p_reason::text = 'other') and detail is null then
    perform private.raise_app_error('VALIDATION_FAILED', 'detail');
  end if;
  if char_length(detail) > 1000 then
    perform private.raise_app_error('VALIDATION_FAILED', 'detail');
  end if;

  insert into public.reports (reporter_id, target_type, target_id, reason, detail)
  values (uid, p_target_type, p_target_id, p_reason, detail)
  returning id into report_id;
  return report_id;
end;
$$;

grant execute on function public.submit_report(public.report_target, uuid, public.report_reason, text) to authenticated;
