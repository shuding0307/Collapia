'use server';

import { getTranslations } from 'next-intl/server';
import { z } from 'zod';

import {
  addDays,
  INVITE_VALID_DAYS,
  MOCK_TODAY,
  type InviteRoleTitle,
  type SentInvite,
} from '@/entities/org';
import { getOrganizationById, listOrgConnections } from '@/entities/org/server';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, fail, isUuid, ok, type ActionResult, type ErrorCode } from '@/shared/lib';

import { validateInviteTarget } from '../model/validate';

// 매니저 초대·연결 요청·담당 해제 (API 3-4 inviteManager · respondToInvite · 멤버 관리).
// 실제 브랜드는 DB(org_invites · org_members)에 저장하고, 목업 브랜드는 저장하지 않는 목업이다.
// 실제 초대는 이메일로만 보낼 수 있다 (COLLAPIA 아이디로 찾기는 가입자 검색이 생기면).
// TODO(10단계): 초대 메일(Resend), 요청·초대를 받는 쪽 알림, 담당 해제 때 담당 공고 이관.

function toErrorCode(message: string): ErrorCode {
  return (ERROR_CODES as readonly string[]).includes(message) ? (message as ErrorCode) : 'INTERNAL';
}

// 브랜드의 owner·admin 만 할 수 있다.
async function authorize(orgId: string) {
  const [t, viewer, org] = await Promise.all([
    getTranslations('errors'),
    getViewer(),
    getOrganizationById(orgId),
  ]);
  if (!viewer) return { error: fail('UNAUTHENTICATED', t('UNAUTHENTICATED')) };
  if (!org) return { error: fail('NOT_FOUND', t('NOT_FOUND')) };
  const role = viewer.orgs.find((item) => item.slug === org.slug)?.role;
  if (role !== 'owner' && role !== 'admin') return { error: fail('FORBIDDEN', t('FORBIDDEN')) };
  return { error: null, viewer, org };
}

// 실제 브랜드 초대: org_invites 행을 만든다 (RLS: 그 브랜드 owner·admin, 만료는 14일 기본값). 받는 사람은 가입 이메일로 알아본다.
async function insertInvite(
  orgId: string,
  invitedBy: string,
  to: string,
  roleTitle: InviteRoleTitle,
) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('org_invites')
    .insert({
      org_id: orgId,
      email: to.toLowerCase(),
      invited_by: invitedBy,
      role_title: roleTitle,
    })
    .select('id, email, created_at, expires_at')
    .single();
  if (error || !data) return { error: true as const };
  const invite: SentInvite = {
    id: data.id,
    to: data.email,
    sentOn: data.created_at.slice(0, 10),
    expiresOn: data.expires_at.slice(0, 10),
    status: 'pending',
  };
  return { invite };
}

function newInvite(id: string, to: string): SentInvite {
  return {
    id,
    to,
    sentOn: MOCK_TODAY,
    expiresOn: addDays(MOCK_TODAY, INVITE_VALID_DAYS),
    status: 'pending',
  };
}

// 사원 초대는 브랜드에 인증 도메인이 있으면 그 도메인 이메일로만 보낼 수 있다 (받는 쪽 수락 때도 DB 가 한 번 더 확인한다).
async function employeeDomainProblem(orgId: string, email: string) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('organizations')
    .select('verified_domain')
    .eq('id', orgId)
    .maybeSingle();
  const domain = data?.verified_domain?.toLowerCase();
  if (!domain) return null;
  return email.toLowerCase().endsWith(`@${domain}`) ? null : domain;
}

