'use server';

import { getTranslations } from 'next-intl/server';

import {
  getCreatorByHandle,
  getCreatorContactState,
  type CreatorContactState,
} from '@/entities/creator';
import { getOrganizationBySlug } from '@/entities/org';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

import { CONTACT_MESSAGE_MAX } from '../model/limits';

// 프로필에서 채팅 요청 보내기·공고 제안하기 (API 3-8 sendChatRequest · 3-6 sendOffer). 목업이라 저장·알림은 하지 않는다.
// TODO(6단계): send_chat_request / send_offer RPC (하루 한도·차단·중복 검사, 알림, 채팅 요청 메일).

// 인증된 브랜드의 회사·매니저만 할 수 있다.
async function authorize(handle: string) {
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
  if (!orgs.some((org) => org?.verification.isVerified)) {
    return { error: fail('ORG_NOT_VERIFIED', t('ORG_NOT_VERIFIED')) };
  }
  return { error: null };
}

function tooLong(message: string) {
  return message.trim().length > CONTACT_MESSAGE_MAX;
}

export async function sendChatRequest(
  handle: string,
  _jobId: string | null,
  message: string,
): Promise<ActionResult<{ state: CreatorContactState }>> {
  const auth = await authorize(handle);
  if (auth.error) return auth.error;

  const [t, tErrors, state] = await Promise.all([
    getTranslations('creatorPublic.chat.errors'),
    getTranslations('errors'),
    getCreatorContactState(handle),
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
  if (tooLong(message)) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      message: t('tooLong', { max: CONTACT_MESSAGE_MAX }),
    });
  }
  return ok(null);
}
