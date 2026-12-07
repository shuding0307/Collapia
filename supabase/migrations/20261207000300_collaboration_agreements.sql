-- 협업 조건서(계약) · 브랜드 신원정보 (ADR-0021, policy/collaboration-agreement)
-- 선정하면 협업이 agreement(조건 확인) 단계로 생기고, 공고 값으로 채운 조건서와 브랜드 신원정보 스냅샷이 크리에이터에게 간다.
-- 크리에이터가 동의하면 장기는 warmup, 단건은 active. 거절하거나 7일 동안 응답이 없으면 협업 종료(지원 상태는 "선정" 그대로).
-- 동의 뒤 변경은 새 행(변경안)으로 내고 상대가 동의하면 버전이 하나 오른다. 쓰기는 RPC 로만 (ADR-0013).
-- 기한 지난 조건서·변경안 정리는 private.expire_agreements() 이고, pg_cron 등록은 다른 예약 작업과 함께 10단계에서 한다 (ADR-0014).

-- ---------------------------------------------------------------------------
-- 브랜드 신원정보: 브랜드마다 하나. 선정하려면 있어야 하고, 조건서에는 그때의 값을 스냅샷으로 넣는다
-- ---------------------------------------------------------------------------
create type public.brand_identity_kind as enum ('business', 'individual');

create table public.brand_identities (
  org_id uuid primary key references public.organizations (id) on delete cascade,
  kind public.brand_identity_kind not null,
  -- 사업자: 상호 / 개인: 이름
  name text not null check (char_length(name) between 1 and 80),
  representative text check (char_length(representative) between 1 and 40),
  address text check (char_length(address) between 1 and 200),
  phone text not null check (char_length(phone) between 1 and 30),
  registration_number text check (registration_number ~ '^\d{3}-\d{2}-\d{5}$'),
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    kind = 'individual'
    or (representative is not null and address is not null and registration_number is not null)
  ),
  check (kind = 'business' or (representative is null and address is null and registration_number is null))
);

create trigger brand_identities_updated_at
  before update on public.brand_identities
  for each row execute function private.set_updated_at();

alter table public.brand_identities enable row level security;

-- 그 브랜드 멤버만 본다. 크리에이터는 조건서의 스냅샷으로 본다
grant select on public.brand_identities to authenticated;

create policy brand_identities_select on public.brand_identities
  for select to authenticated
  using (private.is_org_member(org_id));

-- ---------------------------------------------------------------------------
-- 협업: 조건 미동의 종료 사유, 단계 검사를 agreement 에 맞게
-- ---------------------------------------------------------------------------
create type public.collaboration_end_reason as enum ('agreement_declined', 'agreement_expired');

alter table public.collaborations add column end_reason public.collaboration_end_reason;

-- 20261205000600 의 이름 없는 check 3개를 이름 있는 것으로 바꾼다
do $$
declare
  constraint_name text;
begin
  for constraint_name in
    select conname from pg_constraint where conrelid = 'public.collaborations'::regclass and contype = 'c'
  loop
    execute format('alter table public.collaborations drop constraint %I', constraint_name);
  end loop;
end;
$$;

alter table public.collaborations
  add constraint collaborations_active_check check (stage <> 'active' or activated_at is not null),
  -- 조건 미동의로 끝난 협업은 시작한 적이 없다
  add constraint collaborations_ended_check
    check (stage <> 'ended' or (ended_at is not null and (activated_at is not null or end_reason is not null))),
  add constraint collaborations_end_reason_check check (end_reason is null or stage = 'ended'),
  add constraint collaborations_single_stage_check check (kind = 'long_term' or stage in ('agreement', 'active', 'ended'));

-- ---------------------------------------------------------------------------
-- 조건서: 처음 조건서(base_id null)와 변경안이 모두 한 행씩. 동의된 행만 version 을 가진다 (1, 2, …)
-- terms: { pay_type, pay_amount, currency, video_count, max_length_sec, platforms, usage_rights, product_shipping, additional }
-- brand_identity: 선정 때의 brand_identities 값 (kind, name, representative, address, phone, registration_number)
-- ---------------------------------------------------------------------------
create type public.agreement_status as enum ('pending', 'accepted', 'declined', 'withdrawn', 'expired');
create type public.agreement_side as enum ('brand', 'creator');

