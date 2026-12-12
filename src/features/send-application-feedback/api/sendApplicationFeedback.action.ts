'use server';

import { getTranslations } from 'next-intl/server';
import { after } from 'next/server';

import { APPLICANT_MOCK_NOW, getApplicantById, type SentFeedback } from '@/entities/applicant';
import { toSeoulMinute } from '@/entities/applicant/server';
import { dispatchPendingEmails } from '@/entities/notification/server';
import { getViewer } from '@/entities/viewer';
import { getRequestOrigin } from '@/shared/api/supabase/request-origin';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, fail, isUuid, ok, type ActionResult, type ErrorCode } from '@/shared/lib';

import { FEEDBACK_MAX } from '../model/limits';

// 지원자에게 의견 보내기 (API 3-6 sendApplicationFeedback). 일방 전달이라 채팅은 열리지 않고, 크리에이터에게 서비스 안 알림과 이메일 1통이 간다.
// 회사·매니저만, 지원 완료·검토 중일 때만 보낼 수 있다.
// 실제 지원(uuid)은 send_application_feedback RPC (application_feedback 행 추가, 알림, 메일은 같은 지원에 하루 1통). 목업 지원은 저장하지 않는다.
export async function sendApplicationFeedback(
  applicationId: string,
  body: string,
): Promise<ActionResult<SentFeedback>> {
  const [tErrors, t, viewer] = await Promise.all([
    getTranslations('errors'),
    getTranslations('applicants.feedback.errors'),
    getViewer(),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (viewer.role !== 'company' && viewer.role !== 'manager') {
    return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  }

  const text = body.trim();
  if (text === '') {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { body: t('required') });
  }
  if (text.length > FEEDBACK_MAX) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      body: t('tooLong', { max: FEEDBACK_MAX }),
    });
  }

  if (isUuid(applicationId)) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc('send_application_feedback', {
      p_application_id: applicationId,
      p_body: text,
    });
    if (error) {
      if (error.message === 'INVALID_TRANSITION') return fail('INVALID_TRANSITION', t('closed'));
      const code: ErrorCode = (ERROR_CODES as readonly string[]).includes(error.message)
        ? (error.message as ErrorCode)
        : 'INTERNAL';
      return fail(code, tErrors(code));
    }
    const origin = await getRequestOrigin();
    after(() => dispatchPendingEmails({ origin }));
    return ok({
      id: data,
      authorName: viewer.name,
      body: text,
      at: toSeoulMinute(new Date().toISOString()),
      readAt: null,
    });
  }

  const applicant = await getApplicantById(applicationId);
  if (!applicant) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  if (applicant.status !== 'applied' && applicant.status !== 'reviewing') {
    return fail('INVALID_TRANSITION', t('closed'));
  }
  return ok({
    id: `fb-${crypto.randomUUID()}`,
    authorName: viewer.name,
    body: text,
    at: APPLICANT_MOCK_NOW,
    readAt: null,
  });
}
