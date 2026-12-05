-- RPC (3): 웜업 제출·확인 · 활동 시작 · 협업 종료 · 후기
-- 설계: API 3-9·3-11장, ADR-0018, policy/collaboration.md, policy/feedback-and-reviews.md

-- 웜업 단계 제출 (크리에이터). 켜진 제출물만 받고, 모든 단계를 내면 협업을 review 로
-- p_photo_paths: warmup-proofs 버킷의 "{collaboration_id}/{uuid}.{ext}" (최대 3장)
create function public.submit_warmup_step(
  p_step_id uuid,
  p_account_url text default null,
  p_photo_paths text[] default '{}',
  p_note text default null,
  p_add_to_profile boolean default false
)
returns public.collaboration_stage
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  step public.collaboration_steps;
  collab public.collaborations;
  photos text[] := coalesce(p_photo_paths, '{}');
  next_stage public.collaboration_stage;
begin
  select * into step from public.collaboration_steps where id = p_step_id for update;
  if found then
    select * into collab from public.collaborations where id = step.collaboration_id for update;
  end if;
  if step.id is null or collab.creator_id is distinct from uid then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if collab.stage <> 'warmup' or step.status not in ('todo', 'needs_revision') then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;

  if step.require_account_link and (p_account_url is null or not private.is_allowed_link(p_account_url, true, false)) then
    perform private.raise_app_error('VALIDATION_FAILED', 'account_url');
  end if;
  if step.require_photo and (cardinality(photos) between 1 and 3) is not true then
    perform private.raise_app_error('VALIDATION_FAILED', 'photo_paths');
  end if;
  if exists (
    select 1 from unnest(photos) as path
    where path !~ ('^' || collab.id || '/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$')
  ) then
    perform private.raise_app_error('VALIDATION_FAILED', 'photo_paths');
  end if;
  if step.require_note and (coalesce(trim(p_note), '') = '' or char_length(p_note) > 500) then
    perform private.raise_app_error('VALIDATION_FAILED', 'note');
  end if;

  update public.collaboration_steps
  set status = 'submitted',
      account_url = case when step.require_account_link then p_account_url end,
      photo_paths = case when step.require_photo then photos else '{}' end,
      note = case when step.require_note then p_note end,
      submitted_at = now()
  where id = p_step_id;

  if p_add_to_profile and step.require_account_link and step.platform is not null
     and not exists (select 1 from public.social_accounts where creator_id = uid and url = p_account_url) then
    insert into public.social_accounts (creator_id, platform, url, is_dedicated_app_account)
    values (uid, step.platform, p_account_url, true);
  end if;

  next_stage := collab.stage;
  if not exists (
    select 1 from public.collaboration_steps
    where collaboration_id = collab.id and status in ('todo', 'needs_revision')
  ) then
    next_stage := 'review';
    update public.collaborations set stage = 'review' where id = collab.id;
    perform private.notify(private.org_member_ids(collab.org_id), 'warmup.submitted',
      '/studio/creators/' || collab.id, jsonb_build_object('collaboration_id', collab.id));
  end if;
  return next_stage;
end;
$$;

