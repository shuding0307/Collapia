// 오류가 난 칸을 이름으로 알려 주기 위한 목록. 이름은 messages 의 jobCreate.fieldNames (칸 이름 → 문구).
// 같은 칸에 여러 줄이 있는 오류(referenceUrls.0 등)는 점 앞의 이름으로 모은다.
export const FIELD_NAME_KEYS = [
  'orgId',
  'title',
  'titleKo',
  'brief',
  'briefKo',
  'headcount',
  'payAmount',
  'videosPerCreator',
  'videoLength',
  'deadline',
  'platforms',
  'otherPlatforms',
  'faceRequirement',
  'languages',
  'countries',
  'productShipping',
  'sampleRequired',
  'usageRights',
  'usageRightsText',
  'referenceUrls',
  'attachments',
  'questions',
  'warmupSteps',
  'termsAck',
] as const;

export type FieldNameKey = (typeof FIELD_NAME_KEYS)[number];

/** 오류가 난 칸 이름들(점 앞 이름, 중복 없이, 화면 순서대로) */
export function missingFieldKeys(errors: Record<string, string>): FieldNameKey[] {
  const names = new Set(Object.keys(errors).map((field) => field.split('.')[0]));
  return FIELD_NAME_KEYS.filter((key) => names.has(key));
}
