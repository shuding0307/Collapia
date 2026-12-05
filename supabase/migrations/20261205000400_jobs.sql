-- 공고 · 지원서 질문 · 웜업 단계 · 관심 공고 · 환율
-- 설계: ARCHITECTURE 5·6장, API 3-5장, policy/jobs-and-applications.md

create type public.job_type as enum ('canvas_ugc', 'single_ugc', 'review_unboxing');
create type public.job_status as enum ('draft', 'open', 'closed', 'filled');
create type public.pay_type as enum ('per_video', 'fixed');
create type public.face_requirement as enum ('required', 'not_allowed', 'any');
create type public.usage_rights as enum ('organic', 'ads_30d', 'ads_90d', 'unlimited');
create type public.question_kind as enum ('yes_no', 'single_choice', 'multi_choice', 'number', 'short_text', 'long_text', 'url');

-- ---------------------------------------------------------------------------
-- 환율: 금액 정렬·필터용 USD 환산 (관리자가 갱신)
-- 금액은 통화별 최소 단위 정수(USD·EUR 센트, KRW 원)라서 "최소 단위 1 = USD 센트 몇"으로 저장한다
-- ---------------------------------------------------------------------------
create table public.currency_rates (
  currency public.currency_code primary key,
  usd_cents_per_minor_unit numeric(18, 8) not null check (usd_cents_per_minor_unit > 0),
  updated_at timestamptz not null default now()
);

create trigger currency_rates_set_updated_at before update on public.currency_rates
  for each row execute function private.set_updated_at();

alter table public.currency_rates enable row level security;

-- 초기값 (2026-12 기준 대략치, 관리자가 갱신)
insert into public.currency_rates (currency, usd_cents_per_minor_unit) values
  ('USD', 1),
  ('EUR', 1.08),
  ('KRW', 0.072);

grant select on public.currency_rates to anon, authenticated;
grant insert, update on public.currency_rates to authenticated;

create policy currency_rates_select on public.currency_rates
  for select to anon, authenticated
  using (true);

create policy currency_rates_insert_admin on public.currency_rates
  for insert to authenticated
  with check ((select private.is_admin()));

create policy currency_rates_update_admin on public.currency_rates
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- jobs: 초안은 부분 저장을 허용하고, 게시(publish_job) 때 필수 항목을 검사한다
-- ---------------------------------------------------------------------------
create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  posted_by uuid not null references public.profiles (id),
  title text check (char_length(title) <= 100),
  job_type public.job_type,
  brief text check (char_length(brief) <= 5000),
  -- 제목·브리프 원문 언어 (저장 때 한글 포함 여부로 정함, ADR-0017)
  content_lang public.locale_code,
  reference_video_urls text[] not null default '{}' check (cardinality(reference_video_urls) <= 5),
  attachment_paths text[] not null default '{}' check (cardinality(attachment_paths) <= 5),
  status public.job_status not null default 'draft',
  headcount integer check (headcount between 1 and 100),
  pay_type public.pay_type,
  pay_amount bigint check (pay_amount > 0),
  currency public.currency_code,
  pay_usd_equiv bigint,
  face_requirement public.face_requirement not null default 'any',
  languages text[] not null default '{}' check (cardinality(languages) <= 10),
  countries text[] not null default '{}' check (cardinality(countries) <= 30),
  platforms public.platform[] not null default '{}',
  video_length_sec integer check (video_length_sec between 1 and 90),
  video_count integer check (video_count between 1 and 50),
  is_rolling boolean not null default false,
  deadline timestamptz,
  product_shipping boolean not null default false,
  usage_rights public.usage_rights,
  usage_rights_detail jsonb,
  sample_required boolean not null default false,
  auto_reject_on_knockout boolean not null default false,
  published_at timestamptz,
  closed_at timestamptz,
  -- 관리자 숨김 (신고 처리)
  hidden_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status = 'draft' or is_rolling or deadline is not null)
);

create index jobs_org_idx on public.jobs (org_id, status);
create index jobs_open_published_idx on public.jobs (published_at desc, id) where status = 'open';
create index jobs_open_deadline_idx on public.jobs (deadline, id) where status = 'open';
create index jobs_open_pay_idx on public.jobs (pay_usd_equiv desc, id) where status = 'open';
create index jobs_title_trgm_idx on public.jobs using gin (title extensions.gin_trgm_ops);

create trigger jobs_set_updated_at before update on public.jobs
  for each row execute function private.set_updated_at();

-- USD 환산값과 원문 언어는 저장할 때 DB 가 채운다
create function private.fill_job_derived_columns()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.pay_usd_equiv = case
    when new.pay_amount is null or new.currency is null then null
    else round(new.pay_amount * (select usd_cents_per_minor_unit from public.currency_rates where currency = new.currency))::bigint
  end;
  new.content_lang = case
    when coalesce(new.title, '') = '' and coalesce(new.brief, '') = '' then null
    else private.detect_lang(coalesce(new.title, '') || ' ' || coalesce(new.brief, ''))
  end;
  return new;
