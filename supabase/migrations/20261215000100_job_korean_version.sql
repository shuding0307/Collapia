-- 공고 한국어 버전 (2026-12-15, 수현. spec/jobs.md 07·09, policy/language-and-translation 공고 언어 버전).
-- 공고 글(제목·브리프)은 영어가 기본이고 필수다: 지금의 title·brief 가 영어 버전이다.
-- 한국어 버전(title_ko·brief_ko)은 선택. 회사·매니저가 공고 작성 때 "한국어" 탭에서 올리거나,
-- 없으면 관리자가 공고 관리(A3)에서 직접 한국어 번역을 올린다 (게시한 공고도). 자동 번역은 하지 않는다 (MVP).
-- 보는 쪽: 한국어 화면이면 한국어 버전, 없으면 영어 버전. 영어 화면이면 영어 버전 (비어 있으면 한국어).
-- 테이블을 따로 두지 않고 jobs 에 칸을 더한다: 언어가 두 개뿐이고, 목록·상세가 이미 jobs 한 번만 읽는다.

alter table public.jobs
  add column title_ko text check (char_length(title_ko) <= 100),
  add column brief_ko text check (char_length(brief_ko) <= 5000),
  -- 한국어 버전을 누가 올렸는지: brand(회사·매니저가 작성 화면에서) / admin(관리자가 번역해서)
  add column ko_source text check (ko_source in ('brand', 'admin')),
  add column ko_updated_at timestamptz,
  check ((title_ko is null and brief_ko is null) = (ko_source is null));

comment on column public.jobs.title is '공고 제목 (영어 버전, 필수). 한국어 버전은 title_ko';
comment on column public.jobs.brief is '브리프 (영어 버전, 필수). 한국어 버전은 brief_ko';
comment on column public.jobs.title_ko is '공고 제목 한국어 버전 (선택). 한국어 화면에서 먼저 보이고, 없으면 title';
comment on column public.jobs.brief_ko is '브리프 한국어 버전 (선택). 한국어 화면에서 먼저 보이고, 없으면 brief';

-- 회사·매니저는 임시저장 때 한국어 버전을 같이 쓴다 (ko_source·ko_updated_at 은 아래 트리거가 채운다)
grant insert (title_ko, brief_ko), update (title_ko, brief_ko) on public.jobs to authenticated;

-- 한국어 칸이 바뀌면 출처와 시각을 고친다. 관리자 RPC 는 ko_source 를 'admin' 으로 직접 넣는다 (트리거가 덮어쓰지 않는다).
create function private.fill_job_ko_source()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.title_ko := nullif(trim(new.title_ko), '');
  new.brief_ko := nullif(trim(new.brief_ko), '');
  if new.title_ko is null and new.brief_ko is null then
    new.ko_source := null;
    new.ko_updated_at := null;
  elsif tg_op = 'INSERT'
     or new.title_ko is distinct from old.title_ko
     or new.brief_ko is distinct from old.brief_ko then
    new.ko_source := case when current_setting('collapia.ko_source', true) = 'admin' then 'admin' else 'brand' end;
    new.ko_updated_at := now();
  end if;
  return new;
end;
$$;

create trigger jobs_fill_ko_source before insert or update of title_ko, brief_ko on public.jobs
  for each row execute function private.fill_job_ko_source();

-- 임시저장: 한국어 버전 두 칸을 더한다 (나머지는 20261209000600 과 같다)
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
      org_id, posted_by, title, job_type, brief, title_ko, brief_ko, reference_video_urls, headcount, pay_type,
      pay_amount, currency, face_requirement, languages, countries, platforms, other_platforms, video_length_sec,
      video_count, is_rolling, deadline, product_shipping, usage_rights, sample_required, auto_reject_on_knockout
    )
    values (
      p_org_id, (select auth.uid()), job.title, job.job_type, job.brief, job.title_ko, job.brief_ko,
      coalesce(job.reference_video_urls, '{}'), job.headcount, job.pay_type, job.pay_amount, job.currency,
      coalesce(job.face_requirement, 'any'), coalesce(job.languages, '{}'), coalesce(job.countries, '{}'),
      coalesce(job.platforms, '{}'), coalesce(job.other_platforms, '{}'), job.video_length_sec, job.video_count,
      coalesce(job.is_rolling, false), job.deadline, coalesce(job.product_shipping, false), job.usage_rights,
      coalesce(job.sample_required, false), coalesce(job.auto_reject_on_knockout, false)
    )
    returning id into target_id;
  else
    update public.jobs j
    set title = job.title, job_type = job.job_type, brief = job.brief,
        title_ko = job.title_ko, brief_ko = job.brief_ko,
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

-- 관리자가 한국어 버전을 올린다·고친다·지운다 (공고 관리 A3). 임시저장이 아닌 공고(게시 중·마감·숨김)만.
-- 제목·브리프 둘 다 넣거나 둘 다 비운다 (둘 다 비우면 한국어 버전을 지운다). audit_logs 에 남긴다.
create function public.set_job_korean_version(p_job_id uuid, p_title_ko text, p_brief_ko text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  job_status public.job_status;
  title_text text := nullif(trim(p_title_ko), '');
  brief_text text := nullif(trim(p_brief_ko), '');
begin
  if not private.is_admin() then
    perform private.raise_app_error('FORBIDDEN');
  end if;
  select status into job_status from public.jobs where id = p_job_id for update;
  if not found then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if job_status = 'draft' then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;
  if (title_text is null) <> (brief_text is null) then
    perform private.raise_app_error('VALIDATION_FAILED', case when title_text is null then 'titleKo' else 'briefKo' end);
  end if;
  if char_length(title_text) > 100 then
    perform private.raise_app_error('VALIDATION_FAILED', 'titleKo');
  end if;
  if char_length(brief_text) > 5000 then
    perform private.raise_app_error('VALIDATION_FAILED', 'briefKo');
  end if;

  perform set_config('collapia.ko_source', 'admin', true);
  update public.jobs set title_ko = title_text, brief_ko = brief_text where id = p_job_id;
  perform set_config('collapia.ko_source', '', true);

  insert into public.audit_logs (actor_id, action, target_type, target_id, detail)
  values (
    uid,
    case when title_text is null then 'job.korean_version_removed' else 'job.korean_version_set' end,
    'job',
    p_job_id,
    '{}'::jsonb
  );
end;
$$;

revoke execute on function public.set_job_korean_version(uuid, text, text) from public, anon;
grant execute on function public.set_job_korean_version(uuid, text, text) to authenticated;
