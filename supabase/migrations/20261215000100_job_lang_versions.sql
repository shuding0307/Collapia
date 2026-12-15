-- 공고 영어 · 한국어 버전 (2026-12-15, 수현. spec/jobs.md 07·09, policy/language-and-translation 공고 언어 버전).
-- 회사 · 매니저는 공고 글(제목 · 브리프)을 영어나 한국어 중 하나 이상으로 쓴다 (둘 다 써도 된다). 자동 번역은 하지 않는다 (MVP).
-- 한 언어만 있으면 관리자가 공고 관리(A3)에서 비어 있는 언어로 직접 번역해 올릴 수 있다 (게시한 공고도).
-- 보는 쪽: 화면 언어의 버전, 없으면 다른 언어 버전.
--
-- 칸: title_en · brief_en · title_ko · brief_ko 가 언어별 글이다. 지금의 title · brief 는 "대표 글"로 남겨
-- 트리거가 채운다 (영어 버전이 있으면 영어, 없으면 한국어). 알림 · 채팅 · 지원 목록처럼 한 버전만 쓰는 곳은 그대로 title 을 읽는다.
-- content_lang 은 대표 글의 언어. 테이블을 따로 두지 않은 이유: 언어가 둘뿐이고 목록 · 상세가 jobs 한 번만 읽는다.

alter table public.jobs
  add column title_en text check (char_length(title_en) <= 100),
  add column brief_en text check (char_length(brief_en) <= 5000),
  add column title_ko text check (char_length(title_ko) <= 100),
  add column brief_ko text check (char_length(brief_ko) <= 5000),
  -- 그 언어 버전을 누가 올렸는지: brand(회사 · 매니저가 작성 화면에서) / admin(관리자가 번역해서)
  add column en_source text check (en_source in ('brand', 'admin')),
  add column ko_source text check (ko_source in ('brand', 'admin')),
  add column en_updated_at timestamptz,
  add column ko_updated_at timestamptz;

comment on column public.jobs.title is '대표 제목 (트리거가 채움: title_en, 없으면 title_ko). 언어별 글은 title_en · title_ko';
comment on column public.jobs.brief is '대표 브리프 (트리거가 채움: 대표 제목과 같은 언어)';
comment on column public.jobs.content_lang is '대표 글의 언어 (영어 버전이 있으면 en)';

grant insert (title_en, brief_en, title_ko, brief_ko), update (title_en, brief_en, title_ko, brief_ko)
  on public.jobs to authenticated;
-- 대표 글은 트리거만 고친다 (사용자가 title · brief 를 직접 쓰면 언어별 칸과 어긋난다)
revoke insert (title, brief), update (title, brief) on public.jobs from authenticated;

-- 언어별 칸이 바뀌면 출처 · 시각과 대표 글을 고친다. jobs_fill_derived 뒤에 돌도록 이름을 정했다 (같은 시점 트리거는 이름순).
-- 관리자 RPC 는 collapia.translated_lang 에 번역한 언어를 넣어 출처를 admin 으로 남긴다.
-- 언어별 칸 없이 title · brief 만 넣으면 (예전 방식 · 테스트 데이터) 한글 여부로 언어를 정해 옮긴다.
create function private.fill_job_lang_versions()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  translated text := nullif(current_setting('collapia.translated_lang', true), '');
  base_lang public.locale_code;
begin
  new.title_en := nullif(trim(new.title_en), '');
  new.brief_en := nullif(trim(new.brief_en), '');
  new.title_ko := nullif(trim(new.title_ko), '');
  new.brief_ko := nullif(trim(new.brief_ko), '');

  if tg_op = 'INSERT' and coalesce(new.title_en, new.brief_en, new.title_ko, new.brief_ko) is null
     and coalesce(trim(new.title), trim(new.brief), '') <> '' then
    if private.detect_lang(coalesce(new.title, '') || ' ' || coalesce(new.brief, '')) = 'ko' then
      new.title_ko := nullif(trim(new.title), '');
      new.brief_ko := nullif(trim(new.brief), '');
    else
      new.title_en := nullif(trim(new.title), '');
      new.brief_en := nullif(trim(new.brief), '');
    end if;
  end if;

  if new.title_en is null and new.brief_en is null then
    new.en_source := null;
    new.en_updated_at := null;
  elsif tg_op = 'INSERT' or new.title_en is distinct from old.title_en or new.brief_en is distinct from old.brief_en then
    new.en_source := case when translated = 'en' then 'admin' else 'brand' end;
    new.en_updated_at := now();
  end if;

  if new.title_ko is null and new.brief_ko is null then
    new.ko_source := null;
    new.ko_updated_at := null;
  elsif tg_op = 'INSERT' or new.title_ko is distinct from old.title_ko or new.brief_ko is distinct from old.brief_ko then
    new.ko_source := case when translated = 'ko' then 'admin' else 'brand' end;
    new.ko_updated_at := now();
  end if;

  base_lang := case
    when new.title_en is not null or new.brief_en is not null then 'en'
    when new.title_ko is not null or new.brief_ko is not null then 'ko'
  end;
  new.title := case base_lang when 'en' then new.title_en when 'ko' then new.title_ko end;
  new.brief := case base_lang when 'en' then new.brief_en when 'ko' then new.brief_ko end;
  new.content_lang := base_lang;
  return new;
