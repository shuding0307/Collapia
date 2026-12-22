-- 새 메시지 웹 푸시 (2026-12-22, 수현. ADR-0012): 받는 사람이 그 대화방을 10분 안에 읽었으면 보내지 않고, 대화방마다 1시간에 한 번만 보낸다.
--   - conversation_reads.last_push_at: 그 사람에게 그 대화방의 푸시를 마지막으로 보낸 시각
--   - claim_message_push: 받을 사람 목록 중 지금 푸시를 보내도 되는 사람만 골라 last_push_at 을 찍어 돌려준다 (한 번에 처리해서 동시에 보내도 한 번만 통과한다)
--     서버가 service role 로만 부른다.

alter table public.conversation_reads
  add column last_push_at timestamptz;

create function public.claim_message_push(p_conversation_id uuid, p_recipient_ids uuid[])
returns uuid[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  claimed uuid[];
begin
  -- 읽음 기록이 아직 없는 사람(대화방을 열어 본 적 없음)은 새로 만들면서 통과시킨다
  with upserted as (
    insert into public.conversation_reads as r (conversation_id, profile_id, last_read_at, last_push_at)
    select p_conversation_id, recipient, 'epoch'::timestamptz, now()
    from unnest(p_recipient_ids) as recipient
    on conflict (conversation_id, profile_id) do update
      set last_push_at = now()
      where r.last_read_at < now() - interval '10 minutes'
        and (r.last_push_at is null or r.last_push_at < now() - interval '1 hour')
    returning r.profile_id
  )
  select coalesce(array_agg(profile_id), '{}') into claimed from upserted;
  return claimed;
end;
$$;

revoke all on function public.claim_message_push(uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.claim_message_push(uuid, uuid[]) to service_role;
