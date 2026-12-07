'use server';

import { getTranslations } from 'next-intl/server';

import { getApplicantById, getMockAnswerTranslations } from '@/entities/applicant';
import { getViewer } from '@/entities/viewer';
import { fail, isUuid, ok, type ActionResult } from '@/shared/lib';

// 지원서 답변 "번역 보기" (ADR-0017). 지원서를 볼 수 있는 회사·매니저만. 목업이라 준비된 번역문만 돌려준다.
// 실제 지원(uuid)은 번역 연결 전이라 "번역할 수 없음"으로 답한다 (번역은 5단계에서 뒤로 미룸).
// TODO: 번역 API 호출, 사용자당 하루 100회·이달 무료 한도, 번역문 캐시, 지원서 열람 권한(RLS) 확인.
export async function translateApplicantAnswers(
  applicationId: string,
  targetLang: string,
): Promise<ActionResult<{ translations: Record<number, string> }>> {
  const [t, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return fail('UNAUTHENTICATED', t('UNAUTHENTICATED'));
  if (viewer.role !== 'company' && viewer.role !== 'manager')
    return fail('FORBIDDEN', t('FORBIDDEN'));
  if (targetLang !== 'ko' && targetLang !== 'en')
    return fail('VALIDATION_FAILED', t('VALIDATION_FAILED'));
  if (isUuid(applicationId)) return fail('TRANSLATION_UNAVAILABLE', t('TRANSLATION_UNAVAILABLE'));
  if (!(await getApplicantById(applicationId))) return fail('NOT_FOUND', t('NOT_FOUND'));

  const translations = await getMockAnswerTranslations(applicationId, targetLang);
  if (!translations || Object.keys(translations).length === 0) {
    return fail('TRANSLATION_UNAVAILABLE', t('TRANSLATION_UNAVAILABLE'));
  }
  return ok({ translations });
}
