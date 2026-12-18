-- 제품 배송도 화면에서 기본값 없이 직접 고른다 (2026-12-18, 수현): 임시저장에서는 비워 둘 수 있고(null), 게시하려면 있어야 한다.
--   (열 기본값 false 는 테스트 · 시드처럼 직접 넣는 행을 위해 남긴다. 이미 저장된 공고 값은 그대로)

alter table public.jobs
  alter column product_shipping drop not null,
  add constraint jobs_product_shipping_when_published check (status = 'draft' or product_shipping is not null);

-- 임시저장: 제품 배송을 비워 둔 채 저장할 수 있다 (나머지는 20261215000200 과 같다)
create or replace function public.save_job_draft(
  p_org_id uuid,
  p_job jsonb,
  p_questions jsonb default '[]',
  p_warmup_steps jsonb default '[]',
  p_job_id uuid default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  target_id uuid := p_job_id;
  job public.jobs;
begin
  job := jsonb_populate_record(null::public.jobs, p_job);

  if target_id is null then
    insert into public.jobs (
      org_id, posted_by, title_en, brief_en, title_ko, brief_ko, job_type, reference_video_urls, headcount, pay_type,
      pay_amount, currency, face_requirement, languages, countries, platforms, other_platforms, video_length_sec,
      video_count, video_count_text, is_rolling, deadline, product_shipping, usage_rights, usage_rights_detail,
      sample_required, auto_reject_on_knockout
    )
    values (
      p_org_id, (select auth.uid()), job.title_en, job.brief_en, job.title_ko, job.brief_ko, job.job_type,
      coalesce(job.reference_video_urls, '{}'), job.headcount, job.pay_type, job.pay_amount, job.currency,
      job.face_requirement, coalesce(job.languages, '{}'), coalesce(job.countries, '{}'),
      coalesce(job.platforms, '{}'), coalesce(job.other_platforms, '{}'), job.video_length_sec, job.video_count,
      job.video_count_text, coalesce(job.is_rolling, false), job.deadline, job.product_shipping,
      job.usage_rights, job.usage_rights_detail,
      job.sample_required, coalesce(job.auto_reject_on_knockout, false)
    )
    returning id into target_id;
  else
    update public.jobs j
    set title_en = job.title_en, brief_en = job.brief_en, title_ko = job.title_ko, brief_ko = job.brief_ko,
        job_type = job.job_type,
        reference_video_urls = coalesce(job.reference_video_urls, '{}'), headcount = job.headcount,
        pay_type = job.pay_type, pay_amount = job.pay_amount, currency = job.currency,
        face_requirement = job.face_requirement, languages = coalesce(job.languages, '{}'),
        countries = coalesce(job.countries, '{}'), platforms = coalesce(job.platforms, '{}'),
        other_platforms = coalesce(job.other_platforms, '{}'), video_length_sec = job.video_length_sec,
        video_count = job.video_count, video_count_text = job.video_count_text, is_rolling = coalesce(job.is_rolling, false), deadline = job.deadline,
        product_shipping = job.product_shipping, usage_rights = job.usage_rights,
        usage_rights_detail = job.usage_rights_detail,
        sample_required = job.sample_required,
        auto_reject_on_knockout = coalesce(job.auto_reject_on_knockout, false)
    where j.id = target_id and j.status = 'draft';
    if not found then
      raise exception using errcode = 'P0001', message = 'NOT_FOUND', detail = '';
    end if;
  end if;

  delete from public.job_questions q where q.job_id = target_id;
  insert into public.job_questions (job_id, sort_order, kind, label, required, options, knockout, preset_key)
  select target_id, q.sort_order, q.kind, q.label, coalesce(q.required, false), q.options, q.knockout, q.preset_key
  from jsonb_to_recordset(coalesce(p_questions, '[]')) as q(
    sort_order integer, kind public.question_kind, label text, required boolean, options jsonb, knockout jsonb, preset_key text
  );

  delete from public.job_warmup_steps s where s.job_id = target_id;
  insert into public.job_warmup_steps (
    job_id, sort_order, title, description, platform, require_account_link, require_photo, require_note
  )
  select target_id, s.sort_order, s.title, s.description, s.platform,
         coalesce(s.require_account_link, false), coalesce(s.require_photo, false), coalesce(s.require_note, false)
  from jsonb_to_recordset(coalesce(p_warmup_steps, '[]')) as s(
    sort_order integer, title text, description text, platform public.platform,
    require_account_link boolean, require_photo boolean, require_note boolean
  );

  return target_id;
end;
$$;

-- 게시 확인: 제품 배송도 필수 (나머지는 20261215000200 과 같다)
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
  missing text[] := '{}';
begin
  select * into job from public.jobs where id = p_job_id for update;
  if not found or not private.is_org_member(job.org_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if job.status <> 'draft' then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;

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
  if job.product_shipping is null then missing := array_append(missing, 'product_shipping'); end if;
  if job.video_count is null and coalesce(trim(job.video_count_text), '') = '' then missing := array_append(missing, 'video_count'); end if;
  if cardinality(job.platforms) = 0 and cardinality(job.other_platforms) = 0 then missing := array_append(missing, 'platforms'); end if;
  if job.usage_rights is null
     or (job.usage_rights = 'custom' and coalesce(trim(job.usage_rights_detail ->> 'text'), '') = '') then
    missing := array_append(missing, 'usage_rights');
  end if;
  if not job.is_rolling and (job.deadline is null or job.deadline <= now()) then missing := array_append(missing, 'deadline'); end if;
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
