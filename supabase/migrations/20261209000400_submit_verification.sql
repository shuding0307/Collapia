-- 인증 배지 신청 (API 3-3 submitVerification, policy/brand-verification). 신청 행 + 브랜드 상태(pending)를 함께 바꿔서 RPC 로만 받는다 (ADR-0013).
-- 그 브랜드 멤버만, 이미 인증된 브랜드나 처리 중인 신청(pending·needs_info)이 있으면 안 된다.
-- 증빙 파일은 verification 버킷의 "{org_id}/{uuid}.{ext}" (최대 5개). 사업자등록증은 파일, 기타 증빙은 설명이나 파일이 있어야 한다.
-- 도메인 이메일 방법은 인증 코드 메일(10단계)이 생기면 붙인다. 지금은 받지 않는다.

drop policy verification_requests_insert_member on public.verification_requests;
revoke insert on public.verification_requests from authenticated;

create function public.submit_verification(
  p_org_id uuid,
  p_role_title public.member_role_title,
  p_methods public.verification_method[],
  p_evidence_paths text[] default '{}',
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  org public.organizations;
  paths text[] := coalesce(p_evidence_paths, '{}');
  note text := nullif(trim(p_note), '');
  request_id uuid;
begin
  select * into org from public.organizations where id = p_org_id for update;
  if not found or not private.is_org_member(p_org_id) then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  if org.verification_status = 'verified' then
    perform private.raise_app_error('INVALID_TRANSITION', 'verified');
  end if;
  if exists (
    select 1 from public.verification_requests
    where org_id = p_org_id and status in ('pending', 'needs_info')
  ) then
    perform private.raise_app_error('CONFLICT', 'open request');
  end if;

  if cardinality(coalesce(p_methods, '{}')) = 0 or 'domain_email' = any (p_methods) then
    perform private.raise_app_error('VALIDATION_FAILED', 'methods');
  end if;
  if cardinality(paths) > 5 or exists (
    select 1 from unnest(paths) as path
    where path !~ ('^' || p_org_id || '/[0-9a-f-]{36}\.(jpg|png|webp|pdf)$')
  ) then
    perform private.raise_app_error('VALIDATION_FAILED', 'evidence');
  end if;
  if 'business_registration' = any (p_methods) and cardinality(paths) = 0 then
    perform private.raise_app_error('VALIDATION_FAILED', 'evidence');
  end if;
  if 'other_proof' = any (p_methods) and note is null and cardinality(paths) = 0 then
    perform private.raise_app_error('VALIDATION_FAILED', 'note');
  end if;
  if char_length(note) > 1000 then
    perform private.raise_app_error('VALIDATION_FAILED', 'note');
  end if;

  insert into public.verification_requests (org_id, submitted_by, role_title, methods, evidence_paths, note)
  values (p_org_id, uid, p_role_title, p_methods, paths, note)
  returning id into request_id;
  update public.organizations set verification_status = 'pending' where id = p_org_id;
  return request_id;
end;
$$;

grant execute on function
  public.submit_verification(uuid, public.member_role_title, public.verification_method[], text[], text)
to authenticated;