-- 웜업 단계 확인 (브랜드): 승인 또는 보완 요청(사유 필수). 보완 요청이면 협업을 warmup 으로 되돌림
create function public.review_warmup_step(p_step_id uuid, p_approve boolean, p_review_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  step public.collaboration_steps;
  collab public.collaborations;
begin
  select * into step from public.collaboration_steps where id = p_step_id for update;
  if found then
    select * into collab from public.collaborations where id = step.collaboration_id for update;
  end if;
  if step.id is null or not private.is_org_member(collab.org_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if collab.stage not in ('warmup', 'review') or step.status <> 'submitted' then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;
  if not p_approve and coalesce(trim(p_review_note), '') = '' then
    perform private.raise_app_error('VALIDATION_FAILED', 'review_note');
  end if;

  update public.collaboration_steps
  set status = case when p_approve then 'approved'::public.collaboration_step_status else 'needs_revision'::public.collaboration_step_status end,
      reviewed_by = uid,
      review_note = p_review_note,
      reviewed_at = now()
  where id = p_step_id;

  if not p_approve then
    update public.collaborations set stage = 'warmup' where id = collab.id;
    perform private.notify(array[collab.creator_id], 'warmup.revision_requested',
      '/me/collaborations/' || collab.id, jsonb_build_object('collaboration_id', collab.id, 'step_id', p_step_id));
  end if;
end;
$$;

-- 활동 시작 임명 (장기 협업만): 단계가 review 이고 모든 단계가 승인됐을 때만
create function public.activate_collaboration(p_collaboration_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  collab public.collaborations;
  conversation_id uuid;
begin
  select * into collab from public.collaborations where id = p_collaboration_id for update;
  if not found or not private.is_org_member(collab.org_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if collab.kind <> 'long_term' or collab.stage <> 'review' or exists (
    select 1 from public.collaboration_steps where collaboration_id = collab.id and status <> 'approved'
  ) then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;

  update public.collaborations
  set stage = 'active', activated_at = now(), activated_by = uid
  where id = collab.id;

  select id into conversation_id from public.conversations where org_id = collab.org_id and creator_id = collab.creator_id;
  if conversation_id is not null then
    perform private.post_message(conversation_id, null, 'system', null, collab.job_id, collab.application_id,
      jsonb_build_object('event', 'collaboration.activated'));
  end if;
  perform private.notify(array[collab.creator_id], 'collaboration.activated',
    '/me/collaborations/' || collab.id, jsonb_build_object('collaboration_id', collab.id));
end;
$$;

-- 협업 종료 (브랜드): active → ended. 후기를 안 쓴 쪽에 요청, 인증 사진 삭제 예정일 기록
create function public.end_collaboration(p_collaboration_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  collab public.collaborations;
begin
  select * into collab from public.collaborations where id = p_collaboration_id for update;
  if not found or not private.is_org_member(collab.org_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if collab.stage <> 'active' then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;

  update public.collaborations
  set stage = 'ended', ended_at = now(), ended_by = uid, photos_delete_after = now() + interval '90 days'
  where id = collab.id;

  if not exists (select 1 from public.reviews where application_id = collab.application_id and direction = 'creator_to_brand') then
    perform private.notify(array[collab.creator_id], 'review.requested', '/me/collaborations/' || collab.id,
      jsonb_build_object('collaboration_id', collab.id));
  end if;
  if not exists (select 1 from public.reviews where application_id = collab.application_id and direction = 'brand_to_creator') then
    perform private.notify(private.org_member_ids(collab.org_id), 'review.requested', '/studio/creators/' || collab.id,
      jsonb_build_object('collaboration_id', collab.id));
  end if;
end;
$$;

-- 후기 쓰기: 협업이 active 이거나 종료 후 14일 안. 방향별 하나, 공개 전까지 덮어쓰기, 양쪽 다 쓰면 즉시 공개
create function public.submit_review(
  p_application_id uuid,
  p_rating smallint,
  p_body text default null,
  p_payment_received public.payment_received default null
)
returns public.review_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  collab public.collaborations;
  my_direction public.review_direction;
  existing public.reviews;
begin
  select * into collab from public.collaborations where application_id = p_application_id for update;
  if not found then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if collab.creator_id = uid then
    my_direction := 'creator_to_brand';
  elsif private.is_org_member(collab.org_id) then
    my_direction := 'brand_to_creator';
  else
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if not (collab.stage = 'active' or (collab.stage = 'ended' and collab.ended_at > now() - interval '14 days')) then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;
  if p_rating is null or p_rating not between 1 and 5 or char_length(p_body) > 500 then
    perform private.raise_app_error('VALIDATION_FAILED');
  end if;

  select * into existing from public.reviews where application_id = p_application_id and direction = my_direction;
  if found and existing.status <> 'submitted' then
    perform private.raise_app_error('CONFLICT');
  end if;

  insert into public.reviews (
    application_id, collaboration_id, org_id, creator_id, direction, reviewer_id, rating, body, payment_received
  )
  values (
    p_application_id, collab.id, collab.org_id, collab.creator_id, my_direction, uid, p_rating, p_body,
    case when my_direction = 'creator_to_brand' then p_payment_received end
  )
  on conflict (application_id, direction) do update
    set reviewer_id = excluded.reviewer_id, rating = excluded.rating, body = excluded.body,
        payment_received = excluded.payment_received, submitted_at = now();

  if (select count(*) from public.reviews where application_id = p_application_id) = 2 then
    update public.reviews set status = 'published', published_at = now()
    where application_id = p_application_id and status = 'submitted';
    perform private.notify(array[collab.creator_id] || private.org_member_ids(collab.org_id), 'review.published', null,
      jsonb_build_object('collaboration_id', collab.id));
    return 'published';
  end if;
  return 'submitted';
end;
$$;

grant execute on function
  public.submit_warmup_step(uuid, text, text[], text, boolean),
  public.review_warmup_step(uuid, boolean, text),
  public.activate_collaboration(uuid),
  public.end_collaboration(uuid),
  public.submit_review(uuid, smallint, text, public.payment_received)
to authenticated;
