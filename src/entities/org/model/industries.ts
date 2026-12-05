// 브랜드 업종 선택지. 글자는 messages 의 onboarding.industries.<key>.
export const INDUSTRY_KEYS = [
  'beauty',
  'app',
  'food',
  'fashion',
  'game',
  'education',
  'health',
  'travel',
  'other',
] as const;
export type IndustryKey = (typeof INDUSTRY_KEYS)[number];
