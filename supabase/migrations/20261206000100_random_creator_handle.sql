-- 크리에이터 handle 을 활동명과 상관없이 임의로 만든다 (2026-12-06 수현 결정). 나중에 프로필 편집에서 원하는 주소로 바꾼다 (30일에 1번).
-- 활동명을 주소에 쓰면 이름이 노출되고(한글 활동명은 어차피 만들 수 없음) 겹치는 이름이 많아서, 처음 주소는 `creator_` + 임의 문자 10자로 한다.
-- complete_onboarding 은 p_handle 이 없으면 이 함수를 부르므로 그대로 둔다 (인자는 호환을 위해 남기고 쓰지 않는다).
create or replace function private.generate_handle(display_name text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  candidate text;
begin
  loop
    candidate := 'creator_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);
    exit when not exists (select 1 from public.creator_profiles where handle = candidate);
  end loop;
  return candidate;
end;
$$;
