'use server';

import { getTranslations } from 'next-intl/server';

import {
  FEEDBACK_BODY_MAX,
  FEEDBACK_KINDS,
  FEEDBACK_SCREENSHOTS_MAX,
  type FeedbackKind,
} from '@/entities/feedback';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { isFeedbackShotPath } from '@/shared/api/uploads/feedbackShot';
import { fail, isUuid, ok, type ActionResult } from '@/shared/lib';

export interface SendFeedbackInput {
  kind: FeedbackKind | '';
  body: string;
  /** 올린 스크린샷 경로 (feedback-attachments, 최대 3장). 미리보기 역할은 비어 있다 */
  screenshots: string[];
  /** 지금 보던 화면 주소와 브라우저 정보 (자동으로 붙는다) */
  pageUrl: string;
  browser: string;
}

// 서비스 의견 보내기 (API 3-9 sendFeedback). 로그인한 사용자만(관리자 제외), 하루 10건까지. 스크린샷은 운영팀만 볼 수 있다.
// 실제 계정은 service_feedback 에 저장한다 (본인 행만 RLS, 하루 10건은 DB 트리거가 RATE_LIMITED). 스크린샷은 화면이 먼저
// 비공개 버킷(feedback-attachments)에 올리고 경로를 넘긴다. 미리보기 역할은 저장하지 않는다.
export async function sendFeedback(input: SendFeedbackInput): Promise<ActionResult<null>> {
  const [tErrors, t, viewer] = await Promise.all([
    getTranslations('errors'),
    getTranslations('sendFeedback.errors'),
    getViewer(),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (viewer.role === 'admin') return fail('FORBIDDEN', tErrors('FORBIDDEN'));

  const fieldErrors: Record<string, string> = {};
  if (input.kind === '' || !FEEDBACK_KINDS.includes(input.kind))
    fieldErrors.kind = t('kindRequired');
  const body = input.body.trim();
  if (body === '') fieldErrors.body = t('bodyRequired');
  else if (body.length > FEEDBACK_BODY_MAX) {
    fieldErrors.body = t('bodyTooLong', { max: FEEDBACK_BODY_MAX });
  }
  if (input.screenshots.length > FEEDBACK_SCREENSHOTS_MAX) {
    fieldErrors.screenshots = t('tooManyScreenshots', { max: FEEDBACK_SCREENSHOTS_MAX });
  }
  if (Object.keys(fieldErrors).length > 0) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), fieldErrors);
  }
  if (!isUuid(viewer.id)) return ok(null);
  // 스크린샷 경로는 내 폴더에 올린 것만 받는다
  if (input.screenshots.some((path) => !isFeedbackShotPath(path, viewer.id))) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      screenshots: t('screenshotInvalid'),
    });
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from('service_feedback').insert({
    user_id: viewer.id,
    category: input.kind as FeedbackKind,
    body,
    page_url: input.pageUrl.slice(0, 2000) || null,
    user_agent: input.browser.slice(0, 500) || null,
    screenshot_paths: input.screenshots,
  });
  if (error) {
    return error.message === 'RATE_LIMITED'
      ? fail('RATE_LIMITED', tErrors('RATE_LIMITED'))
      : fail('INTERNAL', tErrors('INTERNAL'));
  }
  return ok(null);
}
