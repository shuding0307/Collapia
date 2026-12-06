'use server';

import { getTranslations } from 'next-intl/server';

import { getCreatorContactState, type CreatorContactState } from '@/entities/creator';
import { getCreatorByHandle } from '@/entities/creator/server';
import { listOrgJobs } from '@/entities/job/server';
import { getOrganizationBySlug } from '@/entities/org/server';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

import { CONTACT_MESSAGE_MAX } from '../model/limits';

// 프로필에서 채팅 요청 보내기·공고 제안하기 (API 3-8 sendChatRequest · 3-6 sendOffer). 목업이라 저장·알림은 하지 않는다.
// TODO(6단계): send_chat_request / send_offer RPC (하루 한도·차단·중복 검사, 알림, 채팅 요청 메일).

// 인증된 브랜드의 회사·매니저만 할 수 있다. orgId 를 주면 그 브랜드(내가 속한 인증된 브랜드)로 보낸다.
async function authorize(handle: string, orgId?: string) {
  const [t, viewer, creator] = await Promise.all([
    getTranslations('errors'),
    getViewer(),
    getCreatorByHandle(handle),
  ]);
  if (!viewer) return { error: fail('UNAUTHENTICATED', t('UNAUTHENTICATED')) };
  if (viewer.role !== 'company' && viewer.role !== 'manager') {
    return { error: fail('FORBIDDEN', t('FORBIDDEN')) };
  }
  if (!creator) return { error: fail('NOT_FOUND', t('NOT_FOUND')) };
  const orgs = await Promise.all(viewer.orgs.map((item) => getOrganizationBySlug(item.slug)));
  const verified = orgs.filter((org) => org?.verification.isVerified);
  if (verified.length === 0) return { error: fail('ORG_NOT_VERIFIED', t('ORG_NOT_VERIFIED')) };
  if (orgId !== undefined && !verified.some((org) => org?.id === orgId)) {
    return { error: fail('FORBIDDEN', t('FORBIDDEN')) };
  }
  return { error: null, verifiedOrgIds: verified.flatMap((org) => (org ? [org.id] : [])) };
}

function tooLong(message: string) {
  return message.trim().length > CONTACT_MESSAGE_MAX;
}

export async function sendChatRequest(
  handle: string,
  orgId: string,
  _jobId: string | null,
  message: string,
): Promise<ActionResult<{ state: CreatorContactState }>> {
  const auth = await authorize(handle, orgId);
  if (auth.error) return auth.error;

  const [t, tErrors, state] = await Promise.all([
    getTranslations('creatorPublic.chat.errors'),
    getTranslations('errors'),
    getCreatorContactState(handle, orgId),
  ]);
  if (state !== 'none') return fail('CONFLICT', tErrors('CONFLICT'));
  const text = message.trim();
  if (text === '') {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { message: t('required') });
  }
  if (tooLong(text)) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      message: t('tooLong', { max: CONTACT_MESSAGE_MAX }),
    });
  }
  return ok({ state: 'requested' });
}

export async function sendOffer(
  handle: string,
  jobId: string,
  message: string,
): Promise<ActionResult<null>> {
  const auth = await authorize(handle);
  if (auth.error) return auth.error;

  const [t, tErrors] = await Promise.all([
    getTranslations('creatorPublic.offer.errors'),
    getTranslations('errors'),
  ]);
  if (jobId === '') {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { job: t('jobRequired') });
  }
  // 제안은 내가 속한 인증된 브랜드의 공고로만 보낼 수 있다.
  const jobLists = await Promise.all((auth.verifiedOrgIds ?? []).map((id) => listOrgJobs(id)));
  if (!jobLists.flat().some((job) => job.id === jobId)) {
    return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  }
  if (tooLong(message)) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      message: t('tooLong', { max: CONTACT_MESSAGE_MAX }),
    });
  }
  return ok(null);
}
