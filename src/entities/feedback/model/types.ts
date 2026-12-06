// 내가 보낸 서비스 의견 (spec/feedback.md 1장). 처리 상태는 운영팀 의견함(A7)과 같다.
export const FEEDBACK_KINDS = ['bug', 'inconvenience', 'suggestion', 'other'] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];

export const FEEDBACK_STATUSES = ['new', 'reviewing', 'planned', 'done', 'closed'] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

export interface MyFeedbackReply {
  id: string;
  /** "YYYY-MM-DD" */
  at: string;
  text: string;
}

export interface MyFeedback {
  id: string;
  kind: FeedbackKind;
  status: FeedbackStatus;
  createdOn: string;
  body: string;
  screenshotCount: number;
  /** 운영팀 답변. 내부 메모는 보내지 않는다 */
  replies: MyFeedbackReply[];
}

export const FEEDBACK_BODY_MAX = 2000;
export const FEEDBACK_SCREENSHOTS_MAX = 3;
