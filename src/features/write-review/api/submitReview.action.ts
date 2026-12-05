'use server';

import { getTranslations } from 'next-intl/server';

import { canWriteReview, getCollaborationById } from '@/entities/collaboration';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

import { PAYMENT_ANSWERS, REVIEW_BODY_MAX } from '../model/limits';

// 후기 쓰기 (API 3-9 submitReview). 선정된 협업의 양쪽이 서로 1개씩, 활동 중이거나 종료 후 14일 안에 쓴다.
// 서로 모르게 쓰고 동시에 공개한다 (공개 전에는 고칠 수 있다). 목업이라 저장은 하지 않는다.
// TODO(6단계): submit_review RPC (공개 시점 계산, 보수 응답은 운영팀만, 상대 알림).
export async function submitReview(
  collaborationId: string,
  rating: number,
  body: string,
  payment: string | null,
): Promise<ActionResult<null>> {
  const [tErrors, t, viewer, collaboration] = await Promise.all([
    getTranslations('errors'),
    getTranslations('collabs.reviewForm.errors'),
    getViewer(),
    getCollaborationById(collaborationId),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (!collaboration) return fail('NOT_FOUND', tErrors('NOT_FOUND'));

  const isCreator =
    viewer.role === 'creator' && viewer.profileHref === `/creators/${collaboration.creator.handle}`;
  const isBrand =
    (viewer.role === 'company' || viewer.role === 'manager') &&
    viewer.orgs.some((org) => org.slug === collaboration.org.slug);
  if (!isCreator && !isBrand) return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  if (!canWriteReview(collaboration)) return fail('INVALID_TRANSITION', t('closed'));

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { rating: t('ratingRequired') });
  }
  if (body.trim().length > REVIEW_BODY_MAX) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      body: t('tooLong', { max: REVIEW_BODY_MAX }),
    });
  }
  // "약속한 보수를 받았나요?" 는 크리에이터만 답하고 운영팀만 본다.
  if (isCreator && !(PAYMENT_ANSWERS as readonly (string | null)[]).includes(payment)) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      payment: t('paymentRequired'),
    });
  }
  return ok(null);
}