end;
$$;

create trigger jobs_fill_derived before insert or update of pay_amount, currency, title, brief on public.jobs
  for each row execute function private.fill_job_derived_columns();

alter table public.jobs enable row level security;

-- ---------------------------------------------------------------------------
-- 지원서 질문 (공고당 최대 10개). knockout(자동 불합격 조건)은 크리에이터에게 보이지 않게
-- 컬럼 조회 권한을 주지 않고, 브랜드 멤버는 get_job_questions_for_brand() 로 읽는다
-- ---------------------------------------------------------------------------
create table public.job_questions (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  sort_order integer not null default 0,
  kind public.question_kind not null,
  label text not null check (char_length(label) between 1 and 200),
  help_text text check (char_length(help_text) <= 500),
  -- 선택형일 때 [{ "id": "opt_a", "label": "..." }]
  options jsonb check (options is null or jsonb_typeof(options) = 'array'),
  required boolean not null default false,
  knockout jsonb check (knockout is null or jsonb_typeof(knockout) = 'object'),
  preset_key text,
  created_at timestamptz not null default now()
);

create index job_questions_job_idx on public.job_questions (job_id, sort_order);

create trigger job_questions_limit before insert on public.job_questions
  for each row execute function private.limit_rows('job_id', '10');

alter table public.job_questions enable row level security;

-- 질문 템플릿 (관리자 관리)
create table public.question_presets (
  key text primary key,
  job_type public.job_type,
  kind public.question_kind not null,
  label_ko text not null,
  label_en text not null,
  options jsonb check (options is null or jsonb_typeof(options) = 'array'),
  sort_order integer not null default 0
);

alter table public.question_presets enable row level security;

insert into public.question_presets (key, job_type, kind, label_ko, label_en, sort_order) values
  ('dedicated_account', 'canvas_ugc', 'yes_no', '이 공고 전용 계정을 새로 만들어 운영할 수 있나요?', 'Can you create and run a new account just for this job?', 1),
  ('daily_uploads', 'canvas_ugc', 'number', '하루에 몇 개까지 올릴 수 있나요?', 'How many videos can you post per day?', 2);

-- 공고별 웜업 단계 (캔버스 UGC, 최대 10개, ADR-0018). 선정 때 협업으로 복사된다
create table public.job_warmup_steps (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  sort_order integer not null default 0,
  title text not null check (char_length(title) between 1 and 100),
  description text check (char_length(description) <= 1000),
  platform public.platform,
  require_account_link boolean not null default false,
  require_photo boolean not null default false,
  require_note boolean not null default false,
  created_at timestamptz not null default now()
);

create index job_warmup_steps_job_idx on public.job_warmup_steps (job_id, sort_order);

create trigger job_warmup_steps_limit before insert on public.job_warmup_steps
  for each row execute function private.limit_rows('job_id', '10');

alter table public.job_warmup_steps enable row level security;

