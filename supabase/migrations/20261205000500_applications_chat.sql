-- 채팅방 · 제안 · 지원 · 샘플 · 답변 · 상태 이력 · 팀 메모 · 메시지
-- 설계: ARCHITECTURE 5·6·8장, API 3-6·3-7장, ADR-0013(다중 테이블 쓰기는 RPC), ADR-0015(브랜드↔크리에이터 방 하나)
-- 이 파일의 테이블은 쓰기 정책이 없다 (팀 메모 제외). 쓰기는 다음 마이그레이션의 RPC 로만

create type public.conversation_origin as enum ('application', 'offer', 'direct_request');
create type public.conversation_status as enum ('pending', 'active', 'declined', 'expired');
create type public.block_side as enum ('creator', 'brand');
create type public.offer_status as enum ('pending', 'accepted', 'declined', 'expired');
create type public.application_status as enum ('applied', 'reviewing', 'selected', 'rejected', 'withdrawn', 'expired');
create type public.rejection_reason_code as enum ('not_matching', 'sample_mismatch', 'headcount_filled', 'chose_other', 'other');
create type public.message_kind as enum ('user', 'system', 'offer', 'brand_feedback');

-- ---------------------------------------------------------------------------
-- conversations: 브랜드 ↔ 크리에이터 하나. 참여자 = 크리에이터 본인 + 그 org 의 active 멤버 전원
-- ---------------------------------------------------------------------------
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  creator_id uuid not null references public.creator_profiles (profile_id) on delete cascade,
  origin public.conversation_origin not null,
  status public.conversation_status not null,
  requested_by uuid references public.profiles (id) on delete set null,
  -- 프로필 채팅 요청 시각 (브랜드당 하루 20건 계산)
  requested_at timestamptz,
  -- pending 일 때 요청 14일 뒤
  expires_at timestamptz,
  blocked_by public.block_side,
  blocked_by_profile_id uuid references public.profiles (id) on delete set null,
  blocked_at timestamptz,
  last_message_at timestamptz,
  created_at timestamptz not null default now(),
  unique (org_id, creator_id)
);

create index conversations_creator_idx on public.conversations (creator_id, last_message_at desc);
create index conversations_org_idx on public.conversations (org_id, last_message_at desc);
create index conversations_pending_expiry_idx on public.conversations (expires_at) where status = 'pending';

alter table public.conversations enable row level security;

create table public.conversation_reads (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (conversation_id, profile_id)
);

alter table public.conversation_reads enable row level security;

-- ---------------------------------------------------------------------------
-- offers: 회사가 공고로 먼저 보내는 제안 (인증 브랜드만)
-- ---------------------------------------------------------------------------
create table public.offers (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  creator_id uuid not null references public.creator_profiles (profile_id) on delete cascade,
  sent_by uuid not null references public.profiles (id),
  message text check (char_length(message) <= 1000),
  status public.offer_status not null default 'pending',
  conversation_id uuid references public.conversations (id) on delete set null,
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  unique (job_id, creator_id)
);

create index offers_creator_idx on public.offers (creator_id, created_at desc);
create index offers_sent_by_idx on public.offers (sent_by, created_at desc);

alter table public.offers enable row level security;

-- ---------------------------------------------------------------------------
-- applications
-- ---------------------------------------------------------------------------
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  creator_id uuid not null references public.creator_profiles (profile_id) on delete cascade,
  offer_id uuid references public.offers (id) on delete set null,
  cover_note text check (char_length(cover_note) <= 2000),
  status public.application_status not null default 'applied',
  -- 질문 조건 충족 여부 (false 면 지원자 관리의 "조건 미충족" 칸)
  meets_requirements boolean not null default true,
  rejection_reason_code public.rejection_reason_code,
  rejection_reason text check (char_length(rejection_reason) <= 300),
  status_changed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 진행 중 지원은 공고당 하나. 취소·만료 뒤 재지원 허용, 불합격 뒤 재지원 차단은 apply_to_job 에서
create unique index applications_active_key on public.applications (job_id, creator_id)
  where status not in ('withdrawn', 'expired');
create index applications_job_idx on public.applications (job_id, status, created_at desc);
create index applications_creator_idx on public.applications (creator_id, created_at desc);

create trigger applications_set_updated_at before update on public.applications
  for each row execute function private.set_updated_at();

alter table public.applications enable row level security;

-- 지원서에 첨부한 포트폴리오 (최대 3개). 포트폴리오를 지워도 지원서가 깨지지 않게 지원 시점 값을 복사
create table public.application_portfolio_items (
  application_id uuid not null references public.applications (id) on delete cascade,
  sort_order integer not null check (sort_order between 0 and 2),
  portfolio_item_id uuid references public.portfolio_items (id) on delete set null,
  title_snapshot text,
  url_snapshot text not null,
  platform_snapshot public.platform,
  primary key (application_id, sort_order)
);

alter table public.application_portfolio_items enable row level security;

-- 공고 전용 샘플 (MVP 는 구글 드라이브 링크, ADR-0011). delete_after 는 상태가 바뀔 때 다시 계산
create table public.application_samples (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  url text not null check (private.is_allowed_link(url, false, true)),
  delete_after timestamptz,
  created_at timestamptz not null default now()
);

create index application_samples_application_idx on public.application_samples (application_id);
create index application_samples_delete_after_idx on public.application_samples (delete_after) where delete_after is not null;

alter table public.application_samples enable row level security;

create table public.application_answers (
  application_id uuid not null references public.applications (id) on delete cascade,
  question_id uuid not null references public.job_questions (id),
  value jsonb not null,
  passes_knockout boolean not null default true,
  primary key (application_id, question_id)
);

