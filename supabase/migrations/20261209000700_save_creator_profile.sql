-- 크리에이터 프로필 저장을 섹션마다 한 번에 (dev-plan 1-3, ADR-0013). 지금까지는 앱이 행을 하나씩 지우고·고치고·넣다가
-- 중간에 실패하면 반쯤 저장된 채로 멈췄다. 섹션마다 RPC 하나가 한 트랜잭션으로 쓴다.
-- 모두 security invoker: 새 권한을 주지 않고 지금의 RLS(본인 행만)·컬럼 권한을 그대로 쓴다.
-- 목록 섹션은 화면의 목록에 맞춰 없어진 행은 지우고, 있던 행(내 행 id)은 고치고, 새 행(임시 id)은 만든다.
-- 반환값은 { "임시 id": "새 id" } (화면이 새 행의 id 를 바꿔 끼운다).

-- 기본 정보: creator_profiles + profiles (활동명·나라·언어)
create function public.save_creator_basic_info(p_creator jsonb, p_profile jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  current_handle text;
begin
  select handle into current_handle from public.creator_profiles where profile_id = uid;
  if not found then
    raise exception using errcode = 'P0001', message = 'FORBIDDEN', detail = '';
  end if;

  update public.creator_profiles
  set headline = p_creator ->> 'headline',
      bio = p_creator ->> 'bio',
      face_visibility = (p_creator ->> 'face_visibility')::public.face_visibility,
      rate_amount = (p_creator ->> 'rate_amount')::bigint,
      currency = (p_creator ->> 'currency')::public.currency_code,
      categories = coalesce(array(select jsonb_array_elements_text(p_creator -> 'categories')), '{}'),
      handle = coalesce(p_creator ->> 'handle', current_handle)
  where profile_id = uid;

  update public.profiles
  set display_name = p_profile ->> 'display_name',
      country = p_profile ->> 'country',
      languages = coalesce(array(select jsonb_array_elements_text(p_profile -> 'languages')), '{}')
  where id = uid;
end;
$$;

-- SNS 계정 + 크리에이터 찾기의 플랫폼 필터(creator_profiles.platforms)
create function public.save_social_accounts(p_accounts jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  item jsonb;
  ord integer := 0;
  new_id uuid;
  id_map jsonb := '{}';
begin
  delete from public.social_accounts a
  where a.creator_id = uid
    and a.id::text not in (select x ->> 'id' from jsonb_array_elements(coalesce(p_accounts, '[]')) as x);

  for item in select * from jsonb_array_elements(coalesce(p_accounts, '[]')) loop
    update public.social_accounts a
    set platform = (item ->> 'platform')::public.platform, url = item ->> 'url', label = item ->> 'label',
        description = item ->> 'description', sort_order = ord
    where a.creator_id = uid and a.id::text = item ->> 'id';
    if not found then
      insert into public.social_accounts (creator_id, platform, url, label, description, sort_order)
      values (uid, (item ->> 'platform')::public.platform, item ->> 'url', item ->> 'label', item ->> 'description', ord)
      returning id into new_id;
      id_map := id_map || jsonb_build_object(item ->> 'id', new_id);
    end if;
    ord := ord + 1;
  end loop;

  update public.creator_profiles
  set platforms = coalesce(
    (select array_agg(distinct (x ->> 'platform')::public.platform) from jsonb_array_elements(coalesce(p_accounts, '[]')) as x),
    '{}')
  where profile_id = uid;
  return id_map;
end;
$$;

-- 협업 경험 + 경험마다 연결한 SNS 계정 (연결은 통째로 다시 쓴다)
create function public.save_creator_experiences(p_experiences jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  item jsonb;
  ord integer := 0;
  row_id uuid;
  id_map jsonb := '{}';
begin
  delete from public.creator_experiences e
  where e.creator_id = uid
    and e.id::text not in (select x ->> 'id' from jsonb_array_elements(coalesce(p_experiences, '[]')) as x);

  for item in select * from jsonb_array_elements(coalesce(p_experiences, '[]')) loop
    update public.creator_experiences e
    set company_name = item ->> 'company_name', project_name = item ->> 'project_name',
        start_month = (item ->> 'start_month')::date, end_month = (item ->> 'end_month')::date,
        is_current = coalesce((item ->> 'is_current')::boolean, false), description = item ->> 'description',
        sort_order = ord
    where e.creator_id = uid and e.id::text = item ->> 'id'
    returning e.id into row_id;
    if not found then
      insert into public.creator_experiences (
        creator_id, company_name, project_name, start_month, end_month, is_current, description, sort_order
      )
      values (uid, item ->> 'company_name', item ->> 'project_name', (item ->> 'start_month')::date,
        (item ->> 'end_month')::date, coalesce((item ->> 'is_current')::boolean, false), item ->> 'description', ord)
      returning id into row_id;
      id_map := id_map || jsonb_build_object(item ->> 'id', row_id);
    end if;

    delete from public.experience_social_accounts l where l.experience_id = row_id;
    insert into public.experience_social_accounts (experience_id, social_account_id)
    select distinct row_id, account_id::uuid
    from jsonb_array_elements_text(coalesce(item -> 'social_account_ids', '[]')) as account_id;
    ord := ord + 1;
  end loop;
  return id_map;
end;
$$;

-- 포트폴리오 링크. 링크 주소는 고치는 권한이 없어서(컬럼 권한) 주소가 바뀐 항목은 지우고 새로 만든다.
create function public.save_portfolio_items(p_items jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  item jsonb;
  ord integer := 0;
  new_id uuid;
  id_map jsonb := '{}';
begin
  -- 화면에 없거나 주소가 바뀐 항목은 지운다
  delete from public.portfolio_items p
  where p.creator_id = uid
    and not exists (
      select 1 from jsonb_array_elements(coalesce(p_items, '[]')) as x
      where x ->> 'id' = p.id::text and x ->> 'external_url' = p.external_url
    );

  for item in select * from jsonb_array_elements(coalesce(p_items, '[]')) loop
    update public.portfolio_items p
    set title = item ->> 'title', platform = (item ->> 'platform')::public.platform, sort_order = ord
    where p.creator_id = uid and p.id::text = item ->> 'id';
    if not found then
      insert into public.portfolio_items (creator_id, external_url, title, platform, sort_order)
      values (uid, item ->> 'external_url', item ->> 'title', (item ->> 'platform')::public.platform, ord)
      returning id into new_id;
      id_map := id_map || jsonb_build_object(item ->> 'id', new_id);
    end if;
    ord := ord + 1;
  end loop;
  return id_map;
end;
$$;

grant execute on function
  public.save_creator_basic_info(jsonb, jsonb),
  public.save_social_accounts(jsonb),
  public.save_creator_experiences(jsonb),
  public.save_portfolio_items(jsonb)
to authenticated;