create table public.collaboration_agreements (
  id uuid primary key default gen_random_uuid(),
  collaboration_id uuid not null references public.collaborations (id) on delete cascade,
  -- 변경안이면 낼 때 적용 중이던 조건서
  base_id uuid references public.collaboration_agreements (id) on delete cascade,
  version integer check (version >= 1),
  proposed_by uuid references public.profiles (id) on delete set null,
  proposed_side public.agreement_side not null,
  -- 변경안의 바꾸려는 이유 (필수)
  note text check (char_length(note) <= 500),
  terms jsonb not null,
  -- 표준 조항 버전 (policy/collaboration-agreement 초안 날짜)
  clauses_version text not null,
  brand_identity jsonb not null,
  status public.agreement_status not null default 'pending',
  -- 처음 조건서 7일, 변경안 3일 (초안)
  expires_at timestamptz not null,
  -- 동의·거절·거두기·만료된 시각
  responded_by uuid references public.profiles (id) on delete set null,
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  unique (collaboration_id, version),
  check ((status = 'accepted') = (version is not null)),
  check ((status = 'pending') = (responded_at is null)),
  check (base_id is not null or proposed_side = 'brand'),
  check (base_id is null or char_length(trim(note)) >= 1)
);

-- 응답을 기다리는 조건서·변경안은 협업마다 하나
create unique index collaboration_agreements_one_pending_idx
  on public.collaboration_agreements (collaboration_id) where status = 'pending';
create index collaboration_agreements_collaboration_idx on public.collaboration_agreements (collaboration_id, created_at);
create index collaboration_agreements_expiry_idx on public.collaboration_agreements (expires_at) where status = 'pending';

alter table public.collaboration_agreements enable row level security;

grant select on public.collaboration_agreements to authenticated;

create policy collaboration_agreements_select on public.collaboration_agreements
  for select to authenticated
  using (exists (select 1 from public.collaborations c where c.id = collaboration_id));

