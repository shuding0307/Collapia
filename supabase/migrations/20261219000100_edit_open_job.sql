-- 게시한 공고는 지원자가 생기기 전까지 고칠 수 있다 (2026-12-19, 수현. policy/jobs-and-applications 공고).
--   2026-12-09 "게시한 공고는 고칠 수 없음" 을 부분적으로 되돌린다. 지원 행이 하나라도 생기면(취소 · 만료 포함) 다시 잠긴다.
--   게시한 공고 삭제는 그대로 불가 (2026-12-18).
--
-- update_open_job: 게시 중(open) 공고의 내용 · 지원서 질문 · 웜업 단계를 통째로 다시 쓴다 (save_job_draft 와 같은 모양).
--   - 그 브랜드 멤버만, 게시 중이고 운영팀이 숨기지 않았고 지원이 하나도 없을 때만.
--   - 공고 행을 for update 로 잠근다. 크리에이터의 지원 insert 는 FK 때문에 공고 행에 key share 잠금을 걸어서,
--     동시에 지원이 들어오면 이 함수가 기다렸다가 지원을 보고 CONFLICT 로 끝난다.
--   - 게시할 때와 같은 필수 항목 검사를 다시 한다 (실패하면 아무것도 남지 않는다).
--   - 브랜드(org_id) · 게시 시각 · 상태는 바꾸지 않는다.

-- 게시 필수 항목 검사를 함수로 뺀다 (publish_job 과 update_open_job 이 같이 쓴다). 내용은 20261215000200 의 publish_job 과 같다.
create function private.job_missing_fields(job public.jobs)
returns text[]
language plpgsql
stable
set search_path = ''
as $$
declare
  missing text[] := '{}';
begin
  if coalesce(trim(job.title), '') = '' then missing := array_append(missing, 'title'); end if;
  if job.job_type is null then missing := array_append(missing, 'job_type'); end if;
  if coalesce(trim(job.brief), '') = '' then missing := array_append(missing, 'brief'); end if;
  if job.headcount is null then missing := array_append(missing, 'headcount'); end if;
  if job.pay_type is null then missing := array_append(missing, 'pay_type'); end if;
  if job.pay_amount is null then missing := array_append(missing, 'pay_amount'); end if;
  if job.currency is null then missing := array_append(missing, 'currency'); end if;
  if job.video_length_sec is null then missing := array_append(missing, 'video_length_sec'); end if;
  if job.face_requirement is null then missing := array_append(missing, 'face_requirement'); end if;
  if job.sample_required is null then missing := array_append(missing, 'sample_required'); end if;
  if job.video_count is null and coalesce(trim(job.video_count_text), '') = '' then missing := array_append(missing, 'video_count'); end if;
  if cardinality(job.platforms) = 0 and cardinality(job.other_platforms) = 0 then missing := array_append(missing, 'platforms'); end if;
  if job.usage_rights is null
     or (job.usage_rights = 'custom' and coalesce(trim(job.usage_rights_detail ->> 'text'), '') = '') then
    missing := array_append(missing, 'usage_rights');
  end if;
  if not job.is_rolling and (job.deadline is null or job.deadline <= now()) then missing := array_append(missing, 'deadline'); end if;
  return missing;
end;
$$;

create or replace function public.publish_job(p_job_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  job public.jobs;
  org public.organizations;
  missing text[];
begin
  select * into job from public.jobs where id = p_job_id for update;
  if not found or not private.is_org_member(job.org_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if job.status <> 'draft' then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;

  missing := private.job_missing_fields(job);
  if cardinality(missing) > 0 then
    perform private.raise_app_error('VALIDATION_FAILED', array_to_string(missing, ','));
  end if;

  select * into org from public.organizations where id = job.org_id for update;
  if org.verification_status <> 'verified' and (
    select count(*) from public.jobs
    where org_id = job.org_id and status = 'open' and hidden_at is null
  ) >= 3 then
    perform private.raise_app_error('ORG_POST_LIMIT');
  end if;

  update public.jobs
  set status = 'open', published_at = coalesce(published_at, now())
  where id = p_job_id;
end;
$$;

create function public.update_open_job(
  p_job_id uuid,
  p_job jsonb,
  p_questions jsonb default '[]',
  p_warmup_steps jsonb default '[]'
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  job public.jobs;
  edited public.jobs;
  missing text[];
begin
  perform private.require_active_user();

  select * into job from public.jobs where id = p_job_id for update;
  if not found or not private.is_org_member(job.org_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if job.status <> 'open' then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;
  -- 운영팀이 숨긴 공고는 브랜드가 고쳐서 다시 드러낼 수 없다
  if job.hidden_at is not null then
    perform private.raise_app_error('FORBIDDEN');
  end if;
  if exists (select 1 from public.applications a where a.job_id = p_job_id) then
    perform private.raise_app_error('CONFLICT', 'has applications');
  end if;

  edited := jsonb_populate_record(null::public.jobs, p_job);

  update public.jobs j
  set title_en = edited.title_en, brief_en = edited.brief_en, title_ko = edited.title_ko, brief_ko = edited.brief_ko,
      job_type = edited.job_type,
      reference_video_urls = coalesce(edited.reference_video_urls, '{}'), headcount = edited.headcount,
      pay_type = edited.pay_type, pay_amount = edited.pay_amount, currency = edited.currency,
      face_requirement = edited.face_requirement, languages = coalesce(edited.languages, '{}'),
      countries = coalesce(edited.countries, '{}'), platforms = coalesce(edited.platforms, '{}'),
      other_platforms = coalesce(edited.other_platforms, '{}'), video_length_sec = edited.video_length_sec,
      video_count = edited.video_count, video_count_text = edited.video_count_text,
      is_rolling = coalesce(edited.is_rolling, false), deadline = edited.deadline,
      product_shipping = coalesce(edited.product_shipping, false), usage_rights = edited.usage_rights,
      usage_rights_detail = edited.usage_rights_detail, sample_required = edited.sample_required,
      auto_reject_on_knockout = coalesce(edited.auto_reject_on_knockout, false)
  where j.id = p_job_id;

  -- 대표 제목 · 브리프는 트리거가 채우므로 고친 뒤의 행으로 필수 항목을 본다
  select * into job from public.jobs where id = p_job_id;
  missing := private.job_missing_fields(job);
  if cardinality(missing) > 0 then
    perform private.raise_app_error('VALIDATION_FAILED', array_to_string(missing, ','));
  end if;

  delete from public.job_questions q where q.job_id = p_job_id;
  insert into public.job_questions (job_id, sort_order, kind, label, required, options, knockout, preset_key)
  select p_job_id, q.sort_order, q.kind, q.label, coalesce(q.required, false), q.options, q.knockout, q.preset_key
  from jsonb_to_recordset(coalesce(p_questions, '[]')) as q(
    sort_order integer, kind public.question_kind, label text, required boolean, options jsonb, knockout jsonb, preset_key text
  );

  delete from public.job_warmup_steps s where s.job_id = p_job_id;
  insert into public.job_warmup_steps (
    job_id, sort_order, title, description, platform, require_account_link, require_photo, require_note
  )
  select p_job_id, s.sort_order, s.title, s.description, s.platform,
         coalesce(s.require_account_link, false), coalesce(s.require_photo, false), coalesce(s.require_note, false)
  from jsonb_to_recordset(coalesce(p_warmup_steps, '[]')) as s(
    sort_order integer, title text, description text, platform public.platform,
    require_account_link boolean, require_photo boolean, require_note boolean
  );
end;
$$;

grant execute on function public.update_open_job(uuid, jsonb, jsonb, jsonb) to authenticated;
