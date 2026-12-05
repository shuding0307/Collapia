-- 알림 · 동의 · 웹 푸시 · 신고 · 서비스 의견 · 번역 캐시
-- 설계: NOTIFICATIONS.md 4장, ADR-0012(최소 알림), ADR-0017(번역), policy/reports-and-sanctions.md

create type public.notification_category as enum ('essential', 'job_info', 'marketing', 'legal');
create type public.outbox_status as enum ('pending', 'processing', 'sent', 'failed', 'skipped');
create type public.delivery_channel as enum ('email', 'webpush', 'alimtalk', 'sms');
create type public.notification_group as enum ('progress', 'account', 'recommendation', 'activity', 'promotion');
create type public.consent_type as enum (
  'age_14', 'terms', 'privacy', 'overseas_transfer', 'marketing_use', 'job_info_email', 'marketing_email'
);
create type public.consent_source as enum ('signup', 'settings', 'unsubscribe_link', 'reconfirm');
create type public.legal_document_kind as enum ('terms', 'privacy', 'marketing');
create type public.report_target as enum ('user', 'job', 'message', 'organization', 'review');
create type public.report_reason as enum ('scam', 'external_contact', 'external_payment', 'inappropriate', 'impersonation', 'other');
create type public.report_status as enum ('open', 'resolved', 'dismissed');
create type public.feedback_category as enum ('bug', 'inconvenience', 'suggestion', 'other');
create type public.feedback_status as enum ('new', 'reviewing', 'planned', 'done', 'closed');
create type public.translation_source as enum ('message', 'job');

-- ---------------------------------------------------------------------------
-- 알림. 화면 문구는 type + payload 로 클라이언트가 언어에 맞게 만든다 (title·body 는 선택)
-- ---------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  category public.notification_category not null default 'essential',
  title text,
  body text,
  link text check (link like '/%'),
  payload jsonb not null default '{}',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_user_idx on public.notifications (user_id, read_at, created_at desc);

alter table public.notifications enable row level security;

-- 외부 채널(메일 등) 발송 대기열. Edge Function(service role)만 다룬다
create table public.notification_outbox (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid references public.notifications (id) on delete set null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  category public.notification_category not null,
  payload jsonb not null default '{}',
  status public.outbox_status not null default 'pending',
  attempts integer not null default 0,
  next_attempt_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index notification_outbox_pending_idx on public.notification_outbox (next_attempt_at) where status = 'pending';

alter table public.notification_outbox enable row level security;

create table public.notification_deliveries (
  id uuid primary key default gen_random_uuid(),
  outbox_id uuid not null references public.notification_outbox (id) on delete cascade,
  channel public.delivery_channel not null,
  status public.outbox_status not null,
  provider_message_id text,
  error text,
  sent_at timestamptz
);

alter table public.notification_deliveries enable row level security;

create table public.notification_preferences (
  user_id uuid not null references public.profiles (id) on delete cascade,
  "group" public.notification_group not null,
  in_app boolean not null default true,
  email boolean not null default false,
  digest boolean not null default false,
  primary key (user_id, "group")
);

alter table public.notification_preferences enable row level security;

-- 동의 이력: 지우지 않고 쌓기만 한다 (법적 증빙)
create table public.consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  consent_type public.consent_type not null,
  granted boolean not null,
  document_version text,
  source public.consent_source not null,
  ip inet,
  user_agent text check (char_length(user_agent) <= 500),
  created_at timestamptz not null default now()
);

create index consent_records_user_idx on public.consent_records (user_id, consent_type, created_at desc);

alter table public.consent_records enable row level security;

-- 유형별 최신 동의 상태
create view public.user_consents with (security_invoker = true) as
  select distinct on (user_id, consent_type) user_id, consent_type, granted, document_version, created_at
  from public.consent_records
  order by user_id, consent_type, created_at desc;

-- 광고성(job_info·marketing) 그룹의 메일은 해당 동의가 있어야 켤 수 있다 (NOTIFICATIONS 4장)
create function private.check_notification_consent()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  needed public.consent_type;
begin
  if not new.email then
    return new;
  end if;
  needed := case new."group"
    when 'recommendation' then 'job_info_email'::public.consent_type
    when 'activity' then 'job_info_email'::public.consent_type
    when 'promotion' then 'marketing_email'::public.consent_type
    else null
  end;
  if needed is not null and not coalesce((
    select granted from public.consent_records
    where user_id = new.user_id and consent_type = needed
    order by created_at desc
    limit 1
  ), false) then
    perform private.raise_app_error('CONSENT_REQUIRED');
  end if;
  return new;
end;
$$;

create trigger notification_preferences_check_consent before insert or update on public.notification_preferences
  for each row execute function private.check_notification_consent();

create table public.legal_documents (
  id uuid primary key default gen_random_uuid(),
  kind public.legal_document_kind not null,
  version text not null,
  content_url text not null,
  effective_at timestamptz not null,
  unique (kind, version)
);

alter table public.legal_documents enable row level security;

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  endpoint text not null unique check (endpoint like 'https://%'),
  keys jsonb not null check (keys ? 'p256dh' and keys ? 'auth'),
  user_agent text check (char_length(user_agent) <= 500),
  created_at timestamptz not null default now()
);

create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

-- ---------------------------------------------------------------------------
-- 신고 · 서비스 의견
-- ---------------------------------------------------------------------------
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type public.report_target not null,
  target_id uuid not null,
  reason public.report_reason not null,
  detail text check (char_length(detail) <= 1000),
  status public.report_status not null default 'open',
  resolved_by uuid references public.profiles (id),
  resolution text check (char_length(resolution) <= 1000),
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create index reports_status_idx on public.reports (status, created_at);
create index reports_reporter_idx on public.reports (reporter_id, created_at desc);

