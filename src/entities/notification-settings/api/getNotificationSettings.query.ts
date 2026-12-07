import type { NotificationSettings } from '../model/types';

// TODO(3단계): notification_preferences · consent_records 조회로 바꾼다. 지금은 화면 퍼블리싱용 목업이다 (가입 때 고른 값 기준).
const BY_VIEWER: Record<string, NotificationSettings> = {
  'c-1': { brandFeedbackEmail: true, jobInfoEmail: true, marketingUse: false },
  'o-1': { brandFeedbackEmail: true, jobInfoEmail: false, marketingUse: false },
  'm-1': { brandFeedbackEmail: true, jobInfoEmail: false, marketingUse: true },
};

const DEFAULTS: NotificationSettings = {
  brandFeedbackEmail: true,
  jobInfoEmail: false,
  marketingUse: false,
};

export async function getNotificationSettings(viewerId: string): Promise<NotificationSettings> {
  return { ...(BY_VIEWER[viewerId] ?? DEFAULTS) };
}
