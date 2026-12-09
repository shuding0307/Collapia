-- 크리에이터 찾기 (API 3-x searchCreators, spec/creator-search, policy/crawling 크리에이터 열람 한도).
-- 인증된 회사·매니저만. "크리에이터 찾기 노출"(is_public)을 켠 활성 크리에이터의 기본 정보만 돌려준다 (프로필 전체는 아님).
-- 결과 페이지를 열 때마다 기록하고 계정당 하루(서울 기준) 50페이지를 넘기면 RATE_LIMITED. 페이지 번호가 끝을 넘으면 마지막 페이지를 준다.
create table public.creator_search_log (
  id bigint generated always as identity primary key,
  viewer_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index creator_search_log_viewer_idx on public.creator_search_log (viewer_id, created_at desc);

alter table public.creator_search_log enable row level security;

grant select on public.creator_search_log to authenticated;

create policy creator_search_log_select_admin on public.creator_search_log
  for select to authenticated
  using ((select private.is_admin()));

-- 필터에 맞는 공개·활성 크리에이터 (찾기 결과와 "n명 보기" 숫자가 같은 기준을 쓰도록 한 곳에 둔다). 권한은 부르는 public 함수가 확인한다
create function private.found_creators(
  p_q text,
  p_categories text[],
  p_platforms public.platform[],
  p_country text,
  p_language text,
  p_face public.face_visibility
)
returns table (
  profile_id uuid,
  handle text,
  display_name text,
  country text,
  languages text[],
  categories text[],
  face_visibility public.face_visibility,
  headline text,
  created_at timestamptz,
  platforms public.platform[]
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  keyword text := nullif(trim(p_q), '');
  pattern text;
begin
  if keyword is not null then
    -- like 의 와일드카드는 글자 그대로 찾는다
    pattern := '%' || replace(replace(replace(left(keyword, 100), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;
  return query
  select cp.profile_id, cp.handle, p.display_name, p.country, p.languages, cp.categories,
    cp.face_visibility, cp.headline, cp.created_at,
    coalesce((select array_agg(distinct s.platform order by s.platform) from public.social_accounts s where s.creator_id = cp.profile_id), '{}')
  from public.creator_profiles cp
  join public.profiles p on p.id = cp.profile_id
  where cp.is_public and p.status = 'active' and p.onboarded_at is not null
    and (pattern is null or p.display_name ilike pattern or cp.headline ilike pattern)
    and (cardinality(coalesce(p_categories, '{}')) = 0 or cp.categories && p_categories)
    and (cardinality(coalesce(p_platforms, '{}')) = 0 or exists (
      select 1 from public.social_accounts s where s.creator_id = cp.profile_id and s.platform = any (p_platforms)))
    and (p_country is null or p.country = p_country)
    and (p_language is null or p_language = any (p.languages))
    and (p_face is null or cp.face_visibility = 'any' or cp.face_visibility = p_face);
end;
$$;

revoke execute on function private.found_creators(text, text[], public.platform[], text, text, public.face_visibility) from public;

create function public.search_creators(
  p_q text default null,
  p_categories text[] default '{}',
  p_platforms public.platform[] default '{}',
  p_country text default null,
  p_language text default null,
  p_face public.face_visibility default null,
  p_page integer default 1
)
returns table (
  handle text,
  display_name text,
  country text,
  languages text[],
  categories text[],
  face_visibility public.face_visibility,
  platforms public.platform[],
  headline text,
  total_count bigint,
  page integer
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  page_size constant integer := 20;
  current_page integer := greatest(coalesce(p_page, 1), 1);
begin
  if not private.is_verified_brand_member() then
    perform private.raise_app_error('ORG_NOT_VERIFIED');
  end if;
  if (select count(*) from public.creator_search_log l
      where l.viewer_id = uid
        and l.created_at >= (date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul')) >= 50 then
    perform private.raise_app_error('RATE_LIMITED');
  end if;
  insert into public.creator_search_log (viewer_id) values (uid);

  -- 걸러낸 전체 수로 페이지를 바로잡은 뒤 그 페이지만 돌려준다
  return query
  with numbered as (
    select f.*, row_number() over (order by f.created_at desc, f.profile_id) as rn, count(*) over () as total
    from private.found_creators(p_q, p_categories, p_platforms, p_country, p_language, p_face) f
  ),
  chosen as (
    select least(current_page, greatest(1, ceil(coalesce(max(n.total), 0) / page_size::numeric)::integer)) as page_no
    from numbered n
  )
  select n.handle, n.display_name, n.country, n.languages, n.categories, n.face_visibility, n.platforms,
    coalesce(n.headline, ''), n.total, c.page_no
  from numbered n, chosen c
  where n.rn > (c.page_no - 1) * page_size and n.rn <= c.page_no * page_size
  order by n.rn;
end;
$$;

grant execute on function public.search_creators(text, text[], public.platform[], text, text, public.face_visibility, integer) to authenticated;

-- 모바일 필터 시트의 "n명 보기". 숫자만 돌려주고 열람 한도에는 세지 않는다 (명단은 주지 않는다)
create function public.count_creators(
  p_q text default null,
  p_categories text[] default '{}',
  p_platforms public.platform[] default '{}',
  p_country text default null,
  p_language text default null,
  p_face public.face_visibility default null
)
returns bigint
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_active_user();
  if not private.is_verified_brand_member() then
    perform private.raise_app_error('ORG_NOT_VERIFIED');
  end if;
  return (select count(*) from private.found_creators(p_q, p_categories, p_platforms, p_country, p_language, p_face));
end;
$$;

grant execute on function public.count_creators(text, text[], public.platform[], text, text, public.face_visibility) to authenticated;
