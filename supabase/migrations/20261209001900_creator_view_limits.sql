-- 크리에이터 프로필 전체 열람 한도 (policy/crawling.md 크리에이터 열람 한도).
--   · 지원·채팅 관계가 없는 크리에이터의 프로필 전체 열람은 크리에이터 1명 = 1회. 같은 날 다시 보는 건 안 센다.
--   · 계정당 하루(서울 기준) 100명, 1분에 20명을 넘으면 열리지 않는다 (사람인지 확인 화면은 봇 차단과 함께 붙일 때까지 잠시 막는 것으로 대신).
--   · 누가 어떤 크리에이터를 봤는지 creator_profile_views 에 남는다.
-- 한도를 앱이 아니라 DB 가 지키도록, 인증된 회사·매니저가 전체 정보를 읽는 조건에 "오늘 열람 기록이 있음"을 넣는다.
-- 열람 기록은 open_creator_profile RPC 만 만들 수 있고 한도를 넘으면 만들어 주지 않는다 (PostgREST 로 직접 읽어도 못 가져간다).

-- 이 크리에이터와 내 브랜드에 관계가 있는지: 내 브랜드 공고에 지원했거나, 내 브랜드와 열린 채팅방이 있다 (한도에 안 셈)
create function private.has_creator_relation(creator uuid)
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
    where a.creator_id = creator and m.profile_id = (select auth.uid()) and m.status = 'active'
  ) or exists (
    select 1
    from public.conversations c
    join public.org_members m on m.org_id = c.org_id
    where c.creator_id = creator and c.status = 'active' and m.profile_id = (select auth.uid()) and m.status = 'active'
  );
$$;

grant execute on function private.has_creator_relation(uuid) to anon, authenticated, service_role;

create or replace function private.can_view_full_creator(creator uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  return creator = (select auth.uid())
    or private.is_admin()
    or private.has_creator_relation(creator)
    or (
      private.is_verified_brand_member()
      and exists (
        select 1 from public.creator_profile_views v
        where v.viewer_id = (select auth.uid()) and v.creator_id = creator
          and v.viewed_on = (now() at time zone 'Asia/Seoul')::date
      )
    );
end;
$$;

-- 프로필을 열기 전에 부른다. 'ok' 면 전체 정보를 읽을 수 있고, 'limited' 면 오늘 한도에 도달해 기본 정보만 보인다.
-- 로그인 안 했거나, 인증된 회사·매니저가 아니거나, 본인·관리자·관계가 있는 크리에이터면 세지 않고 'ok' (전체 정보 여부는 RLS 가 정한다)
create function public.open_creator_profile(p_handle text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  creator uuid;
  today date := (now() at time zone 'Asia/Seoul')::date;
begin
  if uid is null then
    return 'ok';
  end if;
  select cp.profile_id into creator
  from public.creator_profiles cp
  where cp.handle = p_handle and private.is_profile_active(cp.profile_id);
  if creator is null or creator = uid or private.is_admin()
     or not private.is_verified_brand_member() or private.has_creator_relation(creator) then
    return 'ok';
  end if;
  if exists (select 1 from public.creator_profile_views v where v.viewer_id = uid and v.creator_id = creator and v.viewed_on = today) then
    return 'ok';
  end if;
  if (select count(*) from public.creator_profile_views v where v.viewer_id = uid and v.viewed_on = today) >= 100
     or (select count(*) from public.creator_profile_views v where v.viewer_id = uid and v.first_viewed_at > now() - interval '1 minute') >= 20 then
    return 'limited';
  end if;
  insert into public.creator_profile_views (viewer_id, creator_id, viewed_on) values (uid, creator, today);
  return 'ok';
end;
$$;

grant execute on function public.open_creator_profile(text) to authenticated;
