-- 게시 중인 공고 수정 (API 3-5 updateJob). 공고 행 + 지원서 질문 + 웜업 단계를 한 트랜잭션으로 고친다.
-- security invoker: save_job_draft 와 같이 지금의 RLS(그 브랜드 멤버만)·컬럼 권한을 그대로 쓴다. 상태는 바꾸지 않는다 (마감은 close_job).
-- 게시한 뒤에는 브랜드·공고 유형·통화를 바꾸지 않는다 (지원자가 본 조건과 캔버스 자동 질문·웜업이 유형에 묶여 있어서). p_job 에 있어도 무시한다.
-- 질문: 지원자가 없으면 통째로 다시 쓴다. 지원자가 있으면 기존 질문은 그대로 두고 새 선택 질문만 더한다
-- (p_questions 중 id 도 preset_key 도 없는 것. 필수 질문은 job_questions_lock 트리거가 막는다, API 3-5).
-- 웜업 단계는 선정할 때 협업으로 복사되므로 통째로 다시 써도 진행 중인 협업은 바뀌지 않는다.
create function public.update_open_job(
  p_job_id uuid,
  p_job jsonb,
  p_questions jsonb default '[]',
  p_warmup_steps jsonb default '[]'
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  job public.jobs;
  target public.jobs;
  next_order integer;
begin
  job := jsonb_populate_record(null::public.jobs, p_job);

  update public.jobs j
  set title = job.title, brief = job.brief,
      reference_video_urls = coalesce(job.reference_video_urls, '{}'), headcount = job.headcount,
      pay_type = job.pay_type, pay_amount = job.pay_amount,
      face_requirement = coalesce(job.face_requirement, 'any'), languages = coalesce(job.languages, '{}'),
      countries = coalesce(job.countries, '{}'), platforms = coalesce(job.platforms, '{}'),
      other_platforms = coalesce(job.other_platforms, '{}'), video_length_sec = job.video_length_sec,
      video_count = job.video_count, is_rolling = coalesce(job.is_rolling, false), deadline = job.deadline,
      product_shipping = coalesce(job.product_shipping, false), usage_rights = job.usage_rights,
      sample_required = coalesce(job.sample_required, false),
      auto_reject_on_knockout = coalesce(job.auto_reject_on_knockout, false)
  where j.id = p_job_id and j.status = 'open'
  returning j.* into target;
  if target.id is null then
    raise exception using errcode = 'P0001', message = 'NOT_FOUND', detail = '';
  end if;

  if exists (select 1 from public.applications a where a.job_id = p_job_id) then
    select coalesce(max(q.sort_order) + 1, 0) into next_order from public.job_questions q where q.job_id = p_job_id;
    insert into public.job_questions (job_id, sort_order, kind, label, required, options, knockout)
    select p_job_id, next_order + row_number() over (order by q.sort_order) - 1, q.kind, q.label,
           coalesce(q.required, false), q.options, q.knockout
    from jsonb_to_recordset(coalesce(p_questions, '[]')) as q(
      id uuid, sort_order integer, kind public.question_kind, label text, required boolean, options jsonb, knockout jsonb, preset_key text
    )
    where q.id is null and q.preset_key is null;
  else
    delete from public.job_questions q where q.job_id = p_job_id;
    insert into public.job_questions (job_id, sort_order, kind, label, required, options, knockout, preset_key)
    select p_job_id, q.sort_order, q.kind, q.label, coalesce(q.required, false), q.options, q.knockout, q.preset_key
    from jsonb_to_recordset(coalesce(p_questions, '[]')) as q(
      sort_order integer, kind public.question_kind, label text, required boolean, options jsonb, knockout jsonb, preset_key text
    );
  end if;

  delete from public.job_warmup_steps s where s.job_id = p_job_id;
  if target.job_type = 'canvas_ugc' then
    insert into public.job_warmup_steps (
      job_id, sort_order, title, description, platform, require_account_link, require_photo, require_note
    )
    select p_job_id, s.sort_order, s.title, s.description, s.platform,
           coalesce(s.require_account_link, false), coalesce(s.require_photo, false), coalesce(s.require_note, false)
    from jsonb_to_recordset(coalesce(p_warmup_steps, '[]')) as s(
      sort_order integer, title text, description text, platform public.platform,
      require_account_link boolean, require_photo boolean, require_note boolean
    );
  end if;
end;
$$;

grant execute on function public.update_open_job(uuid, jsonb, jsonb, jsonb) to authenticated;
