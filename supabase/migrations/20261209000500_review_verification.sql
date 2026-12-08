-- 인증 신청 처리 (API 3-9 reviewVerification, spec/admin A2, policy/brand-verification). 관리자만, 모두 audit_logs 에 남긴다.
--   approve       확인 중·추가 자료 요청 → 승인. 브랜드 인증(verified), 신청자 알림 verification.approved
--   reject        → 반려(사유 필수). 브랜드 rejected(다시 신청 가능), 알림 verification.rejected
--   request_info  → 추가 자료 요청(내용 필수). 브랜드는 확인 중 그대로, 알림 verification.needs_info.
--                   신청자가 다시 제출하면 submit_verification 이 그 신청에 자료를 더해 확인 중으로 돌린다
--   confirm_auto  도메인 자동 승인의 사후 확인 (post_reviewed_at)
--   revoke        자동 승인 배지 취소(사유 필수). 브랜드 unverified 로 돌아가 미인증 게시 제한이 다시 걸림, 알림 verification.revoked
alter type public.verification_request_status add value if not exists 'revoked';

create or replace function public.submit_verification(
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
  note_text text := nullif(trim(p_note), '');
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
    select 1 from public.verification_requests where org_id = p_org_id and status = 'pending'
  ) then
    perform private.raise_app_error('CONFLICT', 'open request');
  end if;
  -- 추가 자료를 요청받은 신청이 있으면 새로 만들지 않고 그 신청에 자료를 더해 다시 확인 중으로 돌린다
  select id into request_id from public.verification_requests
  where org_id = p_org_id and status = 'needs_info'
  order by created_at desc limit 1;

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
  if 'other_proof' = any (p_methods) and note_text is null and cardinality(paths) = 0 then
    perform private.raise_app_error('VALIDATION_FAILED', 'note');
  end if;
  if char_length(note_text) > 1000 then
    perform private.raise_app_error('VALIDATION_FAILED', 'note');
  end if;

  if request_id is not null then
    update public.verification_requests r
    set methods = (select array_agg(distinct m) from unnest(r.methods || p_methods) as m),
        evidence_paths = r.evidence_paths || paths,
        note = coalesce(note_text, r.note),
        status = 'pending'
    where r.id = request_id;
    if (select cardinality(evidence_paths) from public.verification_requests where id = request_id) > 5 then
      perform private.raise_app_error('VALIDATION_FAILED', 'evidence');
    end if;
  else
    insert into public.verification_requests (org_id, submitted_by, role_title, methods, evidence_paths, note)
    values (p_org_id, uid, p_role_title, p_methods, paths, note_text)
    returning id into request_id;
  end if;
  update public.organizations set verification_status = 'pending' where id = p_org_id;
  return request_id;
end;
$$;

create function public.review_verification(p_request_id uuid, p_decision text, p_note text default null)
returns public.verification_request_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_active_user();
  request public.verification_requests;
  org public.organizations;
  note_text text := nullif(trim(p_note), '');
  next_status public.verification_request_status;
  is_open boolean;
  is_auto boolean;
begin
  if not private.is_admin() then
    perform private.raise_app_error('FORBIDDEN');
  end if;
  select * into request from public.verification_requests where id = p_request_id for update;
  if not found then
    perform private.raise_app_error('NOT_FOUND');
  end if;
  select * into org from public.organizations where id = request.org_id for update;
  is_open := request.status in ('pending', 'needs_info');
  is_auto := request.status = 'approved' and request.approved_via = 'domain_auto' and request.post_reviewed_at is null;

  if p_decision not in ('approve', 'reject', 'request_info', 'confirm_auto', 'revoke') then
    perform private.raise_app_error('VALIDATION_FAILED', 'decision');
  end if;
  if (p_decision in ('confirm_auto', 'revoke') and not is_auto)
     or (p_decision in ('approve', 'reject', 'request_info') and not is_open) then
    perform private.raise_app_error('INVALID_TRANSITION');
  end if;
  if p_decision in ('reject', 'request_info', 'revoke') and note_text is null then
    perform private.raise_app_error('VALIDATION_FAILED', 'note');
  end if;
  if char_length(note_text) > 1000 then
    perform private.raise_app_error('VALIDATION_FAILED', 'note');
  end if;

  if p_decision = 'confirm_auto' then
    update public.verification_requests set post_reviewed_at = now(), reviewed_by = uid where id = p_request_id;
    next_status := 'approved';
  else
    next_status := case p_decision
      when 'approve' then 'approved'
      when 'reject' then 'rejected'
      when 'request_info' then 'needs_info'
      else 'revoked'
    end::public.verification_request_status;
    update public.verification_requests
    set status = next_status,
        approved_via = case when p_decision = 'approve' then 'admin'::public.verification_approved_via else approved_via end,
        post_reviewed_at = case when p_decision = 'revoke' then now() else post_reviewed_at end,
        reviewed_by = uid,
        review_note = coalesce(note_text, review_note)
    where id = p_request_id;

    if p_decision = 'approve' then
      update public.organizations set verification_status = 'verified', verified_at = now() where id = org.id;
    elsif p_decision = 'reject' then
      update public.organizations set verification_status = 'rejected' where id = org.id;
    elsif p_decision = 'revoke' then
      update public.organizations set verification_status = 'unverified', verified_at = null, verified_domain = null
      where id = org.id;
    end if;

    perform private.notify(array[request.submitted_by],
      case p_decision
        when 'approve' then 'verification.approved'
        when 'reject' then 'verification.rejected'
        when 'request_info' then 'verification.needs_info'
        else 'verification.revoked'
      end,
      case when p_decision = 'approve' then '/brands/' || org.slug else '/me/verify' end,
      jsonb_build_object('org_id', org.id, 'request_id', p_request_id));
  end if;

  insert into public.audit_logs (actor_id, action, target_type, target_id, detail)
  values (uid, 'verification.' || p_decision, 'verification_request', p_request_id,
    jsonb_build_object('org_id', org.id));
  return next_status;
end;
$$;

grant execute on function public.review_verification(uuid, text, text) to authenticated;
