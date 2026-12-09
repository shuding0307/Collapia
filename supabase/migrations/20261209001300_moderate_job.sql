-- 공고 관리 처리 (API 3-9 moderateJob, spec/admin A3, policy/reports-and-sanctions). 관리자만, 모두 audit_logs 에 남긴다.
--   clear         문제 없음: 자동 감지 검토 사유를 지운다 (그 뒤에 접수된 신고는 다시 검토 사유가 된다)
--   request_edit  수정 요청(사유 필수): 게시한 공고는 고칠 수 없어서 등록자가 마감하고 새로 올리라는 안내가 된다. 등록자 알림
--   hide          숨김(사유 필수): 검색·상세에서 빠진다 (jobs.hidden_at). 등록자 알림 + 지원자에게 "공고가 내려갔어요"
--   unhide        숨김 해제: 마감일이 지났으면 마감으로 돌아간다
--   delete        삭제(사유 필수): 협업이 시작된 공고는 지울 수 없다 (숨김을 쓴다). 등록자 알림 + 지원자 알림
-- 처리 사유는 등록자(와 그 브랜드 멤버)만 읽는 job_moderation 에 둔다. jobs 는 누구나 읽어서 거기에 두지 않는다.
create table public.job_moderation (
  job_id uuid primary key references public.jobs (id) on delete cascade,
  review_cleared_at timestamptz,
  edit_requested boolean not null default false,
  message text check (char_length(message) <= 500),
  decided_at timestamptz,
  decided_by uuid references public.profiles (id) on delete set null
);

alter table public.job_moderation enable row level security;

grant select on public.job_moderation to authenticated;

create policy job_moderation_select on public.job_moderation
  for select to authenticated
  using ((select private.is_admin()) or (select private.is_job_org_member(job_id)));

create function public.moderate_job(p_job_id uuid, p_action text, p_message text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  job public.jobs;
  note text := nullif(trim(p_message), '');
  is_published boolean;
  applicants uuid[];
begin
  if not private.is_admin() then
    perform private.raise_app_error('FORBIDDEN');
  end if;
  select * into job from public.jobs where id = p_job_id for update;
  if not found then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if p_action not in ('clear', 'request_edit', 'hide', 'unhide', 'delete') then
    perform private.raise_app_error('VALIDATION_FAILED', 'action');
  end if;
  -- 임시저장은 게시 전이라 처리하지 않는다
  if job.status = 'draft' then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;
  is_published := job.hidden_at is null;

  if p_action in ('request_edit', 'hide', 'delete') and (note is null or char_length(note) > 500) then
    perform private.raise_app_error('VALIDATION_FAILED', 'message');
  end if;
  if (p_action in ('clear', 'request_edit', 'hide') and not is_published)
     or (p_action = 'unhide' and is_published) then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;
  if p_action = 'delete' and exists (select 1 from public.collaborations where job_id = p_job_id) then
    perform private.raise_app_error('INVALID_TRANSITION', 'collaboration');
  end if;

  select coalesce(array_agg(distinct creator_id), '{}') into applicants
  from public.applications where job_id = p_job_id and status in ('applied', 'reviewing', 'selected');

  if p_action = 'clear' then
    insert into public.job_moderation (job_id, review_cleared_at) values (p_job_id, now())
    on conflict (job_id) do update set review_cleared_at = now();
  elsif p_action = 'request_edit' then
    insert into public.job_moderation (job_id, edit_requested, message, decided_at, decided_by)
    values (p_job_id, true, note, now(), uid)
    on conflict (job_id) do update set edit_requested = true, message = note, decided_at = now(), decided_by = uid;
    perform private.notify(array[job.posted_by], 'job.edit_requested', '/jobs/' || p_job_id,
      jsonb_build_object('job_id', p_job_id, 'note', note));
  elsif p_action = 'hide' then
    update public.jobs set hidden_at = now() where id = p_job_id;
    insert into public.job_moderation (job_id, edit_requested, message, decided_at, decided_by)
    values (p_job_id, false, note, now(), uid)
    on conflict (job_id) do update set edit_requested = false, message = note, decided_at = now(), decided_by = uid;
    perform private.notify(array[job.posted_by], 'job.hidden', '/jobs/' || p_job_id,
      jsonb_build_object('job_id', p_job_id, 'note', note));
    perform private.notify(applicants, 'job.taken_down', '/me/applications', jsonb_build_object('job_id', p_job_id));
  elsif p_action = 'unhide' then
    update public.jobs
    set hidden_at = null,
        status = case when status = 'open' and not is_rolling and deadline is not null and deadline <= now()
                      then 'closed'::public.job_status else status end,
        closed_at = case when status = 'open' and not is_rolling and deadline is not null and deadline <= now()
                         then now() else closed_at end
    where id = p_job_id;
    update public.job_moderation set edit_requested = false, message = null, decided_at = now(), decided_by = uid
    where job_id = p_job_id;
  else
    perform private.notify(array[job.posted_by], 'job.deleted', null,
      jsonb_build_object('note', note, 'title', job.title));
    perform private.notify(applicants, 'job.taken_down', '/me/applications', jsonb_build_object('job_id', p_job_id));
    delete from public.jobs where id = p_job_id;
  end if;

  insert into public.audit_logs (actor_id, action, target_type, target_id, detail)
  values (uid, 'job.' || p_action, 'job', p_job_id, jsonb_strip_nulls(jsonb_build_object('title', job.title)));
end;
$$;

grant execute on function public.moderate_job(uuid, text, text) to authenticated;
