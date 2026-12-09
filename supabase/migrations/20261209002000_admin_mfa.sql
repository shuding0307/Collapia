-- 관리자 MFA (SECURITY 2장: "관리자 페이지는 aal2(MFA 완료 세션)일 때만 접근", API 3-9 연락처 열람 "MFA 세션 필수").
-- 관리자 권한(private.is_admin)을 "admins 행이 있고 + 이 세션이 MFA 를 마쳤다(aal2)" 로 바꾼다.
-- is_admin 을 쓰는 모든 정책·RPC(관리자 열람·처리·연락처 열람·샘플 보기 등)가 한꺼번에 MFA 를 요구하게 된다.
-- 관리자 계정인지(MFA 와 무관)는 admins 에서 본인 행을 읽어서 안다 — 그래야 MFA 를 안 마친 관리자를 인증 화면으로 보낼 수 있다.

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select ((select auth.jwt()) ->> 'aal') = 'aal2'
    and exists (select 1 from public.admins where profile_id = (select auth.uid()));
$$;

drop policy admins_select on public.admins;
create policy admins_select on public.admins
  for select to authenticated
  using (profile_id = (select auth.uid()) or (select private.is_admin()));
