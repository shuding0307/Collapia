-- 공개된 후기를 보여줄 읽기 함수 (policy/feedback-and-reviews "누가 보나").
-- 후기에 붙는 공고 이름·상대 이름은 지원·협업 행에 있어서 방문자가 직접 읽을 수 없다. 보여줄 칸만 돌려주는 읽기 전용 함수로 낸다.
-- 숨긴 후기(hidden_at)와 공개 전 후기는 나오지 않는다. 보수 응답(payment_received)은 돌려주지 않는다.
-- anon 에게는 실행 권한을 주지 않는다 (SECURITY 3장, 001_security_baseline). 비로그인 방문자에게 보여줄 브랜드 후기는
-- 서버가 service role 로 이 함수를 불러 공개 칸만 읽는다.

-- 브랜드 페이지: 크리에이터 → 브랜드 후기. 누구나 (검색엔진 포함)
create function public.list_org_reviews(p_org_id uuid)
returns table (id uuid, creator_name text, job_title text, rating smallint, body text, published_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, coalesce(p.display_name, cp.handle), j.title, r.rating, r.body, r.published_at
  from public.reviews r
  join public.creator_profiles cp on cp.profile_id = r.creator_id
  join public.profiles p on p.id = r.creator_id
  join public.applications a on a.id = r.application_id
  join public.jobs j on j.id = a.job_id
  where r.org_id = p_org_id
    and r.direction = 'creator_to_brand'
    and r.status = 'published'
    and r.hidden_at is null
  order by r.published_at desc;
$$;

-- 크리에이터 프로필: 브랜드 → 크리에이터 후기. 프로필 전체를 볼 수 있는 사람만 (본인, 인증된 회사·매니저, 관리자, 지원받은 브랜드)
create function public.list_creator_reviews(p_creator_id uuid)
returns table (id uuid, brand_name text, job_title text, rating smallint, body text, published_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, o.name, j.title, r.rating, r.body, r.published_at
  from public.reviews r
  join public.organizations o on o.id = r.org_id
  join public.applications a on a.id = r.application_id
  join public.jobs j on j.id = a.job_id
  where r.creator_id = p_creator_id
    and r.direction = 'brand_to_creator'
    and r.status = 'published'
    and r.hidden_at is null
    and private.can_view_full_creator(p_creator_id)
  order by r.published_at desc;
$$;

-- 브랜드 둘러보기 카드: 브랜드별 공개 후기 수와 평균 별점 (평균을 보여줄지는 화면이 3개 기준으로 정한다)
create function public.org_review_stats(p_org_ids uuid[])
returns table (org_id uuid, review_count integer, average numeric)
language sql
stable
security definer
set search_path = ''
as $$
  select r.org_id, count(*)::integer, round(avg(r.rating), 1)
  from public.reviews r
  where r.org_id = any (p_org_ids)
    and r.direction = 'creator_to_brand'
    and r.status = 'published'
    and r.hidden_at is null
  group by r.org_id;
$$;

grant execute on function
  public.list_org_reviews(uuid),
  public.list_creator_reviews(uuid),
  public.org_review_stats(uuid[])
to authenticated;
