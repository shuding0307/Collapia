// 서비스 안 알림 (docs/architecture/NOTIFICATIONS.md 2장 이벤트 목록의 일부, MVP 에서 서비스 안으로만 가는 것 포함)
export const NOTIFICATION_TYPES = [
  'applicationSelected',
  'applicationStatusChanged',
  'applicationRejected',
  'applicationReceived',
  'offerReceived',
  'chatRequestReceived',
  'agreementChangeProposed',
  'warmupRevisionRequested',
  'verificationApproved',
  'orgInviteReceived',
  'feedbackReplied',
  'jobDeadlineSoon',
  'agreementRequested',
  'agreementAccepted',
  'agreementDeclined',
  'agreementExpired',
  'agreementChangeAccepted',
  'agreementChangeDeclined',
  'chatStarted',
  'chatRequestAccepted',
  'collaborationActivated',
  'jobClosed',
  'applicationExpired',
  'applicationSamplePurged',
  'jobEditRequested',
  'jobHidden',
  'jobDeleted',
  'jobTakenDown',
  'jobHeadcountFilled',
  'memberAccepted',
  'memberRequested',
  'offerDeclined',
  'reviewRequested',
  'reviewPublished',
  'warmupSubmitted',
  'verificationRejected',
  'verificationNeedsInfo',
  'verificationRevoked',
  'reportResolved',
  'accountWarned',
  'accountSuspended',
  'generic',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export interface AppNotification {
  id: string;
  type: NotificationType;
  /** "YYYY-MM-DDTHH:mm" */
  createdAt: string;
  isRead: boolean;
  /** 눌렀을 때 이동할 화면 */
  link: string;
  /** 문구에 끼워 넣는 값 (브랜드 · 공고 이름 등) */
  params: { brand?: string; job?: string; name?: string; note?: string };
}
