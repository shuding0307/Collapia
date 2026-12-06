'use server';

import { getTranslations } from 'next-intl/server';

import {
  addDays,
  INVITE_VALID_DAYS,
  listOrgConnections,
  MOCK_TODAY,
  type SentInvite,
} from '@/entities/org';
import { getOrganizationById } from '@/entities/org/server';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

import { validateInviteTarget } from '../model/validate';

// 매니저 초대·연결 요청·담당 해제 (API 3-4 inviteManager · respondToInvite · 멤버 관리). 목업이라 저장·메일은 하지 않는다.
// TODO(5단계): org_invites / org_members RPC, 초대 메일(Resend), 인증된 브랜드 초대는 수락 즉시 인증 상속.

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
  return { error: null };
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

export async function inviteManager(orgId: string, to: string): Promise<ActionResult<SentInvite>> {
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
  if (!invite && !inviteId.startsWith('inv-')) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  return ok(newInvite(inviteId, invite?.to ?? ''));
}

export async function cancelInvite(orgId: string, inviteId: string): Promise<ActionResult<null>> {
  const auth = await authorize(orgId);
  if (auth.error) return auth.error;
  if (!inviteId) return fail('NOT_FOUND', (await getTranslations('errors'))('NOT_FOUND'));
  return ok(null);
}

export async function respondToManagerRequest(
  orgId: string,
  requestId: string,
  accept: boolean,
): Promise<ActionResult<{ accepted: boolean }>> {
  const auth = await authorize(orgId);
  if (auth.error) return auth.error;
  if (!requestId) return fail('NOT_FOUND', (await getTranslations('errors'))('NOT_FOUND'));
  return ok({ accepted: accept });
}

export async function removeManager(orgId: string, managerId: string): Promise<ActionResult<null>> {
  const auth = await authorize(orgId);
  if (auth.error) return auth.error;
  if (!managerId) return fail('NOT_FOUND', (await getTranslations('errors'))('NOT_FOUND'));
  return ok(null);
}
