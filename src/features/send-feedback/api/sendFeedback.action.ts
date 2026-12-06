'use server';

import { getTranslations } from 'next-intl/server';

import {
  FEEDBACK_BODY_MAX,
  FEEDBACK_KINDS,
  FEEDBACK_SCREENSHOTS_MAX,
  type FeedbackKind,
} from '@/entities/feedback';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

export interface SendFeedbackInput {
  kind: FeedbackKind | '';
  body: string;
  /** 고른 스크린샷 파일 이름 (최대 3장) */
  screenshots: string[];
  /** 지금 보던 화면 주소와 브라우저 정보 (자동으로 붙는다) */
  pageUrl: string;
  browser: string;
}

// 서비스 의견 보내기 (API 3-9 sendFeedback). 로그인한 사용자만(관리자 제외), 하루 10건까지. 스크린샷은 운영팀만 볼 수 있다.
// 목업이라 저장·업로드·한도 계산은 하지 않는다.
// TODO(9단계): send_feedback RPC (feedback 행 + 화면 주소·브라우저 저장 + 하루 10건 RATE_LIMITED), 스크린샷은 4단계 업로드 파이프라인(비공개 버킷).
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
  return ok(null);
}