export async function inviteManager(
  orgId: string,
  to: string,
  roleTitle: InviteRoleTitle = 'external_manager',
): Promise<ActionResult<SentInvite>> {
  const auth = await authorize(orgId);
  if (auth.error) return auth.error;

  const [t, tErrors, connections] = await Promise.all([
    getTranslations('orgManagers.errors'),
    getTranslations('errors'),
    listOrgConnections(orgId),
  ]);
  const problem = validateInviteTarget(to);
  if (problem) return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { to: t(problem) });

  const target = to.trim();
  const isPending = connections.invites.some(
    (invite) => invite.status === 'pending' && invite.to.toLowerCase() === target.toLowerCase(),
  );
  if (isPending) return fail('CONFLICT', tErrors('CONFLICT'), { to: t('alreadyInvited') });
  if (isUuid(orgId)) {
    if (!z.email().safeParse(target).success) {
      return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { to: t('emailOnly') });
    }
    if (roleTitle === 'employee') {
      const domain = await employeeDomainProblem(orgId, target);
      if (domain) {
        return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
          to: t('domainMismatch', { domain }),
        });
      }
    }
    const created = await insertInvite(orgId, auth.viewer.id, target, roleTitle);
    if ('error' in created) return fail('INTERNAL', tErrors('INTERNAL'));
    return ok(created.invite);
  }
  return ok(newInvite(`inv-${crypto.randomUUID()}`, target));
}

export async function resendInvite(
  orgId: string,
  inviteId: string,
): Promise<ActionResult<SentInvite>> {
  const auth = await authorize(orgId);
  if (auth.error) return auth.error;
  const [tErrors, connections] = await Promise.all([
    getTranslations('errors'),
    listOrgConnections(orgId),
  ]);
  const invite = connections.invites.find((item) => item.id === inviteId);
  if (isUuid(orgId) && isUuid(inviteId)) {
    // 다시 보내기: 예전 초대는 만료로 닫고 같은 이메일로 새 초대를 만든다.
    if (!invite) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
    const supabase = await createSupabaseServerClient();
    const closed = await supabase
      .from('org_invites')
      .update({ status: 'expired' })
      .eq('id', inviteId)
      .eq('org_id', orgId);
    if (closed.error) return fail('INTERNAL', tErrors('INTERNAL'));
    const created = await insertInvite(
      orgId,
      auth.viewer.id,
      invite.to,
      invite.roleTitle ?? 'external_manager',
    );
    if ('error' in created) return fail('INTERNAL', tErrors('INTERNAL'));
    return ok(created.invite);
  }
  if (!invite && !inviteId.startsWith('inv-')) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  return ok(newInvite(inviteId, invite?.to ?? ''));
}

export async function cancelInvite(orgId: string, inviteId: string): Promise<ActionResult<null>> {
  const auth = await authorize(orgId);
  if (auth.error) return auth.error;
  const tErrors = await getTranslations('errors');
  if (!inviteId) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  if (isUuid(orgId) && isUuid(inviteId)) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from('org_invites')
      .update({ status: 'expired' })
      .eq('id', inviteId)
      .eq('org_id', orgId);
    if (error) return fail('INTERNAL', tErrors('INTERNAL'));
  }
  return ok(null);
}

export async function respondToManagerRequest(
  orgId: string,
  requestId: string,
  accept: boolean,
): Promise<ActionResult<{ accepted: boolean }>> {
  const auth = await authorize(orgId);
  if (auth.error) return auth.error;
  const tErrors = await getTranslations('errors');
  if (!requestId) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  if (isUuid(orgId) && isUuid(requestId)) {
    // 요청 id 는 요청한 매니저의 id. 수락은 accept_member RPC, 거절은 요청 행을 지운다.
    const supabase = await createSupabaseServerClient();
    const { error } = accept
      ? await supabase.rpc('accept_member', { p_org_id: orgId, p_profile_id: requestId })
      : await supabase
          .from('org_members')
          .delete()
          .eq('org_id', orgId)
          .eq('profile_id', requestId)
          .eq('status', 'requested');
    if (error) {
      if (error.details?.includes('owner_only')) {
        const t = await getTranslations('orgManagers.errors');
        return fail('FORBIDDEN', t('ownerOnly'));
      }
      return fail(toErrorCode(error.message), tErrors(toErrorCode(error.message)));
    }
  }
  return ok({ accepted: accept });
}

export async function removeManager(orgId: string, managerId: string): Promise<ActionResult<null>> {
  const auth = await authorize(orgId);
  if (auth.error) return auth.error;
  const tErrors = await getTranslations('errors');
  if (!managerId) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  if (isUuid(orgId) && isUuid(managerId)) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from('org_members')
      .delete()
      .eq('org_id', orgId)
      .eq('profile_id', managerId)
      .eq('role', 'manager');
    if (error) return fail('INTERNAL', tErrors('INTERNAL'));
  }
  return ok(null);
}
