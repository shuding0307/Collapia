-- 이용 한도 (policy/reports-and-sanctions 이용 한도 표): 지원 사용자당 시간당 20건, 업로드 사용자당 시간당 20건.
-- 제안(하루 30건) · 메시지(분당 30건) · 신고(하루 10건) · 서비스 의견(하루 10건)은 이미 각 RPC·트리거에 있다.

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

  -- 한 사람이 시간당 20건까지 지원할 수 있다 (policy/reports-and-sanctions 이용 한도)
  if (select count(*) from public.applications where creator_id = uid and created_at > now() - interval '1 hour') >= 20 then
    perform private.raise_app_error('RATE_LIMITED');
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

-- 업로드 요청 기록: 업로드 토큰을 발급할 때마다 한 줄 (사용자당 시간당 20건). 오래된 기록은 예약 작업(purge_old_logs)이 지운다.
create table public.upload_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index upload_requests_user_idx on public.upload_requests (user_id, created_at desc);

alter table public.upload_requests enable row level security;

-- 업로드 토큰을 발급하기 전에 부른다. 시간당 20건을 넘었으면 RATE_LIMITED, 아니면 한 건 센다.
create function public.consume_upload_slot()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
begin
  if (select count(*) from public.upload_requests where user_id = uid and created_at > now() - interval '1 hour') >= 20 then
    perform private.raise_app_error('RATE_LIMITED');
  end if;
  insert into public.upload_requests (user_id) values (uid);
end;
$$;

grant execute on function public.consume_upload_slot() to authenticated;

-- 오래된 기록 정리에 업로드 요청도 넣는다 (창이 1시간이라 하루 지난 것은 필요 없다)
create or replace function private.purge_old_logs()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  purged integer;
  purged_uploads integer;
begin
  delete from public.creator_search_log where created_at < now() - interval '7 days';
  get diagnostics purged = row_count;
  delete from public.upload_requests where created_at < now() - interval '1 day';
  get diagnostics purged_uploads = row_count;
  return purged + purged_uploads;
end;
$$;