alter table public.reports enable row level security;

create table public.service_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  category public.feedback_category not null,
  body text not null check (char_length(body) between 1 and 2000),
  page_url text check (char_length(page_url) <= 2000),
  user_agent text check (char_length(user_agent) <= 500),
  screenshot_paths text[] not null default '{}' check (cardinality(screenshot_paths) <= 3),
  status public.feedback_status not null default 'new',
  -- 관리자만 (컬럼 조회 권한 없음)
  internal_note text check (char_length(internal_note) <= 2000),
  reply text check (char_length(reply) <= 2000),
  replied_at timestamptz,
  created_at timestamptz not null default now()
);

create index service_feedback_user_idx on public.service_feedback (user_id, created_at desc);
create index service_feedback_status_idx on public.service_feedback (status, created_at);

alter table public.service_feedback enable row level security;

-- 하루 생성 한도 (신고 10건, 의견 10건 — policy/reports-and-sanctions.md, API 3-9)
create function private.limit_daily_rows()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner_column text := tg_argv[0];
  max_rows integer := tg_argv[1]::integer;
  current_count integer;
begin
  execute format(
    'select count(*) from %I.%I where %I::text = $1 and created_at > now() - interval ''1 day''',
    tg_table_schema, tg_table_name, owner_column
  ) into current_count using (to_jsonb(new) ->> owner_column);
  if current_count >= max_rows then
    perform private.raise_app_error('RATE_LIMITED');
  end if;
  return new;
end;
$$;

create trigger reports_daily_limit before insert on public.reports
  for each row execute function private.limit_daily_rows('reporter_id', '10');
create trigger service_feedback_daily_limit before insert on public.service_feedback
  for each row execute function private.limit_daily_rows('user_id', '10');

-- ---------------------------------------------------------------------------
-- 번역 캐시 · 사용량 (ADR-0017). 서버(service role)만 다룬다
-- ---------------------------------------------------------------------------
create table public.translations (
  id uuid primary key default gen_random_uuid(),
  source_type public.translation_source not null,
  source_id uuid not null,
  source_hash text not null,
  target_lang public.locale_code not null,
  text text not null,
  engine text not null default 'azure',
  created_at timestamptz not null default now(),
  unique (source_type, source_id, target_lang, source_hash)
);

alter table public.translations enable row level security;

create table public.translation_usage (
  month date primary key check (extract(day from month) = 1),
  chars bigint not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.translation_usage enable row level security;

create table public.translation_user_daily (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  count integer not null default 0,
  primary key (profile_id, day)
);

alter table public.translation_user_daily enable row level security;

-- ---------------------------------------------------------------------------
-- 정책
-- ---------------------------------------------------------------------------
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

create policy notifications_select_own on public.notifications
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy notifications_update_own on public.notifications
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

grant select, insert, update on public.notification_preferences to authenticated;

create policy notification_preferences_select_own on public.notification_preferences
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy notification_preferences_insert_own on public.notification_preferences
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy notification_preferences_update_own on public.notification_preferences
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- 동의: 본인이 읽고 추가만 (수정·삭제 없음). ip·user_agent 는 서버가 채워 넣는다
grant select on public.consent_records, public.user_consents to authenticated;
grant insert (user_id, consent_type, granted, document_version, source, ip, user_agent) on public.consent_records to authenticated;

create policy consent_records_select_own on public.consent_records
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy consent_records_insert_own on public.consent_records
  for insert to authenticated
  with check (user_id = (select auth.uid()));

grant select on public.legal_documents to anon, authenticated;
grant insert, update on public.legal_documents to authenticated;

create policy legal_documents_select on public.legal_documents
  for select to anon, authenticated
  using (true);

create policy legal_documents_insert_admin on public.legal_documents
  for insert to authenticated
  with check ((select private.is_admin()));

create policy legal_documents_update_admin on public.legal_documents
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

grant select, delete on public.push_subscriptions to authenticated;
grant insert (user_id, endpoint, keys, user_agent) on public.push_subscriptions to authenticated;

create policy push_subscriptions_select_own on public.push_subscriptions
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy push_subscriptions_insert_own on public.push_subscriptions
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy push_subscriptions_delete_own on public.push_subscriptions
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- 신고: 로그인 사용자가 만들고 관리자가 읽는다
grant select on public.reports to authenticated;
grant insert (reporter_id, target_type, target_id, reason, detail) on public.reports to authenticated;

create policy reports_select_admin on public.reports
  for select to authenticated
  using ((select private.is_admin()));

create policy reports_insert on public.reports
  for insert to authenticated
  with check (reporter_id = (select auth.uid()) and (select private.is_onboarded()));

-- 서비스 의견: 작성자는 답변까지 보고(internal_note 제외), 상태·답변은 관리자
-- internal_note 는 컬럼 권한이 없어 관리자 화면은 서버의 service role 로 읽는다
grant select (id, user_id, category, body, page_url, user_agent, screenshot_paths, status, reply, replied_at, created_at)
  on public.service_feedback to authenticated;
grant insert (user_id, category, body, page_url, user_agent, screenshot_paths) on public.service_feedback to authenticated;

create policy service_feedback_select on public.service_feedback
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

create policy service_feedback_insert_own on public.service_feedback
  for insert to authenticated
  with check (user_id = (select auth.uid()));

grant select on public.translation_usage to authenticated;

create policy translation_usage_select_admin on public.translation_usage
  for select to authenticated
  using ((select private.is_admin()));

-- notification_outbox · notification_deliveries · translations · translation_user_daily:
-- 정책 없음 = service role 만 (RLS 켜짐)

alter publication supabase_realtime add table public.notifications;
