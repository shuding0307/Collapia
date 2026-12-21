-- 공고 첨부 파일 (PDF · 이미지, 2026-12-22, 수현). 이전에는 화면에서 고른 파일 이름만 목록에 두고 올리지도 저장하지도 않았다.
--   - jobs.attachment_paths(이미 있던 열)에 job-attachments 버킷 경로, 새 열 attachment_names 에 원래 파일 이름 (같은 순서 · 같은 개수).
--   - 버킷은 비공개. 업로드는 그 브랜드 멤버만 ({org_id}/{uuid}.ext), 읽기는 그 브랜드 멤버와 "숨기지 않은 게시·마감 공고에 달린 파일"을 보는 로그인한 사람.
--   - 저장 RPC(save_job_draft · update_open_job)가 경로가 그 브랜드 폴더인지, 이름과 개수가 맞는지 확인한다.
--   - 어떤 공고에도 안 달린 채 24시간이 지난 파일은 정리 작업(orphan_storage_objects)이 지운다.

alter table public.jobs
  add column attachment_names text[] not null default '{}'
    check (cardinality(attachment_names) = cardinality(attachment_paths));

grant insert (attachment_names), update (attachment_names) on public.jobs to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('job-attachments', 'job-attachments', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

-- 파일 경로가 그 브랜드 폴더({org_id}/…)이고 이름과 개수가 맞는지 (아니면 VALIDATION_FAILED)
create function private.check_job_attachments(p_org_id uuid, p_paths text[], p_names text[])
returns void
language plpgsql
set search_path = ''
as $$
begin
  if cardinality(coalesce(p_paths, '{}')) <> cardinality(coalesce(p_names, '{}'))
     or cardinality(coalesce(p_paths, '{}')) > 5
     or exists (select 1 from unnest(coalesce(p_names, '{}')) n where n is null or char_length(n) > 200)
     or exists (
       select 1 from unnest(coalesce(p_paths, '{}')) p
       where p not like p_org_id::text || '/%' or p !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp|pdf)$'
     ) then
    perform private.raise_app_error('VALIDATION_FAILED', 'attachments');
  end if;
end;
$$;

-- 이 파일이 숨기지 않은 게시·마감 공고에 달려 있는지 (읽기 정책용)
create function private.is_visible_job_attachment(p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.jobs j
    where p_path = any (j.attachment_paths) and j.status in ('open', 'closed') and j.hidden_at is null
  );
$$;

grant execute on function
  private.check_job_attachments(uuid, text[], text[]),
  private.is_visible_job_attachment(text)
to anon, authenticated, service_role;

create policy job_attachments_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'job-attachments' and private.is_org_member(private.try_uuid(private.storage_folder(name, 1))));

create policy job_attachments_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'job-attachments'
    and (
      private.is_org_member(private.try_uuid(private.storage_folder(name, 1)))
      or private.is_visible_job_attachment(name)
    )
  );

-- 임시저장: 첨부 경로 · 이름을 함께 쓴다 (나머지는 20261215000200 과 같다)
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
  perform private.check_job_attachments(p_org_id, job.attachment_paths, job.attachment_names);

  if target_id is null then
    insert into public.jobs (
      org_id, posted_by, title_en, brief_en, title_ko, brief_ko, job_type, reference_video_urls, headcount, pay_type,
      pay_amount, currency, face_requirement, languages, countries, platforms, other_platforms, video_length_sec,
      video_count, video_count_text, is_rolling, deadline, product_shipping, usage_rights, usage_rights_detail,
      sample_required, auto_reject_on_knockout, attachment_paths, attachment_names
    )
    values (
      p_org_id, (select auth.uid()), job.title_en, job.brief_en, job.title_ko, job.brief_ko, job.job_type,
      coalesce(job.reference_video_urls, '{}'), job.headcount, job.pay_type, job.pay_amount, job.currency,
      job.face_requirement, coalesce(job.languages, '{}'), coalesce(job.countries, '{}'),
      coalesce(job.platforms, '{}'), coalesce(job.other_platforms, '{}'), job.video_length_sec, job.video_count,
      job.video_count_text, coalesce(job.is_rolling, false), job.deadline, coalesce(job.product_shipping, false),
      job.usage_rights, job.usage_rights_detail,
      job.sample_required, coalesce(job.auto_reject_on_knockout, false),
      coalesce(job.attachment_paths, '{}'), coalesce(job.attachment_names, '{}')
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
        product_shipping = coalesce(job.product_shipping, false), usage_rights = job.usage_rights,
        usage_rights_detail = job.usage_rights_detail,
        sample_required = job.sample_required,
        auto_reject_on_knockout = coalesce(job.auto_reject_on_knockout, false),
        attachment_paths = coalesce(job.attachment_paths, '{}'), attachment_names = coalesce(job.attachment_names, '{}')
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

-- 게시한 공고 수정: 첨부 경로 · 이름을 함께 고친다 (나머지는 20261219000100 과 같다)
create or replace function public.update_open_job(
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
  perform private.check_job_attachments(job.org_id, edited.attachment_paths, edited.attachment_names);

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
      auto_reject_on_knockout = coalesce(edited.auto_reject_on_knockout, false),
      attachment_paths = coalesce(edited.attachment_paths, '{}'), attachment_names = coalesce(edited.attachment_names, '{}')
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

-- 정리 작업: 공고에 안 달린 job-attachments 파일도 대상 (나머지는 20261209002500 과 같다)
create or replace function public.orphan_storage_objects(p_min_age interval default '24 hours', p_limit integer default 500)
returns table (bucket_id text, name text)
language sql
stable
security definer
set search_path = ''
as $$
  select o.bucket_id, o.name
  from storage.objects o
  where o.bucket_id in ('avatars', 'verification', 'chat-attachments', 'feedback-attachments', 'warmup-proofs', 'job-attachments')
    and o.created_at <= now() - p_min_age
    and not case o.bucket_id
      when 'avatars' then
        exists (select 1 from public.profiles where avatar_path = o.name)
        or exists (select 1 from public.organizations where logo_path = o.name or cover_path = o.name)
      when 'verification' then exists (select 1 from public.verification_requests where o.name = any (evidence_paths))
      when 'chat-attachments' then
        exists (select 1 from public.messages where attachments @> jsonb_build_array(jsonb_build_object('path', o.name)))
      when 'feedback-attachments' then exists (select 1 from public.service_feedback where o.name = any (screenshot_paths))
      when 'warmup-proofs' then exists (select 1 from public.collaboration_steps where o.name = any (photo_paths))
      when 'job-attachments' then exists (select 1 from public.jobs where o.name = any (attachment_paths))
      else true
    end
  order by o.created_at
  limit greatest(p_limit, 1);
$$;
