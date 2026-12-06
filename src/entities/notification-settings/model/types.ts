// 알림·수신 동의 설정 (docs/architecture/NOTIFICATIONS.md 2-1장 설정 화면, MVP 범위).
// 광고·이벤트 이메일은 MVP 에서 보내지 않아 동의 항목도 없다 (ADR-0012).
export const NOTIFICATION_SETTING_KEYS = [
  'brandFeedbackEmail',
  'jobInfoEmail',
  'marketingUse',
] as const;
export type NotificationSettingKey = (typeof NOTIFICATION_SETTING_KEYS)[number];

export type NotificationSettings = Record<NotificationSettingKey, boolean>;

// 동의 행위로 기록되는 항목 (켜고 끄는 것 자체가 consent_records 에 남는다)
export const CONSENT_KEYS: readonly NotificationSettingKey[] = ['jobInfoEmail', 'marketingUse'];
