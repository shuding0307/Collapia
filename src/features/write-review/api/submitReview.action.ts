'use server';

import { getTranslations } from 'next-intl/server';

import { canWriteReview } from '@/entities/collaboration';
import { getBrandCollaboration, getCreatorCollaboration } from '@/entities/collaboration/server';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, fail, isUuid, ok, type ActionResult, type ErrorCode } from '@/shared/lib';

import { PAYMENT_ANSWERS, REVIEW_BODY_MAX, type PaymentAnswer } from '../model/limits';

// 화면의 보수 응답 → DB payment_received
const PAYMENT_VALUES: Record<PaymentAnswer, 'received' | 'not_yet' | 'not_received'> = {
  received: 'received',
  pending: 'not_yet',
  not_received: 'not_received',
};

function errorCodeOf(message: string): ErrorCode {
  return (ERROR_CODES as readonly string[]).includes(message) ? (message as ErrorCode) : 'INTERNAL';
}

// 후기 쓰기 (API 3-9 submitReview). 선정된 협업의 양쪽이 서로 1개씩, 활동 중이거나 종료 후 14일 안에 쓴다.
// 서로 모르게 쓰고 동시에 공개한다 (공개 전에는 고칠 수 있다).
// 실제 협업은 submit_review RPC (양쪽 다 쓰면 즉시 공개·알림, 보수 응답은 크리에이터 것만 저장하고 운영팀만 본다). 목업 협업은 저장하지 않는다.
export async function submitReview(
  collaborationId: string,
  rating: number,
  body: string,
  payment: string | null,
): Promise<ActionResult<null>> {
  const [tErrors, t, viewer] = await Promise.all([
    getTranslations('errors'),
    getTranslations('collabs.reviewForm.errors'),
    getViewer(),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  const isCreator = viewer.role === 'creator';
  const isBrand = viewer.role === 'company' || viewer.role === 'manager';
  if (!isCreator && !isBrand) return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  // 그 협업의 당사자가 아니면 읽히지 않는다 (실제 협업은 RLS, 목업은 핸들·브랜드로 거른다)
  const collaboration = isCreator
    ? await getCreatorCollaboration(collaborationId, {
        id: viewer.id,
        handle: viewer.profileHref?.split('/').pop() ?? '',
      })
    : await getBrandCollaboration(collaborationId, {
        id: viewer.id,
        orgSlugs: viewer.orgs.map((org) => org.slug),
      });
  if (!collaboration) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  if (!canWriteReview(collaboration)) return fail('INVALID_TRANSITION', t('closed'));

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { rating: t('ratingRequired') });
  }
  const text = body.trim();
  if (text.length > REVIEW_BODY_MAX) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      body: t('tooLong', { max: REVIEW_BODY_MAX }),
    });
  }
  // "약속한 보수를 받았나요?" 는 크리에이터만 답하고 운영팀만 본다.
  const answer = (PAYMENT_ANSWERS as readonly (string | null)[]).includes(payment)
    ? (payment as PaymentAnswer)
    : null;
  if (isCreator && !answer) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      payment: t('paymentRequired'),
    });
  }

  if (isUuid(collaborationId)) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc('submit_review', {
      p_application_id: collaboration.applicationId,
      p_rating: rating,
      p_body: text || undefined,
      p_payment_received: isCreator && answer ? PAYMENT_VALUES[answer] : undefined,
    });
    if (error) {
      const code = errorCodeOf(error.message);
      // 기간이 지났거나(INVALID_TRANSITION) 이미 공개된 후기(CONFLICT)는 더 쓸 수 없다
      if (code === 'INVALID_TRANSITION' || code === 'CONFLICT') return fail(code, t('closed'));
      return fail(code, tErrors(code));
    }
  }
  return ok(null);
}