create table public.saved_jobs (
  creator_id uuid not null references public.creator_profiles (profile_id) on delete cascade,
  job_id uuid not null references public.jobs (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (creator_id, job_id)
);

create index saved_jobs_job_idx on public.saved_jobs (job_id);

alter table public.saved_jobs enable row level security;

-- ---------------------------------------------------------------------------
-- 헬퍼
-- ---------------------------------------------------------------------------
create function private.is_job_org_member(job uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.jobs j
    join public.org_members m on m.org_id = j.org_id
    where j.id = job and m.profile_id = (select auth.uid()) and m.status = 'active'
  );
$$;

-- 이 공고에 지원했거나 제안을 받은 크리에이터 (마감 뒤에도 공고를 볼 수 있게)
create function private.has_job_relation(job uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  return exists (select 1 from public.applications where job_id = job and creator_id = (select auth.uid()))
    or exists (select 1 from public.offers where job_id = job and creator_id = (select auth.uid()));
end;
$$;

grant execute on function
  private.is_job_org_member(uuid),
  private.has_job_relation(uuid)
to anon, authenticated, service_role;

-- 지원자가 생긴 공고의 질문은 잠근다: 기존 질문 수정·삭제 불가, 선택 질문 추가만 (API 3-5)
create function private.lock_questions_after_applications()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_job uuid := coalesce(new.job_id, old.job_id);
begin
  if exists (select 1 from public.applications where job_id = target_job) then
    if tg_op <> 'INSERT' or new.required then
      perform private.raise_app_error('CONFLICT', 'questions are locked after the first application');
    end if;
  end if;
  return coalesce(new, old);
end;
$$;

create trigger job_questions_lock before insert or update or delete on public.job_questions
  for each row execute function private.lock_questions_after_applications();

-- ---------------------------------------------------------------------------
-- 정책
-- ---------------------------------------------------------------------------

-- jobs: open 이면 누구나 (관리자 숨김 제외), 그 외는 org 멤버·관계있는 크리에이터·관리자
-- open 전환은 publish_job, 마감은 close_job RPC 로만 (status 컬럼 권한 없음)
grant select on public.jobs to anon, authenticated;
grant insert (
  org_id, posted_by, title, job_type, brief, reference_video_urls, attachment_paths, headcount, pay_type, pay_amount,
  currency, face_requirement, languages, countries, platforms, video_length_sec, video_count, is_rolling, deadline,
  product_shipping, usage_rights, usage_rights_detail, sample_required, auto_reject_on_knockout
) on public.jobs to authenticated;
grant update (
  title, job_type, brief, reference_video_urls, attachment_paths, headcount, pay_type, pay_amount,
  currency, face_requirement, languages, countries, platforms, video_length_sec, video_count, is_rolling, deadline,
  product_shipping, usage_rights, usage_rights_detail, sample_required, auto_reject_on_knockout
) on public.jobs to authenticated;
grant delete on public.jobs to authenticated;

create policy jobs_select on public.jobs
  for select to anon, authenticated
  using (
    (status = 'open' and hidden_at is null)
    or private.is_job_org_member(id)
    or private.has_job_relation(id)
    or (select private.is_admin())
  );

create policy jobs_insert_member on public.jobs
  for insert to authenticated
  with check (
    private.is_org_member(org_id)
    and posted_by = (select auth.uid())
    and (select private.is_onboarded())
  );

create policy jobs_update_member on public.jobs
  for update to authenticated
  using (private.is_org_member(org_id) and (select private.is_onboarded()))
  with check (private.is_org_member(org_id));

create policy jobs_delete_draft on public.jobs
  for delete to authenticated
  using (status = 'draft' and private.is_org_member(org_id));

-- job_questions: knockout 을 뺀 컬럼만 조회 권한. 쓰기는 org 멤버
grant select (id, job_id, sort_order, kind, label, help_text, options, required, preset_key, created_at)
  on public.job_questions to anon, authenticated;
grant insert (job_id, sort_order, kind, label, help_text, options, required, knockout, preset_key)
  on public.job_questions to authenticated;
grant update (sort_order, kind, label, help_text, options, required, knockout, preset_key)
  on public.job_questions to authenticated;
grant delete on public.job_questions to authenticated;

create policy job_questions_select on public.job_questions
  for select to anon, authenticated
  using (exists (select 1 from public.jobs j where j.id = job_id));

create policy job_questions_insert_member on public.job_questions
  for insert to authenticated
  with check (private.is_job_org_member(job_id) and (select private.is_onboarded()));

create policy job_questions_update_member on public.job_questions
  for update to authenticated
  using (private.is_job_org_member(job_id) and (select private.is_onboarded()))
  with check (private.is_job_org_member(job_id));

create policy job_questions_delete_member on public.job_questions
  for delete to authenticated
  using (private.is_job_org_member(job_id));

grant select on public.question_presets to anon, authenticated;
grant insert, update, delete on public.question_presets to authenticated;

create policy question_presets_select on public.question_presets
  for select to anon, authenticated
  using (true);

create policy question_presets_insert_admin on public.question_presets
  for insert to authenticated
  with check ((select private.is_admin()));

create policy question_presets_update_admin on public.question_presets
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy question_presets_delete_admin on public.question_presets
  for delete to authenticated
  using ((select private.is_admin()));

-- job_warmup_steps: 공고를 볼 수 있는 사람이 읽고, org 멤버가 쓴다
grant select on public.job_warmup_steps to anon, authenticated;
grant insert (job_id, sort_order, title, description, platform, require_account_link, require_photo, require_note)
  on public.job_warmup_steps to authenticated;
grant update (sort_order, title, description, platform, require_account_link, require_photo, require_note)
  on public.job_warmup_steps to authenticated;
grant delete on public.job_warmup_steps to authenticated;

create policy job_warmup_steps_select on public.job_warmup_steps
  for select to anon, authenticated
  using (exists (select 1 from public.jobs j where j.id = job_id));

create policy job_warmup_steps_insert_member on public.job_warmup_steps
  for insert to authenticated
  with check (private.is_job_org_member(job_id) and (select private.is_onboarded()));

create policy job_warmup_steps_update_member on public.job_warmup_steps
  for update to authenticated
  using (private.is_job_org_member(job_id) and (select private.is_onboarded()))
  with check (private.is_job_org_member(job_id));

create policy job_warmup_steps_delete_member on public.job_warmup_steps
  for delete to authenticated
  using (private.is_job_org_member(job_id));

-- saved_jobs: 본인
grant select, insert, delete on public.saved_jobs to authenticated;

create policy saved_jobs_select_own on public.saved_jobs
  for select to authenticated
  using (creator_id = (select auth.uid()));

create policy saved_jobs_insert_own on public.saved_jobs
  for insert to authenticated
  with check (creator_id = (select auth.uid()) and (select private.is_onboarded()));

create policy saved_jobs_delete_own on public.saved_jobs
  for delete to authenticated
  using (creator_id = (select auth.uid()));
