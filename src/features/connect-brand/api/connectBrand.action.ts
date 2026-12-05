'use server';

import { getTranslations } from 'next-intl/server';

import {
  daysUntil,
  getMyBrandLinks,
  getOrganizationById,
  MOCK_TODAY,
  REQUEST_MESSAGE_MAX,
  REREQUEST_WAIT_DAYS,
  searchBrandsByName,
  type BrandSearchResult,
  type SentRequest,
} from '@/entities/org';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

// 브랜드 검색 · 연결 요청 · 초대 수락·거절 · 요청 취소 (API 3-4 requestOrgConnection · respondToInvite). 목업이라 저장·알림은 하지 않는다.
// TODO(5단계): org_members(status=requested) / org_invites RPC, 브랜드 owner·admin 알림(앱 안), 수락 시 인증 상속.

// 로그인한 매니저가 아니면 오류를 돌려준다.
async function requireManager() {
  const [t, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return { error: fail('UNAUTHENTICATED', t('UNAUTHENTICATED')) };
  if (viewer.role !== 'manager') return { error: fail('FORBIDDEN', t('FORBIDDEN')) };
  return { error: null, viewer };
}

export async function searchBrands(query: string): Promise<ActionResult<BrandSearchResult[]>> {
  const auth = await requireManager();
  if (auth.error) return auth.error;
  const connectedSlugs = auth.viewer.orgs.map((org) => org.slug);
  return ok(await searchBrandsByName(query.trim().slice(0, 80), connectedSlugs));
}

export async function sendConnectionRequest(
  orgId: string,
  message: string,
): Promise<ActionResult<SentRequest>> {
  const auth = await requireManager();
  if (auth.error) return auth.error;

  const [t, tErrors, org, links] = await Promise.all([
    getTranslations('brandLinks.errors'),
    getTranslations('errors'),
    getOrganizationById(orgId),
    getMyBrandLinks(),
  ]);
  if (!org) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  if (auth.viewer.orgs.some((item) => item.slug === org.slug)) {
    return fail('CONFLICT', t('alreadyConnected'));
  }
  if (message.trim().length > REQUEST_MESSAGE_MAX) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      message: t('tooLong', { max: REQUEST_MESSAGE_MAX }),
    });
  }

  const existing = links.requests.find((item) => item.orgId === orgId);
  if (existing?.status === 'pending') return fail('CONFLICT', t('alreadyPending'));
  if (existing?.status === 'connected') return fail('CONFLICT', t('alreadyConnected'));
  if (existing?.status === 'declined' && existing.resolvedOn) {
    const waited = daysUntil(MOCK_TODAY, existing.resolvedOn);
    if (waited < REREQUEST_WAIT_DAYS) {
      return fail('CONFLICT', t('waitToRetry', { days: REREQUEST_WAIT_DAYS - waited }));
    }
  }

  return ok({
    id: `breq-${crypto.randomUUID()}`,
    orgId: org.id,
    orgName: org.name,
    isVerified: org.verification.isVerified,
    requestedOn: MOCK_TODAY,
    status: 'pending',
    resolvedOn: null,
  });
}

export async function cancelConnectionRequest(requestId: string): Promise<ActionResult<null>> {
  const auth = await requireManager();
  if (auth.error) return auth.error;
  if (!requestId) return fail('NOT_FOUND', (await getTranslations('errors'))('NOT_FOUND'));
  return ok(null);
}

export async function respondToBrandInvite(
  inviteId: string,
  accept: boolean,
): Promise<ActionResult<{ accepted: boolean }>> {
  const auth = await requireManager();
  if (auth.error) return auth.error;
  if (!inviteId) return fail('NOT_FOUND', (await getTranslations('errors'))('NOT_FOUND'));
  return ok({ accepted: accept });
}