alter table public.application_answers enable row level security;

create table public.application_status_history (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  from_status public.application_status,
  to_status public.application_status not null,
  -- null 이면 시스템 (자동 불합격·만료)
  changed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index application_status_history_application_idx on public.application_status_history (application_id, created_at);

alter table public.application_status_history enable row level security;

-- 팀 내부 메모: 그 공고 org 의 active 멤버만. 크리에이터에게는 어떤 경로로도 보이지 않는다
create table public.application_notes (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  author_id uuid not null references public.profiles (id),
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index application_notes_application_idx on public.application_notes (application_id, created_at);

alter table public.application_notes enable row level security;

-- ---------------------------------------------------------------------------
-- messages
-- ---------------------------------------------------------------------------
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  -- system 메시지는 null
  sender_id uuid references public.profiles (id) on delete set null,
  kind public.message_kind not null default 'user',
  -- 어느 공고 이야기인지 (system·offer·brand_feedback 은 필수)
  job_id uuid references public.jobs (id) on delete set null,
  application_id uuid references public.applications (id) on delete set null,
  body text check (char_length(body) <= 2000),
  lang public.locale_code,
  -- 첨부 파일 경로 배열 (chat-attachments 버킷, 이미지·PDF)
  attachments jsonb not null default '[]' check (jsonb_typeof(attachments) = 'array' and jsonb_array_length(attachments) <= 5),
  -- 시스템·제안 카드 내용 (예: { "event": "application.status_changed", "to": "selected" })
  meta jsonb not null default '{}' check (jsonb_typeof(meta) = 'object'),
  created_at timestamptz not null default now(),
  check (kind = 'user' or job_id is not null),
  check (kind <> 'user' or sender_id is not null)
);

create index messages_conversation_idx on public.messages (conversation_id, created_at desc, id);
create index messages_sender_recent_idx on public.messages (sender_id, created_at desc);

alter table public.messages enable row level security;

-- ---------------------------------------------------------------------------
-- 헬퍼
-- ---------------------------------------------------------------------------
create function private.is_conversation_participant(conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.conversations c
    where c.id = conversation
      and (
        c.creator_id = (select auth.uid())
        or exists (
          select 1 from public.org_members m
          where m.org_id = c.org_id and m.profile_id = (select auth.uid()) and m.status = 'active'
        )
      )
  );
$$;

create function private.is_application_org_member(application uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.applications a
    join public.jobs j on j.id = a.job_id
    join public.org_members m on m.org_id = j.org_id
    where a.id = application and m.profile_id = (select auth.uid()) and m.status = 'active'
  );
$$;

-- 지원자 본인 또는 그 공고 org 의 active 멤버
create function private.is_application_party(application uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.applications where id = application and creator_id = (select auth.uid()))
    or private.is_application_org_member(application);
$$;

grant execute on function
  private.is_conversation_participant(uuid),
  private.is_application_org_member(uuid),
  private.is_application_party(uuid)
to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 정책 (읽기). 쓰기는 RPC 전용 — insert·update 정책을 두지 않는다
-- ---------------------------------------------------------------------------
grant select on public.conversations, public.conversation_reads, public.offers, public.applications,
  public.application_portfolio_items, public.application_samples, public.application_answers,
  public.application_status_history, public.messages
to authenticated;

create policy conversations_select on public.conversations
  for select to authenticated
  using (creator_id = (select auth.uid()) or private.is_org_member(org_id));

create policy conversation_reads_select_own on public.conversation_reads
  for select to authenticated
  using (profile_id = (select auth.uid()));

create policy offers_select on public.offers
  for select to authenticated
  using (creator_id = (select auth.uid()) or private.is_job_org_member(job_id));

create policy applications_select on public.applications
  for select to authenticated
  using (creator_id = (select auth.uid()) or private.is_job_org_member(job_id) or (select private.is_admin()));

-- 샘플·답변·첨부 포트폴리오: 지원자 본인 + 그 공고 org 멤버만 (샘플 링크를 남에게 보여주지 않음)
create policy application_portfolio_items_select on public.application_portfolio_items
  for select to authenticated
  using (private.is_application_party(application_id));

create policy application_samples_select on public.application_samples
  for select to authenticated
  using (private.is_application_party(application_id));

create policy application_answers_select on public.application_answers
  for select to authenticated
  using (private.is_application_party(application_id));

create policy application_status_history_select on public.application_status_history
  for select to authenticated
  using (private.is_application_party(application_id));

create policy messages_select on public.messages
  for select to authenticated
  using (private.is_conversation_participant(conversation_id));

-- 팀 메모: 그 org 멤버가 읽고 쓰고, 삭제는 작성자만
grant select, delete on public.application_notes to authenticated;
grant insert (application_id, author_id, body) on public.application_notes to authenticated;

create policy application_notes_select on public.application_notes
  for select to authenticated
  using (private.is_application_org_member(application_id));

create policy application_notes_insert on public.application_notes
  for insert to authenticated
  with check (
    private.is_application_org_member(application_id)
    and author_id = (select auth.uid())
    and (select private.is_onboarded())
  );

create policy application_notes_delete_own on public.application_notes
  for delete to authenticated
  using (author_id = (select auth.uid()) and private.is_application_org_member(application_id));

-- Realtime: 채팅 메시지, 지원자 보드 (RLS 가 적용돼 참여자·멤버만 받는다, API 6장)
alter publication supabase_realtime add table public.messages, public.applications;
