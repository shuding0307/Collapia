-- 매니저·에이전시 프로필 저장 (spec/profiles.md 04). 이름·언어(profiles)와 소속·유형·활동 국가·전문 분야(manager_profiles)를
-- 한 트랜잭션으로 쓴다. security invoker: 새 권한 없이 지금의 RLS(본인 행만)·컬럼 권한을 그대로 쓴다 (save_creator_basic_info 와 같은 방식).
create function public.save_manager_profile(p_manager jsonb, p_profile jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if not exists (select 1 from public.manager_profiles where profile_id = uid) then
    raise exception using errcode = 'P0001', message = 'FORBIDDEN', detail = '';
  end if;

  update public.manager_profiles
  set agency_name = nullif(p_manager ->> 'agency_name', ''),
      manager_type = (p_manager ->> 'manager_type')::public.manager_type,
      countries = coalesce(array(select jsonb_array_elements_text(p_manager -> 'countries')), '{}'),
      specialties = coalesce(array(select jsonb_array_elements_text(p_manager -> 'specialties')), '{}')
  where profile_id = uid;

  update public.profiles
  set display_name = p_profile ->> 'display_name',
      languages = coalesce(array(select jsonb_array_elements_text(p_profile -> 'languages')), '{}')
  where id = uid;
end;
$$;

grant execute on function public.save_manager_profile(jsonb, jsonb) to authenticated;