-- ---------------------------------------------------------------------------
-- 신원정보 저장 (그 브랜드 멤버). 이미 보낸 조건서에는 스냅샷이라 영향 없음
-- ---------------------------------------------------------------------------
create function public.save_brand_identity(
  p_org_id uuid,
  p_kind public.brand_identity_kind,
  p_name text,
  p_phone text,
  p_representative text default null,
  p_address text default null,
  p_registration_number text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  is_business boolean := p_kind = 'business';
  v_name text := nullif(trim(p_name), '');
  v_phone text := nullif(trim(p_phone), '');
  v_representative text := case when is_business then nullif(trim(p_representative), '') end;
  v_address text := case when is_business then nullif(trim(p_address), '') end;
  v_registration_number text := case when is_business then nullif(trim(p_registration_number), '') end;
begin
  if not private.is_org_member(p_org_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if p_kind is null or v_name is null or char_length(v_name) > 80 then
    perform private.raise_app_error('VALIDATION_FAILED', 'name');
  end if;
  if v_phone is null or char_length(v_phone) > 30 then
    perform private.raise_app_error('VALIDATION_FAILED', 'phone');
  end if;
  if is_business and (v_representative is null or char_length(v_representative) > 40) then
    perform private.raise_app_error('VALIDATION_FAILED', 'representative');
  end if;
  if is_business and (v_address is null or char_length(v_address) > 200) then
    perform private.raise_app_error('VALIDATION_FAILED', 'address');
  end if;
  if is_business and (v_registration_number is null or v_registration_number !~ '^\d{3}-\d{2}-\d{5}$') then
    perform private.raise_app_error('VALIDATION_FAILED', 'registration_number');
  end if;

  insert into public.brand_identities (org_id, kind, name, representative, address, phone, registration_number, updated_by)
  values (p_org_id, p_kind, v_name, v_representative, v_address, v_phone, v_registration_number, uid)
  on conflict (org_id) do update
    set kind = excluded.kind, name = excluded.name, representative = excluded.representative,
        address = excluded.address, phone = excluded.phone, registration_number = excluded.registration_number,
        updated_by = excluded.updated_by;
end;
$$;

-- ---------------------------------------------------------------------------
-- 선정 → 협업 생성: 조건 확인 단계 + 공고 값으로 채운 조건서. 신원정보가 없으면 실패 (VALIDATION_FAILED, identity)
-- 장기 협업의 활동 계정·웜업 단계는 지금 만들어 두고, 크리에이터가 동의한 뒤에 제출할 수 있다
-- ---------------------------------------------------------------------------
create or replace function private.create_collaboration(app public.applications, job public.jobs)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  collaboration_id uuid;
  is_long_term boolean := job.job_type = 'canvas_ugc';
  identity public.brand_identities;
  p public.platform;
  idx integer := 0;
begin
  select * into identity from public.brand_identities where org_id = job.org_id;
  if not found then
    perform private.raise_app_error('VALIDATION_FAILED', 'identity');
  end if;

  insert into public.collaborations (application_id, job_id, org_id, creator_id, kind, stage)
  values (
    app.id, job.id, job.org_id, app.creator_id,
    case when is_long_term then 'long_term'::public.collaboration_kind else 'single'::public.collaboration_kind end,
    'agreement'
  )
  returning id into collaboration_id;

  insert into public.collaboration_agreements (
    collaboration_id, proposed_by, proposed_side, terms, clauses_version, brand_identity, expires_at
  )
  values (
    collaboration_id, (select auth.uid()), 'brand',
    jsonb_build_object(
      'pay_type', job.pay_type,
      'pay_amount', job.pay_amount,
      'currency', job.currency,
      'video_count', job.video_count,
      'max_length_sec', job.video_length_sec,
      'platforms', to_jsonb(job.platforms),
      'usage_rights', job.usage_rights,
      'product_shipping', job.product_shipping,
      'additional', null
    ),
    '2026-12-07',
    jsonb_build_object(
      'kind', identity.kind,
      'name', identity.name,
      'representative', identity.representative,
      'address', identity.address,
      'phone', identity.phone,
      'registration_number', identity.registration_number
    ),
    now() + interval '7 days'
  );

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

-- 지원 상태 변경: 선정 알림을 "조건 확인 요청"으로 바꾼다 (협업 화면으로 연결). 나머지는 20261205001300 과 같음
create or replace function public.change_application_status(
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
  collaboration_id uuid;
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
    collaboration_id := private.create_collaboration(app, job);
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

  if p_to = 'selected' then
    perform private.notify(array[app.creator_id], 'agreement.requested', '/me/collaborations/' || collaboration_id,
      jsonb_build_object('job_id', job.id, 'application_id', p_application_id, 'collaboration_id', collaboration_id));
  else
    perform private.notify(
      array[app.creator_id],
      case p_to when 'rejected' then 'application.rejected' else 'application.status_changed' end,
      '/me/applications',
      jsonb_build_object('job_id', job.id, 'application_id', p_application_id, 'to', p_to)
    );
  end if;

  return jsonb_build_object('status', p_to, 'headcountReached', headcount_reached);
end;
$$;

-- ---------------------------------------------------------------------------
-- 처음 조건서에 응답 (크리에이터)
-- ---------------------------------------------------------------------------
-- 동의: 장기는 warmup, 단건은 active. 반환: 바뀐 협업 단계
create function public.accept_agreement(p_agreement_id uuid)
returns public.collaboration_stage
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  agreement public.collaboration_agreements;
  collab public.collaborations;
  next_stage public.collaboration_stage;
begin
  select * into agreement from public.collaboration_agreements where id = p_agreement_id for update;
  if found then
    select * into collab from public.collaborations where id = agreement.collaboration_id for update;
  end if;
  if agreement.id is null or collab.creator_id is distinct from uid then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if agreement.base_id is not null or agreement.status <> 'pending' or agreement.expires_at <= now()
     or collab.stage <> 'agreement' then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;

  update public.collaboration_agreements
  set status = 'accepted', version = 1, responded_by = uid, responded_at = now()
  where id = agreement.id;

  next_stage := case when collab.kind = 'long_term' then 'warmup'::public.collaboration_stage else 'active'::public.collaboration_stage end;
  update public.collaborations
  set stage = next_stage,
      activated_at = case when next_stage = 'active' then now() end
  where id = collab.id;

  perform private.notify(private.org_member_ids(collab.org_id), 'agreement.accepted',
    '/studio/creators/' || collab.id, jsonb_build_object('collaboration_id', collab.id));
  return next_stage;
end;
$$;

-- 거절: 협업 종료 (사유 agreement_declined). 지원 상태는 "선정" 그대로
create function public.decline_agreement(p_agreement_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  agreement public.collaboration_agreements;
  collab public.collaborations;
begin
  select * into agreement from public.collaboration_agreements where id = p_agreement_id for update;
  if found then
    select * into collab from public.collaborations where id = agreement.collaboration_id for update;
  end if;
  if agreement.id is null or collab.creator_id is distinct from uid then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if agreement.base_id is not null or agreement.status <> 'pending' or agreement.expires_at <= now()
     or collab.stage <> 'agreement' then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;

  update public.collaboration_agreements
  set status = 'declined', responded_by = uid, responded_at = now()
  where id = agreement.id;

  update public.collaborations
  set stage = 'ended', ended_at = now(), ended_by = uid, end_reason = 'agreement_declined'
  where id = collab.id;

  perform private.notify(private.org_member_ids(collab.org_id), 'agreement.declined',
    '/studio/creators/' || collab.id, jsonb_build_object('collaboration_id', collab.id));
end;
$$;

-- ---------------------------------------------------------------------------
-- 조건 변경 (동의가 끝났고 끝나지 않은 협업, 회사·매니저와 크리에이터 어느 쪽이든)
-- ---------------------------------------------------------------------------
-- 내가 이 협업의 어느 쪽인지. 당사자가 아니면 null
create function private.agreement_side_of(collab public.collaborations)
returns public.agreement_side
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when collab.creator_id = (select auth.uid()) then 'creator'::public.agreement_side
    when private.is_org_member(collab.org_id) then 'brand'::public.agreement_side
  end;
$$;

-- 변경안 내기. 플랫폼·통화는 공고 값이라 바꿀 수 없고, 바꾸려는 이유는 필수. 응답 기한 3일
-- 실패: 응답 대기 중인 변경안이 있음(CONFLICT, pending) / 거절당한 같은 내용을 7일 안에 다시 냄(CONFLICT, repeat) / 바뀐 게 없음(VALIDATION_FAILED, terms)
create function public.propose_agreement_change(
  p_collaboration_id uuid,
  p_pay_type public.pay_type,
  p_pay_amount bigint,
  p_video_count integer,
  p_max_length_sec integer,
  p_usage_rights public.usage_rights,
  p_product_shipping boolean,
  p_additional text,
  p_note text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  collab public.collaborations;
  side public.agreement_side;
  current_terms public.collaboration_agreements;
  new_terms jsonb;
  v_additional text := nullif(trim(p_additional), '');
  v_note text := trim(p_note);
  agreement_id uuid;
begin
  select * into collab from public.collaborations where id = p_collaboration_id for update;
  side := case when found then private.agreement_side_of(collab) end;
  if side is null then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if collab.stage in ('agreement', 'ended') then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;

  -- 기한이 지난 변경안은 여기서 만료로 정리하고 새 제안을 받는다
  update public.collaboration_agreements
  set status = 'expired', responded_at = expires_at
  where collaboration_id = collab.id and status = 'pending' and expires_at <= now();
  if exists (select 1 from public.collaboration_agreements where collaboration_id = collab.id and status = 'pending') then
    perform private.raise_app_error('CONFLICT', 'pending');
  end if;

  if p_pay_type is null or p_pay_amount is null or p_pay_amount <= 0 then
    perform private.raise_app_error('VALIDATION_FAILED', 'pay');
  end if;
  if p_video_count is null or p_video_count not between 1 and 50 then
    perform private.raise_app_error('VALIDATION_FAILED', 'video_count');
  end if;
  if p_max_length_sec is null or p_max_length_sec not between 1 and 90 then
    perform private.raise_app_error('VALIDATION_FAILED', 'max_length_sec');
  end if;
  if p_usage_rights is null or p_product_shipping is null then
    perform private.raise_app_error('VALIDATION_FAILED', 'terms');
  end if;
  if char_length(v_additional) > 2000 then
    perform private.raise_app_error('VALIDATION_FAILED', 'additional');
  end if;
  if coalesce(v_note, '') = '' or char_length(v_note) > 500 then
    perform private.raise_app_error('VALIDATION_FAILED', 'note');
  end if;

  select * into current_terms from public.collaboration_agreements
  where collaboration_id = collab.id and status = 'accepted'
  order by version desc limit 1;

  new_terms := current_terms.terms || jsonb_build_object(
    'pay_type', p_pay_type,
    'pay_amount', p_pay_amount,
    'video_count', p_video_count,
    'max_length_sec', p_max_length_sec,
    'usage_rights', p_usage_rights,
    'product_shipping', p_product_shipping,
    'additional', v_additional
  );
  if new_terms = current_terms.terms then
    perform private.raise_app_error('VALIDATION_FAILED', 'terms');
  end if;
  if exists (
    select 1 from public.collaboration_agreements
    where collaboration_id = collab.id and status = 'declined' and base_id is not null
      and proposed_side = side and terms = new_terms and responded_at > now() - interval '7 days'
  ) then
    perform private.raise_app_error('CONFLICT', 'repeat');
  end if;

  insert into public.collaboration_agreements (
    collaboration_id, base_id, proposed_by, proposed_side, note, terms, clauses_version, brand_identity, expires_at
  )
  values (
    collab.id, current_terms.id, uid, side, v_note, new_terms, current_terms.clauses_version,
    current_terms.brand_identity, now() + interval '3 days'
  )
  returning id into agreement_id;

  if side = 'brand' then
    perform private.notify(array[collab.creator_id], 'agreement.change_proposed',
      '/me/collaborations/' || collab.id, jsonb_build_object('collaboration_id', collab.id));
  else
    perform private.notify(private.org_member_ids(collab.org_id), 'agreement.change_proposed',
      '/studio/creators/' || collab.id, jsonb_build_object('collaboration_id', collab.id));
  end if;
  return agreement_id;
end;
$$;

-- 변경안에 응답 (상대 쪽): 동의하면 버전이 하나 오른다. 반환: 적용 중인 버전
create function public.respond_agreement_change(p_agreement_id uuid, p_accept boolean)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  agreement public.collaboration_agreements;
  collab public.collaborations;
  side public.agreement_side;
  current_version integer;
begin
  select * into agreement from public.collaboration_agreements where id = p_agreement_id for update;
  if found then
    select * into collab from public.collaborations where id = agreement.collaboration_id for update;
    side := private.agreement_side_of(collab);
  end if;
  if agreement.id is null or side is null then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if agreement.base_id is null or agreement.status <> 'pending' or agreement.expires_at <= now()
     or agreement.proposed_side = side or collab.stage = 'ended' or p_accept is null then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;

  select max(version) into current_version from public.collaboration_agreements where collaboration_id = collab.id;
  if p_accept then
    current_version := current_version + 1;
  end if;

  update public.collaboration_agreements
  set status = case when p_accept then 'accepted'::public.agreement_status else 'declined'::public.agreement_status end,
      version = case when p_accept then current_version end,
      responded_by = uid,
      responded_at = now()
  where id = agreement.id;

  perform private.notify(
    case when agreement.proposed_side = 'creator' then private.org_member_ids(collab.org_id) else array[collab.creator_id] end,
    case when p_accept then 'agreement.change_accepted' else 'agreement.change_declined' end,
    case when agreement.proposed_side = 'creator' then '/studio/creators/' else '/me/collaborations/' end || collab.id,
    jsonb_build_object('collaboration_id', collab.id)
  );
  return current_version;
end;
$$;

-- 변경안 거두기 (제안한 쪽, 상대가 응답하기 전)
create function public.withdraw_agreement_change(p_agreement_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  agreement public.collaboration_agreements;
  collab public.collaborations;
  side public.agreement_side;
begin
  select * into agreement from public.collaboration_agreements where id = p_agreement_id for update;
  if found then
    select * into collab from public.collaborations where id = agreement.collaboration_id;
    side := private.agreement_side_of(collab);
  end if;
  if agreement.id is null or side is null then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if agreement.base_id is null or agreement.status <> 'pending' or agreement.expires_at <= now()
     or agreement.proposed_side <> side then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;

  update public.collaboration_agreements
  set status = 'withdrawn', responded_by = uid, responded_at = now()
  where id = agreement.id;
end;
$$;

-- ---------------------------------------------------------------------------
-- 예약 작업: 기한 지난 조건서·변경안 만료. 처음 조건서가 만료되면 협업 종료 (사유 agreement_expired)
-- pg_cron 등록은 10단계 (매시간)
-- ---------------------------------------------------------------------------
create function private.expire_agreements()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  expired record;
  expired_count integer := 0;
begin
  for expired in
    update public.collaboration_agreements
    set status = 'expired', responded_at = expires_at
    where status = 'pending' and expires_at <= now()
    returning collaboration_id, base_id
  loop
    expired_count := expired_count + 1;
    if expired.base_id is null then
      update public.collaborations
      set stage = 'ended', ended_at = now(), end_reason = 'agreement_expired'
      where id = expired.collaboration_id and stage = 'agreement';
      perform private.notify(
        array[c.creator_id] || private.org_member_ids(c.org_id), 'agreement.expired', null,
        jsonb_build_object('collaboration_id', c.id)
      )
      from public.collaborations c where c.id = expired.collaboration_id;
    end if;
  end loop;
  return expired_count;
end;
$$;

revoke execute on function private.expire_agreements() from public;

grant execute on function
  public.save_brand_identity(uuid, public.brand_identity_kind, text, text, text, text, text),
  public.accept_agreement(uuid),
  public.decline_agreement(uuid),
  public.propose_agreement_change(
    uuid, public.pay_type, bigint, integer, integer, public.usage_rights, boolean, text, text
  ),
  public.respond_agreement_change(uuid, boolean),
  public.withdraw_agreement_change(uuid)
to authenticated;
