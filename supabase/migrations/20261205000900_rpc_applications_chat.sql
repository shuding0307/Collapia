-- RPC (2): 지원 · 상태 변경 · 제안 · 채팅
-- 설계: API 3-6·3-7장, ADR-0013, ADR-0015, policy/jobs-and-applications.md, policy/chat.md

-- ---------------------------------------------------------------------------
-- 지원서 질문 답변 검사 · 자동 불합격 조건 판정 (API 3-6 표)
-- ---------------------------------------------------------------------------
create function private.is_valid_answer(kind public.question_kind, options jsonb, value jsonb)
returns boolean
language plpgsql
immutable
as $$
declare
  option_ids jsonb := coalesce((select jsonb_agg(o -> 'id') from jsonb_array_elements(coalesce(options, '[]')) as o), '[]');
begin
  return case kind
    when 'yes_no' then jsonb_typeof(value) = 'boolean'
    when 'single_choice' then jsonb_typeof(value) = 'string' and option_ids @> jsonb_build_array(value)
    when 'multi_choice' then jsonb_typeof(value) = 'array' and option_ids @> value
    when 'number' then jsonb_typeof(value) = 'number'
    when 'short_text' then jsonb_typeof(value) = 'string' and char_length(value #>> '{}') <= 200
    when 'long_text' then jsonb_typeof(value) = 'string' and char_length(value #>> '{}') <= 2000
    when 'url' then jsonb_typeof(value) = 'string' and (value #>> '{}') ~ '^https://' and char_length(value #>> '{}') <= 2000
    else false
  end;
end;
$$;

create function private.passes_knockout(kind public.question_kind, knockout jsonb, value jsonb)
returns boolean
language plpgsql
immutable
as $$
begin
  if knockout is null or value is null then
    return true;
  end if;
  return case kind
    when 'yes_no' then not (knockout ? 'equals') or value = knockout -> 'equals'
    when 'single_choice' then not (knockout ? 'in') or (knockout -> 'in') @> jsonb_build_array(value)
    when 'multi_choice' then not (knockout ? 'includesAll') or value @> (knockout -> 'includesAll')
    when 'number' then
      (not (knockout ? 'min') or (value #>> '{}')::numeric >= (knockout ->> 'min')::numeric)
      and (not (knockout ? 'max') or (value #>> '{}')::numeric <= (knockout ->> 'max')::numeric)
    else true
  end;
end;
$$;

-- ---------------------------------------------------------------------------
-- 지원 (한 트랜잭션: 지원 + 첨부 포트폴리오 + 샘플 + 답변 + 상태 이력 + 채팅방 + 시스템 메시지 + 알림)
-- p_answers: [{ "questionId": uuid, "value": ... }]
-- ---------------------------------------------------------------------------
create function public.apply_to_job(
  p_job_id uuid,
  p_portfolio_item_ids uuid[] default '{}',
  p_sample_urls text[] default '{}',
  p_answers jsonb default '[]',
  p_cover_note text default null,
  p_offer_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  job public.jobs;
  question record;
  answer jsonb;
  meets boolean := true;
  passes boolean;
  new_status public.application_status;
  application_id uuid;
  conversation_id uuid;
  item record;
  idx integer := 0;
  sample_url text;
begin
  if not private.is_creator() then
    perform private.raise_app_error('FORBIDDEN');
  end if;

  select * into job from public.jobs where id = p_job_id;
  if not found or job.hidden_at is not null or job.status = 'draft' then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if job.status <> 'open' or (not job.is_rolling and job.deadline <= now()) then
    perform private.raise_app_error('JOB_CLOSED');
  end if;

  -- 같은 공고: 진행 중이면 중복, 불합격된 적이 있으면 재지원 불가 (취소·만료는 가능)
  if exists (
    select 1 from public.applications
    where job_id = p_job_id and creator_id = uid and status not in ('withdrawn', 'expired')
  ) then
    perform private.raise_app_error('CONFLICT');
  end if;

  if cardinality(coalesce(p_portfolio_item_ids, '{}')) > 3 or cardinality(coalesce(p_sample_urls, '{}')) > 3 then
    perform private.raise_app_error('VALIDATION_FAILED', 'too many attachments');
  end if;
  if job.sample_required and cardinality(coalesce(p_sample_urls, '{}')) = 0 then
    perform private.raise_app_error('VALIDATION_FAILED', 'sample_urls');
  end if;
  foreach sample_url in array coalesce(p_sample_urls, '{}') loop
    if not private.is_allowed_link(sample_url, false, true) then
      perform private.raise_app_error('VALIDATION_FAILED', 'sample_urls');
    end if;
  end loop;
  if exists (
    select 1 from unnest(coalesce(p_portfolio_item_ids, '{}')) as pid
    where not exists (select 1 from public.portfolio_items pi where pi.id = pid and pi.creator_id = uid)
  ) then
    perform private.raise_app_error('VALIDATION_FAILED', 'portfolio_item_ids');
  end if;

  -- 답변 검사 + 조건 판정 (형식은 질문 kind 기준)
  for question in select * from public.job_questions where job_id = p_job_id loop
    select a -> 'value' into answer
    from jsonb_array_elements(coalesce(p_answers, '[]')) as a
    where a ->> 'questionId' = question.id::text
    limit 1;

    if answer is null or answer = 'null'::jsonb then
      if question.required then
        perform private.raise_app_error('VALIDATION_FAILED', 'answer:' || question.id);
      end if;
    elsif not private.is_valid_answer(question.kind, question.options, answer) then
      perform private.raise_app_error('VALIDATION_FAILED', 'answer:' || question.id);
    elsif not private.passes_knockout(question.kind, question.knockout, answer) then
      meets := false;
    end if;
  end loop;

  new_status := case when not meets and job.auto_reject_on_knockout then 'rejected' else 'applied' end;

  if p_offer_id is not null then
    update public.offers set status = 'accepted', responded_at = now()
    where id = p_offer_id and job_id = p_job_id and creator_id = uid and status = 'pending';
    if not found then
      perform private.raise_app_error('NOT_FOUND', 'offer');
    end if;
  end if;

  conversation_id := private.open_conversation(job.org_id, uid, 'application');

  begin
    insert into public.applications (job_id, creator_id, offer_id, cover_note, status, meets_requirements)
    values (p_job_id, uid, p_offer_id, p_cover_note, new_status, meets)
    returning id into application_id;
  exception when unique_violation then
    perform private.raise_app_error('CONFLICT');
  end;

  for item in
    select pi.id, pi.title, pi.external_url, pi.platform, ord
    from unnest(coalesce(p_portfolio_item_ids, '{}')) with ordinality as t(pid, ord)
    join public.portfolio_items pi on pi.id = t.pid
    order by ord
  loop
    insert into public.application_portfolio_items (application_id, sort_order, portfolio_item_id, title_snapshot, url_snapshot, platform_snapshot)
    values (application_id, idx, item.id, item.title, item.external_url, item.platform);
    idx := idx + 1;
  end loop;

  insert into public.application_samples (application_id, url, delete_after)
  select application_id, u, case when new_status = 'rejected' then now() + interval '30 days' end
  from unnest(coalesce(p_sample_urls, '{}')) as u;

  insert into public.application_answers (application_id, question_id, value, passes_knockout)
  select application_id, q.id, a -> 'value', private.passes_knockout(q.kind, q.knockout, a -> 'value')
  from jsonb_array_elements(coalesce(p_answers, '[]')) as a
  join public.job_questions q on q.id::text = a ->> 'questionId' and q.job_id = p_job_id
  where a -> 'value' is not null and a -> 'value' <> 'null'::jsonb;

  insert into public.application_status_history (application_id, from_status, to_status, changed_by)
  values (application_id, null, 'applied', uid);
  if new_status = 'rejected' then
    insert into public.application_status_history (application_id, from_status, to_status, changed_by)
    values (application_id, 'applied', 'rejected', null);
  end if;

  perform private.post_message(conversation_id, null, 'system', null, p_job_id, application_id,
    jsonb_build_object('event', 'application.created', 'status', new_status));

  perform private.notify(array[job.posted_by], 'application.received',
    '/studio/jobs/' || p_job_id || '/applicants', jsonb_build_object('job_id', p_job_id, 'application_id', application_id));
  if new_status = 'rejected' then
    perform private.notify(array[uid], 'application.rejected', '/me/applications',
      jsonb_build_object('job_id', p_job_id, 'application_id', application_id, 'auto', true));
  end if;

  return application_id;
end;
$$;

-- 샘플 링크 삭제 예정일 (API 5장): 불합격·취소·만료 30일 뒤, 되돌리면 취소
create function private.reschedule_sample_deletion(application uuid, status public.application_status)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.application_samples
  set delete_after = case when status in ('rejected', 'withdrawn', 'expired') then now() + interval '30 days' end
  where application_id = application;
$$;

-- 취소: 선정 전만 (크리에이터)
create function public.withdraw_application(p_application_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  app public.applications;
  job public.jobs;
  conversation_id uuid;
begin
  select * into app from public.applications where id = p_application_id and creator_id = uid for update;
  if not found then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if app.status not in ('applied', 'reviewing') then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;

  update public.applications set status = 'withdrawn', status_changed_at = now() where id = p_application_id;
  insert into public.application_status_history (application_id, from_status, to_status, changed_by)
  values (p_application_id, app.status, 'withdrawn', uid);
  perform private.reschedule_sample_deletion(p_application_id, 'withdrawn');

  select * into job from public.jobs where id = app.job_id;
  select id into conversation_id from public.conversations where org_id = job.org_id and creator_id = uid;
  if conversation_id is not null then
    perform private.post_message(conversation_id, null, 'system', null, job.id, p_application_id,
      jsonb_build_object('event', 'application.status_changed', 'to', 'withdrawn'));
  end if;
end;
$$;

-- 선정되면 협업을 만든다 (ADR-0018). 캔버스 UGC = 장기(플랫폼별 활동 계정 단계 + 공고 웜업 단계 복사), 나머지 = 단건(바로 active)
create function private.create_collaboration(app public.applications, job public.jobs)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  collaboration_id uuid;
  is_long_term boolean := job.job_type = 'canvas_ugc';
  p public.platform;
  idx integer := 0;
begin
  insert into public.collaborations (application_id, job_id, org_id, creator_id, kind, stage, activated_at)
  values (
    app.id, job.id, job.org_id, app.creator_id,
    case when is_long_term then 'long_term'::public.collaboration_kind else 'single'::public.collaboration_kind end,
    case when is_long_term then 'warmup'::public.collaboration_stage else 'active'::public.collaboration_stage end,
    case when is_long_term then null else now() end
  )
  returning id into collaboration_id;

  if is_long_term then
    foreach p in array job.platforms loop
      insert into public.collaboration_steps (collaboration_id, kind, sort_order, title, platform, require_account_link)
      values (collaboration_id, 'activity_account', idx, p::text, p, true);
      idx := idx + 1;
    end loop;

    insert into public.collaboration_steps (
      collaboration_id, kind, sort_order, title, description, platform, require_account_link, require_photo, require_note
    )
    select collaboration_id, 'warmup', idx + row_number() over (order by s.sort_order, s.created_at),
      s.title, s.description, s.platform, s.require_account_link, s.require_photo, s.require_note
    from public.job_warmup_steps s
    where s.job_id = job.id;
  end if;

  return collaboration_id;
end;
$$;

-- 지원 상태 변경 (브랜드). 허용 전이만 통과 (API 3-6 표). 선정 = 협업 생성
-- 반환: { "status": ..., "headcountReached": bool }
create function public.change_application_status(
  p_application_id uuid,
  p_to public.application_status,
  p_rejection_reason_code public.rejection_reason_code default null,
  p_rejection_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  app public.applications;
  job public.jobs;
  allowed boolean;
  conversation_id uuid;
  headcount_reached boolean := false;
begin
  select * into app from public.applications where id = p_application_id for update;
  if not found or not private.is_application_org_member(p_application_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  select * into job from public.jobs where id = app.job_id;

  allowed := case
    when app.status in ('applied') then p_to in ('reviewing', 'selected', 'rejected')
    when app.status = 'reviewing' then p_to in ('selected', 'rejected')
    when app.status = 'rejected' then p_to = 'reviewing' and app.status_changed_at > now() - interval '24 hours'
    else false
  end;
  if not allowed then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;

  update public.applications
  set status = p_to,
      status_changed_at = now(),
      rejection_reason_code = case when p_to = 'rejected' then p_rejection_reason_code end,
      rejection_reason = case when p_to = 'rejected' then p_rejection_reason end
  where id = p_application_id;

  insert into public.application_status_history (application_id, from_status, to_status, changed_by)
  values (p_application_id, app.status, p_to, uid);
  perform private.reschedule_sample_deletion(p_application_id, p_to);

  if p_to = 'selected' then
    perform private.create_collaboration(app, job);
    headcount_reached := job.headcount is not null and (
      select count(*) from public.applications where job_id = job.id and status = 'selected'
    ) >= job.headcount;
    if headcount_reached then
      perform private.notify(private.org_member_ids(job.org_id), 'job.headcount_filled',
        '/studio/jobs/' || job.id || '/applicants', jsonb_build_object('job_id', job.id));
    end if;
  end if;

  select id into conversation_id from public.conversations where org_id = job.org_id and creator_id = app.creator_id;
  if conversation_id is not null then
    perform private.post_message(conversation_id, null, 'system', null, job.id, p_application_id,
      jsonb_build_object('event', 'application.status_changed', 'to', p_to));
  end if;

  perform private.notify(
    array[app.creator_id],
    case p_to
      when 'selected' then case when job.job_type = 'canvas_ugc' then 'warmup.assigned' else 'application.selected' end
      when 'rejected' then 'application.rejected'
      else 'application.status_changed'
    end,
    '/me/applications',
    jsonb_build_object('job_id', job.id, 'application_id', p_application_id, 'to', p_to)
  );

  return jsonb_build_object('status', p_to, 'headcountReached', headcount_reached);
end;
$$;

-- ---------------------------------------------------------------------------
-- 제안 (인증 브랜드 멤버, 하루 30건)
-- ---------------------------------------------------------------------------
create function public.send_offer(p_job_id uuid, p_creator_id uuid, p_message text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  job public.jobs;
  conversation_id uuid;
  offer_id uuid;
begin
  select * into job from public.jobs where id = p_job_id;
  if not found or not private.is_org_member(job.org_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if not private.is_verified_org(job.org_id) then
    perform private.raise_app_error('ORG_NOT_VERIFIED');
  end if;
  if job.status <> 'open' or job.hidden_at is not null or (not job.is_rolling and job.deadline <= now()) then
    perform private.raise_app_error('JOB_CLOSED');
  end if;
  if not exists (
    select 1 from public.creator_profiles cp
    join public.profiles p on p.id = cp.profile_id
    where cp.profile_id = p_creator_id and p.status = 'active'
  ) then
    perform private.raise_app_error('NOT_FOUND', 'creator');
  end if;
  if (select count(*) from public.offers where sent_by = uid and created_at > now() - interval '1 day') >= 30 then
    perform private.raise_app_error('RATE_LIMITED');
  end if;
  if exists (
    select 1 from public.applications
    where job_id = p_job_id and creator_id = p_creator_id and status not in ('withdrawn', 'expired')
  ) then
    perform private.raise_app_error('CONFLICT', 'already applied');
  end if;

  conversation_id := private.open_conversation(job.org_id, p_creator_id, 'offer');

  begin
    insert into public.offers (job_id, creator_id, sent_by, message, conversation_id)
    values (p_job_id, p_creator_id, uid, p_message, conversation_id)
    returning id into offer_id;
  exception when unique_violation then
    perform private.raise_app_error('CONFLICT');
  end;

  perform private.post_message(conversation_id, uid, 'offer', p_message, p_job_id, null,
    jsonb_build_object('offer_id', offer_id));
  perform private.notify(array[p_creator_id], 'offer.received', '/me/offers',
    jsonb_build_object('job_id', p_job_id, 'offer_id', offer_id));
  return offer_id;
end;
$$;

-- 제안 거절 (수락은 apply_to_job 에 p_offer_id 를 넘겨 지원하는 것)
create function public.decline_offer(p_offer_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  offer public.offers;
begin
  update public.offers set status = 'declined', responded_at = now()
  where id = p_offer_id and creator_id = uid and status = 'pending'
  returning * into offer;
  if not found then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  perform private.notify(array[offer.sent_by], 'offer.declined', null,
    jsonb_build_object('job_id', offer.job_id, 'offer_id', offer.id));
end;
$$;

-- ---------------------------------------------------------------------------
-- 채팅
-- ---------------------------------------------------------------------------

-- 프로필 채팅 요청 (인증 브랜드 멤버, 브랜드당 하루 20건). 크리에이터가 수락해야 active, 14일 뒤 만료
-- 반환: { "conversationId": uuid, "existing": bool } — 이미 active 방이 있으면 existing=true (서비스가 CONFLICT 로 안내)
create function public.send_chat_request(p_org_id uuid, p_creator_id uuid, p_message text, p_job_id uuid default null)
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
  perform private.notify(array[p_creator_id], 'chat_request.received', '/me/messages/' || conversation.id,
    jsonb_build_object('conversation_id', conversation.id, 'org_id', p_org_id));
  return jsonb_build_object('conversationId', conversation.id, 'existing', false);
end;
$$;

create function public.respond_to_chat_request(p_conversation_id uuid, p_accept boolean)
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
    perform private.notify(array[conversation.requested_by], 'chat_request.accepted', '/studio/messages/' || conversation.id,
      jsonb_build_object('conversation_id', conversation.id));
  end if;
end;
$$;

-- 메시지 보내기: 참여자만, active 방만 (pending 은 크리에이터가 수락해야 대화 가능), 차단된 방 불가, 1분 30건
-- p_attachments: chat-attachments 버킷의 "{conversation_id}/{uuid}.{ext}" 경로 배열
create function public.send_message(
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
begin
  select * into conversation from public.conversations where id = p_conversation_id;
  if not found or not private.is_conversation_participant(p_conversation_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if conversation.blocked_by is not null or conversation.status <> 'active' then
    perform private.raise_app_error('FORBIDDEN');
  end if;
  if coalesce(trim(p_body), '') = '' and jsonb_array_length(coalesce(p_attachments, '[]')) = 0 then
    perform private.raise_app_error('VALIDATION_FAILED', 'body');
  end if;
  if jsonb_typeof(coalesce(p_attachments, '[]')) <> 'array' or exists (
    select 1 from jsonb_array_elements(coalesce(p_attachments, '[]')) as a
    where jsonb_typeof(a) <> 'string' or (a #>> '{}') !~ ('^' || p_conversation_id || '/[0-9a-f-]{36}\.(jpg|jpeg|png|webp|pdf)$')
  ) then
    perform private.raise_app_error('VALIDATION_FAILED', 'attachments');
  end if;
  if p_job_id is not null and not exists (select 1 from public.jobs where id = p_job_id and org_id = conversation.org_id) then
    perform private.raise_app_error('VALIDATION_FAILED', 'job_id');
  end if;
  if (select count(*) from public.messages where sender_id = uid and created_at > now() - interval '1 minute') >= 30 then
    perform private.raise_app_error('RATE_LIMITED');
  end if;

  return private.post_message(p_conversation_id, uid, 'user', nullif(trim(p_body), ''), p_job_id, null, '{}',
    coalesce(p_attachments, '[]'));
end;
$$;

create function public.mark_conversation_read(p_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
begin
  if not private.is_conversation_participant(p_conversation_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  insert into public.conversation_reads (conversation_id, profile_id, last_read_at)
  values (p_conversation_id, uid, now())
  on conflict (conversation_id, profile_id) do update set last_read_at = now();
end;
$$;

-- 방 단위 차단 (크리에이터 또는 브랜드 멤버 누구나). 해제는 차단한 쪽만
create function public.block_conversation(p_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  conversation public.conversations;
begin
  select * into conversation from public.conversations where id = p_conversation_id for update;
  if not found or not private.is_conversation_participant(p_conversation_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if conversation.blocked_by is not null then
    perform private.raise_app_error('CONFLICT');
  end if;
  update public.conversations
  set blocked_by = case when conversation.creator_id = uid then 'creator'::public.block_side else 'brand'::public.block_side end,
      blocked_by_profile_id = uid,
      blocked_at = now()
  where id = p_conversation_id;
end;
$$;

create function public.unblock_conversation(p_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  conversation public.conversations;
  my_side public.block_side;
begin
  select * into conversation from public.conversations where id = p_conversation_id for update;
  if not found or not private.is_conversation_participant(p_conversation_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  my_side := case when conversation.creator_id = uid then 'creator'::public.block_side else 'brand'::public.block_side end;
  if conversation.blocked_by is distinct from my_side then
    perform private.raise_app_error('FORBIDDEN');
  end if;
  update public.conversations
  set blocked_by = null, blocked_by_profile_id = null, blocked_at = null
  where id = p_conversation_id;
end;
$$;

-- 지원자에게 주는 브랜드 의견 카드 (지원 완료·검토 중일 때만)
create function public.send_application_feedback(p_application_id uuid, p_body text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  app public.applications;
  job public.jobs;
  conversation public.conversations;
begin
  select * into app from public.applications where id = p_application_id;
  if not found or not private.is_application_org_member(p_application_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if app.status not in ('applied', 'reviewing') then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;
  if coalesce(trim(p_body), '') = '' or char_length(p_body) > 1000 then
    perform private.raise_app_error('VALIDATION_FAILED', 'body');
  end if;
  select * into job from public.jobs where id = app.job_id;
  select * into conversation from public.conversations where org_id = job.org_id and creator_id = app.creator_id;
  if not found or conversation.blocked_by is not null then
    perform private.raise_app_error('FORBIDDEN');
  end if;

  return private.post_message(conversation.id, uid, 'brand_feedback', p_body, job.id, p_application_id);
end;
$$;

grant execute on function
  public.apply_to_job(uuid, uuid[], text[], jsonb, text, uuid),
  public.withdraw_application(uuid),
  public.change_application_status(uuid, public.application_status, public.rejection_reason_code, text),
  public.send_offer(uuid, uuid, text),
  public.decline_offer(uuid),
  public.send_chat_request(uuid, uuid, text, uuid),
  public.respond_to_chat_request(uuid, boolean),
  public.send_message(uuid, text, jsonb, uuid),
  public.mark_conversation_read(uuid),
  public.block_conversation(uuid),
  public.unblock_conversation(uuid),
  public.send_application_feedback(uuid, text)
to authenticated;