end;
$$;

create trigger jobs_fill_lang_versions before insert or update of title_en, brief_en, title_ko, brief_ko on public.jobs
  for each row execute function private.fill_job_lang_versions();

-- 지금 있는 공고: 대표 글을 그 언어 칸으로 옮긴다 (출처는 brand)
update public.jobs
set title_ko = case when content_lang = 'ko' then title end,
    brief_ko = case when content_lang = 'ko' then brief end,
    title_en = case when content_lang is distinct from 'ko' then title end,
    brief_en = case when content_lang is distinct from 'ko' then brief end
where coalesce(title, brief) is not null;

-- 임시저장: 제목 · 브리프 대신 언어별 칸을 쓴다 (나머지는 20261209000600 과 같다). title · brief 는 트리거가 채운다.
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
      video_count, is_rolling, deadline, product_shipping, usage_rights, sample_required, auto_reject_on_knockout
    )
    values (
      p_org_id, (select auth.uid()), job.title_en, job.brief_en, job.title_ko, job.brief_ko, job.job_type,
      coalesce(job.reference_video_urls, '{}'), job.headcount, job.pay_type, job.pay_amount, job.currency,
      coalesce(job.face_requirement, 'any'), coalesce(job.languages, '{}'), coalesce(job.countries, '{}'),
      coalesce(job.platforms, '{}'), coalesce(job.other_platforms, '{}'), job.video_length_sec, job.video_count,
      coalesce(job.is_rolling, false), job.deadline, coalesce(job.product_shipping, false), job.usage_rights,
      coalesce(job.sample_required, false), coalesce(job.auto_reject_on_knockout, false)
    )
    returning id into target_id;
  else
    update public.jobs j
    set title_en = job.title_en, brief_en = job.brief_en, title_ko = job.title_ko, brief_ko = job.brief_ko,
        job_type = job.job_type,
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

-- 관리자 번역 (공고 관리 A3): 회사가 쓰지 않은 언어로 제목 · 브리프를 올린다 · 고친다 · 지운다 (둘 다 비우면 지움).
-- 회사가 쓴 버전은 건드리지 않는다 (INVALID_TRANSITION, detail brand_version). 임시저장 공고는 게시 뒤에 (INVALID_TRANSITION).
-- 제목 · 브리프는 함께 (VALIDATION_FAILED, detail title / brief). audit_logs 에 남긴다.
create function public.set_job_translation(p_job_id uuid, p_lang public.locale_code, p_title text, p_brief text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  job public.jobs;
  title_text text := nullif(trim(p_title), '');
  brief_text text := nullif(trim(p_brief), '');
  current_source text;
begin
  if not private.is_admin() then
    perform private.raise_app_error('FORBIDDEN');
  end if;
  if p_lang is null then
    perform private.raise_app_error('VALIDATION_FAILED', 'lang');
  end if;
  select * into job from public.jobs where id = p_job_id for update;
  if not found then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if job.status = 'draft' then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;
  current_source := case p_lang when 'en' then job.en_source else job.ko_source end;
  if current_source = 'brand' then
    perform private.raise_app_error('INVALID_TRANSITION', 'brand_version');
  end if;
  if (title_text is null) <> (brief_text is null) then
    perform private.raise_app_error('VALIDATION_FAILED', case when title_text is null then 'title' else 'brief' end);
  end if;
  if char_length(title_text) > 100 then
    perform private.raise_app_error('VALIDATION_FAILED', 'title');
  end if;
  if char_length(brief_text) > 5000 then
    perform private.raise_app_error('VALIDATION_FAILED', 'brief');
  end if;

  perform set_config('collapia.translated_lang', p_lang::text, true);
  if p_lang = 'en' then
    update public.jobs set title_en = title_text, brief_en = brief_text where id = p_job_id;
  else
    update public.jobs set title_ko = title_text, brief_ko = brief_text where id = p_job_id;
  end if;
  perform set_config('collapia.translated_lang', '', true);

  insert into public.audit_logs (actor_id, action, target_type, target_id, detail)
  values (
    uid,
    case when title_text is null then 'job.translation_removed' else 'job.translation_set' end,
    'job',
    p_job_id,
    jsonb_build_object('lang', p_lang)
  );
end;
$$;

revoke execute on function public.set_job_translation(uuid, public.locale_code, text, text) from public, anon;
grant execute on function public.set_job_translation(uuid, public.locale_code, text, text) to authenticated;
