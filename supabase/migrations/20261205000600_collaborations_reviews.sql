-- 협업 · 웜업 단계 · 후기
-- 설계: ADR-0018, policy/collaboration.md, policy/feedback-and-reviews.md, API 3-9·3-11장
-- 쓰기는 RPC 전용

create type public.collaboration_kind as enum ('long_term', 'single');
create type public.collaboration_stage as enum ('warmup', 'review', 'active', 'ended');
create type public.collaboration_step_kind as enum ('activity_account', 'warmup');
create type public.collaboration_step_status as enum ('todo', 'submitted', 'approved', 'needs_revision');
create type public.review_direction as enum ('creator_to_brand', 'brand_to_creator');
create type public.review_status as enum ('submitted', 'published', 'hidden');
create type public.payment_received as enum ('received', 'not_yet', 'not_received');

-- 선정된 지원마다 하나. 캔버스 UGC = 장기(warmup 에서 시작), 나머지 = 단건(바로 active)
create table public.collaborations (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.applications (id) on delete cascade,
  job_id uuid not null references public.jobs (id) on delete cascade,
  org_id uuid not null references public.organizations (id) on delete cascade,
  creator_id uuid not null references public.creator_profiles (profile_id) on delete cascade,
  kind public.collaboration_kind not null,
  stage public.collaboration_stage not null,
  activated_at timestamptz,
  activated_by uuid references public.profiles (id) on delete set null,
  ended_at timestamptz,
  ended_by uuid references public.profiles (id) on delete set null,
  -- 웜업 인증 사진 삭제 예정일 (종료 90일 뒤)
  photos_delete_after timestamptz,
  created_at timestamptz not null default now(),
  check (stage not in ('active', 'ended') or activated_at is not null),
  check (stage <> 'ended' or ended_at is not null),
  check (kind = 'long_term' or stage in ('active', 'ended'))
);

create index collaborations_org_idx on public.collaborations (org_id, stage);
create index collaborations_creator_idx on public.collaborations (creator_id, stage);

alter table public.collaborations enable row level security;

-- 장기 협업 단계: 플랫폼별 활동 계정 등록 + 공고 웜업 단계 복사본
create table public.collaboration_steps (
  id uuid primary key default gen_random_uuid(),
  collaboration_id uuid not null references public.collaborations (id) on delete cascade,
  kind public.collaboration_step_kind not null,
  sort_order integer not null default 0,
  title text not null check (char_length(title) between 1 and 100),
  description text check (char_length(description) <= 1000),
  platform public.platform,
  require_account_link boolean not null default false,
  require_photo boolean not null default false,
  require_note boolean not null default false,
  status public.collaboration_step_status not null default 'todo',
  account_url text check (account_url is null or private.is_allowed_link(account_url, true, false)),
  photo_paths text[] not null default '{}' check (cardinality(photo_paths) <= 3),
  note text check (char_length(note) <= 500),
  submitted_at timestamptz,
  reviewed_by uuid references public.profiles (id) on delete set null,
  review_note text check (char_length(review_note) <= 500),
  reviewed_at timestamptz,
  check (kind <> 'activity_account' or (require_account_link and platform is not null))
);

create index collaboration_steps_collaboration_idx on public.collaboration_steps (collaboration_id, sort_order);

alter table public.collaboration_steps enable row level security;

-- 후기: 방향별 하나. 서로 모르게 쓰고 둘 다 쓰면(또는 종료 14일 뒤) 공개
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  collaboration_id uuid not null references public.collaborations (id) on delete cascade,
  org_id uuid not null references public.organizations (id) on delete cascade,
  creator_id uuid not null references public.creator_profiles (profile_id) on delete cascade,
  direction public.review_direction not null,
  reviewer_id uuid not null references public.profiles (id),
  rating smallint not null check (rating between 1 and 5),
  body text check (char_length(body) <= 500),
  -- 크리에이터 → 브랜드만, 관리자만 본다 (컬럼 조회 권한 없음)
  payment_received public.payment_received,
  status public.review_status not null default 'submitted',
  submitted_at timestamptz not null default now(),
  published_at timestamptz,
  hidden_at timestamptz,
  unique (application_id, direction),
  check (direction = 'creator_to_brand' or payment_received is null)
);

create index reviews_org_idx on public.reviews (org_id, published_at desc) where status = 'published';
create index reviews_creator_idx on public.reviews (creator_id, published_at desc) where status = 'published';

alter table public.reviews enable row level security;

-- ---------------------------------------------------------------------------
-- 정책 (읽기)
-- ---------------------------------------------------------------------------
grant select on public.collaborations, public.collaboration_steps to authenticated;

create policy collaborations_select on public.collaborations
  for select to authenticated
  using (creator_id = (select auth.uid()) or private.is_org_member(org_id));

create policy collaboration_steps_select on public.collaboration_steps
  for select to authenticated
  using (exists (select 1 from public.collaborations c where c.id = collaboration_id));

-- 공개 전에는 작성자 본인만. 공개 뒤: 크리에이터→브랜드는 누구나, 브랜드→크리에이터는 프로필 전체를 볼 수 있는 사람
grant select (
  id, application_id, collaboration_id, org_id, creator_id, direction, reviewer_id, rating, body, status,
  submitted_at, published_at, hidden_at
) on public.reviews to anon, authenticated;

create policy reviews_select on public.reviews
  for select to anon, authenticated
  using (
    reviewer_id = (select auth.uid())
    or (select private.is_admin())
    or (status = 'published' and direction = 'creator_to_brand')
    or (status = 'published' and direction = 'brand_to_creator' and private.can_view_full_creator(creator_id))
  );
