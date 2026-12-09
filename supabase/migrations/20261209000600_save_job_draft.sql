-- 공고 임시저장을 한 번에 (dev-plan 1-3, ADR-0013). 공고 행 + 지원서 질문 + 웜업 단계를 한 트랜잭션으로 써서
-- 중간에 실패하면 아무것도 남지 않는다 (지금까지는 앱이 순서대로 쓰다가 실패하면 반쯤 저장된 채로 멈췄다).
-- security invoker: 새 권한을 주지 않고 지금의 RLS(그 브랜드 멤버만)·컬럼 권한을 그대로 쓴다. 상태 바꾸기(게시·마감)는 여전히 publish_job·close_job.
-- p_job: jobs 의 쓸 수 있는 칸 (insert/update 권한이 있는 칸만). 빠진 칸 중 기본값이 있는 칸(배열·참거짓·얼굴 노출)은 기본값으로. p_questions·p_warmup_steps: 행 배열 (job_id 없이).
create function public.save_job_draft(
  p_org_id uuid,
  p_job jsonb,
  p_questions jsonb default '[]',
  p_warmup_steps jsonb default '[]',
  -- 고칠 임시저장 공고. 없으면 새로 만든다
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
      org_id, posted_by, title, job_type, brief, reference_video_urls, headcount, pay_type, pay_amount, currency,
      face_requirement, languages, countries, platforms, other_platforms, video_length_sec, video_count, is_rolling,
      deadline, product_shipping, usage_rights, sample_required, auto_reject_on_knockout
    )
    values (
      p_org_id, (select auth.uid()), job.title, job.job_type, job.brief, coalesce(job.reference_video_urls, '{}'),
      job.headcount, job.pay_type, job.pay_amount, job.currency, coalesce(job.face_requirement, 'any'), coalesce(job.languages, '{}'),
      coalesce(job.countries, '{}'), coalesce(job.platforms, '{}'), coalesce(job.other_platforms, '{}'),
      job.video_length_sec, job.video_count, coalesce(job.is_rolling, false), job.deadline,
      coalesce(job.product_shipping, false), job.usage_rights, coalesce(job.sample_required, false),
      coalesce(job.auto_reject_on_knockout, false)
    )
    returning id into target_id;
  else
    update public.jobs j
    set title = job.title, job_type = job.job_type, brief = job.brief,
        reference_video_urls = coalesce(job.reference_video_urls, '{}'), headcount = job.headcount,
        pay_type = job.pay_type, pay_amount = job.pay_amount, currency = job.currency,
        face_requirement = coalesce(job.face_requirement, 'any'), languages = coalesce(job.languages, '{}'),
        countries = coalesce(job.countries, '{}'), platforms = coalesce(job.platforms, '{}'),
        other_platforms = coalesce(job.other_platforms, '{}'), video_length_sec = job.video_length_sec,
        video_count = job.video_count, is_rolling = coalesce(job.is_rolling, false), deadline = job.deadline,
        product_shipping = coalesce(job.product_shipping, false), usage_rights = job.usage_rights,
        sample_required = coalesce(job.sample_required, false),
        auto_reject_on_knockout = coalesce(job.auto_reject_on_knockout, false)
    where j.id = target_id and j.status = 'draft';
    if not found then
      raise exception using errcode = 'P0001', message = 'NOT_FOUND', detail = '';
    end if;
  end if;

  -- 질문·웜업 단계는 통째로 다시 쓴다 (임시저장은 지원자가 없어 잠기지 않는다)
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

grant execute on function public.save_job_draft(uuid, jsonb, jsonb, jsonb, uuid) to authenticated;
