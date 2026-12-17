// A7 의견함 (spec/admin.md A7, spec/feedback.md 1장, policy/feedback-and-reviews 서비스 의견)
export const FEEDBACK_KINDS = ['bug', 'inconvenience', 'suggestion', 'other'] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];

export const FEEDBACK_STATUSES = ['new', 'reviewing', 'planned', 'done', 'closed'] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

export function parseFeedbackTab(value: string | null | undefined): FeedbackStatus {
  return FEEDBACK_STATUSES.find((status) => status === value) ?? 'new';
}

export interface FeedbackReply {
  id: string;
  /** "YYYY-MM-DD" */
  at: string;
  text: string;
}

export interface AdminFeedback {
  id: string;
  kind: FeedbackKind;
  sender: { name: string; role: 'creator' | 'company' | 'manager' };
  /** 보내던 화면 주소 (자동으로 붙는다) */
  pageUrl: string;
  /** 브라우저 정보 (자동으로 붙는다) */
  browser: string;
  createdOn: string;
  status: FeedbackStatus;
  body: string;
  /** 스크린샷 파일 이름 (최대 3장, 운영팀만 볼 수 있다) */
  screenshots: string[];
  /** 스크린샷 서명 URL (실제 의견만, 5분). 목업이거나 만들지 못하면 없음 */
  screenshotUrls?: (string | null)[];
  /** 팀끼리만 보는 메모 */
  internalNote: string;
  replies: FeedbackReply[];
}

export const FEEDBACK_NOTE_MAX = 1000;
export const FEEDBACK_REPLY_MAX = 1000;
