'use server';

import { getTranslations } from 'next-intl/server';

import {
  daysUntil,
  MOCK_TODAY,
  REREQUEST_WAIT_DAYS,
  type BrandSearchResult,
  type SentRequest,
} from '@/entities/org';
import { getMyBrandLinks, getOrganizationById, searchBrandsByName } from '@/entities/org/server';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, fail, isUuid, ok, type ActionResult, type ErrorCode } from '@/shared/lib';

// 브랜드 검색 · 연결 요청 · 초대 수락·거절 · 요청 취소 (API 3-4 requestOrgConnection · respondToInvite).
// 실제 계정·실제 브랜드는 DB 에 저장하고, 미리보기 역할·목업 브랜드는 저장하지 않는 목업이다.
// TODO(5단계 후반): 요청을 받은 브랜드 owner·admin 에게 알림, 거절 기록과 다시 요청 대기(7일).

function toErrorCode(message: string): ErrorCode {
  return (ERROR_CODES as readonly string[]).includes(message) ? (message as ErrorCode) : 'INTERNAL';
}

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

export async function sendConnectionRequest(orgId: string): Promise<ActionResult<SentRequest>> {
  const auth = await requireManager();
  if (auth.error) return auth.error;

  const [t, tErrors, org, links] = await Promise.all([
    getTranslations('brandLinks.errors'),
    getTranslations('errors'),
    getOrganizationById(orgId),
    getMyBrandLinks(auth.viewer.id),
  ]);
  if (!org) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  if (auth.viewer.orgs.some((item) => item.slug === org.slug)) {
    return fail('CONFLICT', t('alreadyConnected'));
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

  if (isUuid(org.id) && isUuid(auth.viewer.id)) {
    // 실제 브랜드: 내 연결 요청 행을 만든다 (RLS 가 본인·requested·매니저 요청만 허용). 브랜드 owner·admin 이 수락하면 담당 매니저가 된다.
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from('org_members').insert({
      org_id: org.id,
      profile_id: auth.viewer.id,
      status: 'requested',
      role_title: 'external_manager',
    });
    if (error) {
      if (error.code === '23505') return fail('CONFLICT', t('alreadyPending'));
      return fail('INTERNAL', tErrors('INTERNAL'));
    }
    return ok({
      id: org.id,
      orgId: org.id,
      orgName: org.name,
      isVerified: org.verification.isVerified,
      requestedOn: new Date().toISOString().slice(0, 10),
      status: 'pending',
      resolvedOn: null,
    });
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
  const tErrors = await getTranslations('errors');
  if (!requestId) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  if (isUuid(requestId) && isUuid(auth.viewer.id)) {
    // 요청 id 는 브랜드 id. 아직 수락 전(requested)인 내 요청만 취소한다.
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from('org_members')
      .delete()
      .eq('org_id', requestId)
      .eq('profile_id', auth.viewer.id)
      .eq('status', 'requested');
    if (error) return fail('INTERNAL', tErrors('INTERNAL'));
  }
  return ok(null);
}

// 초대를 받는 쪽은 외부 담당 매니저(매니저 계정)와 사원(회사 계정) 둘 다다.
async function requireInvitee() {
  const [t, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return { error: fail('UNAUTHENTICATED', t('UNAUTHENTICATED')) };
  if (viewer.role !== 'manager' && viewer.role !== 'company') {
    return { error: fail('FORBIDDEN', t('FORBIDDEN')) };
  }
  return { error: null, viewer };
}

export async function respondToBrandInvite(
  inviteId: string,
  accept: boolean,
): Promise<ActionResult<{ accepted: boolean }>> {
  const auth = await requireInvitee();
  if (auth.error) return auth.error;
  const tErrors = await getTranslations('errors');
  if (!inviteId) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  if (isUuid(inviteId) && isUuid(auth.viewer.id)) {
    // accept_org_invite RPC: 수락하면 담당 매니저로 연결되고 인증된 브랜드면 인증도 그대로 따라온다.
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc('accept_org_invite', {
      p_invite_id: inviteId,
      p_accept: accept,
    });
    if (error) {
      if (error.details?.includes('domain_mismatch')) {
        const t = await getTranslations('brandLinks.invites');
        return fail('FORBIDDEN', t('domainMismatch'));
      }
      return fail(toErrorCode(error.message), tErrors(toErrorCode(error.message)));
    }
  }
  return ok({ accepted: accept });
}
