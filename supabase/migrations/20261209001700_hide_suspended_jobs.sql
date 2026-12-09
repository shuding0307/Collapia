-- 정지한 계정의 공고 숨김 (policy/reports-and-sanctions 처리와 제재: 정지 = 쓰기 차단 + 공개 프로필·공고 숨김)
-- 공개 프로필(크리에이터·매니저)은 이미 is_profile_active 로 숨는다. 여기서는 정지한 사람이 올린 공고를 공개 목록·상세에서 숨기고,
-- 지원·제안도 막고, 브랜드의 게시 중 공고 수에서 뺀다. 정지가 풀리면 공고는 그대로 다시 보인다 (hidden_at 을 건드리지 않는다).

-- 공개 공고 조건에 "올린 사람이 정지 아님"을 더한다
drop policy jobs_select on public.jobs;
create policy jobs_select on public.jobs
  for select to anon, authenticated
  using (
    (status = 'open' and hidden_at is null and private.is_profile_active(posted_by))
    or (status = 'draft' and posted_by = (select auth.uid()))
    or private.is_job_org_member(id)
    or private.has_job_relation(id)
    or (select private.is_admin())
  );

-- 브랜드의 게시 중 공고 수 · 최근 공고 시각도 정지한 사람의 공고는 뺀다
create or replace function private.refresh_org_job_stats(p_org_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.organizations o
  set open_job_count = s.job_count, latest_job_at = s.latest
  from (
    select count(*)::int as job_count, max(j.published_at) as latest
    from public.jobs j
    where j.org_id = p_org_id and j.status = 'open' and j.hidden_at is null and j.published_at is not null
      and private.is_profile_active(j.posted_by)
  ) s
  where o.id = p_org_id;
$$;

-- 정지·해제로 상태가 바뀌면 그 사람이 올린 게시 중 공고가 있는 브랜드의 집계를 다시 센다
create function private.profiles_refresh_org_stats()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  org uuid;
begin
  for org in select distinct j.org_id from public.jobs j where j.posted_by = new.id and j.status = 'open' loop
    perform private.refresh_org_job_stats(org);
  end loop;
  return null;
end;
$$;

create trigger profiles_refresh_org_stats
  after update of status on public.profiles
  for each row when (old.status is distinct from new.status)
  execute function private.profiles_refresh_org_stats();

-- 지원 · 제안은 숨긴 공고처럼 정지한 사람의 공고에도 못 한다

CREATE OR REPLACE FUNCTION public.apply_to_job(p_job_id uuid, p_portfolio_item_ids uuid[] DEFAULT '{}'::uuid[], p_sample_urls text[] DEFAULT '{}'::text[], p_answers jsonb DEFAULT '[]'::jsonb, p_cover_note text DEFAULT NULL::text, p_offer_id uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  if not found or job.hidden_at is not null or not private.is_profile_active(job.posted_by) or job.status = 'draft' then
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

  -- 채팅방은 회사가 직접 걸었을 때만 열린다 (ADR-0020). 이미 열린 방이 있을 때만 지원 카드를 넣는다
  select id into conversation_id from public.conversations
  where org_id = job.org_id and creator_id = uid and status = 'active';
  if conversation_id is not null then
    perform private.post_message(conversation_id, null, 'system', null, p_job_id, application_id,
      jsonb_build_object('event', 'application.created', 'status', new_status));
  end if;

  perform private.notify(array[job.posted_by], 'application.received',
    '/studio/jobs/' || p_job_id || '/applicants', jsonb_build_object('job_id', p_job_id, 'application_id', application_id));
  if new_status = 'rejected' then
    perform private.notify(array[uid], 'application.rejected', '/me/applications',
      jsonb_build_object('job_id', p_job_id, 'application_id', application_id, 'auto', true));
  end if;

  return application_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.send_offer(p_job_id uuid, p_creator_id uuid, p_message text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  if job.status <> 'open' or job.hidden_at is not null or not private.is_profile_active(job.posted_by) or (not job.is_rolling and job.deadline <= now()) then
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

  -- 차단된 방이 있는 사이에는 제안도 보낼 수 없다 (ARCHITECTURE 8장)
  if exists (
    select 1 from public.conversations
    where org_id = job.org_id and creator_id = p_creator_id and blocked_by is not null
  ) then
    perform private.raise_app_error('FORBIDDEN', 'conversation is blocked');
  end if;

  -- 제안은 채팅방을 열지 않는다 (ADR-0020). 이미 열린 방이 있을 때만 제안 카드를 넣는다
  select id into conversation_id from public.conversations
  where org_id = job.org_id and creator_id = p_creator_id and status = 'active';

  begin
    insert into public.offers (job_id, creator_id, sent_by, message, conversation_id)
    values (p_job_id, p_creator_id, uid, p_message, conversation_id)
    returning id into offer_id;
  exception when unique_violation then
    perform private.raise_app_error('CONFLICT');
  end;

  if conversation_id is not null then
    perform private.post_message(conversation_id, uid, 'offer', p_message, p_job_id, null,
      jsonb_build_object('offer_id', offer_id));
  end if;
  -- 받은 제안은 내 지원 현황에서 본다
  perform private.notify(array[p_creator_id], 'offer.received', '/me/applications',
    jsonb_build_object('job_id', p_job_id, 'offer_id', offer_id));
  return offer_id;
end;
$function$;
