// 사용 언어 (크리에이터 프로필 · 공고 조건). 한도는 policy/accounts.md#사용-언어.
// 저장 값: 아래 목록에 있는 언어는 코드('en', 'ja' …), 목록에 없는 언어는 사용자가 입력한 글자 그대로.
// 표시할 때 코드는 메시지(languageNames)로 바꾸고, 그 밖의 값은 원문을 보여 준다.

/** 칩으로 늘 보이는 기본 언어 */
export const BASE_LANGUAGES = ['en', 'ko'] as const;

/** 입력창에 치면 후보로 보이는 자주 쓰는 언어 */
export const SUGGESTED_LANGUAGES = [
  'ja',
  'zh',
  'es',
  'fr',
  'de',
  'vi',
  'th',
  'id',
  'pt',
  'ru',
  'it',
  'ar',
  'hi',
  'ms',
  'tl',
] as const;

export const LANGUAGE_CODES = [...BASE_LANGUAGES, ...SUGGESTED_LANGUAGES] as const;
export type LanguageCode = (typeof LANGUAGE_CODES)[number];

export const LANGUAGE_LIMITS = {
  /** 한 사람·한 공고에 넣을 수 있는 언어 수 (DB check 와 같음) */
  maxItems: 10,
  /** 직접 입력한 언어 한 개의 길이 */
  maxLength: 30,
} as const;

export function isLanguageCode(value: string): value is LanguageCode {
  return (LANGUAGE_CODES as readonly string[]).includes(value);
}

/** 같은 언어인지 비교할 때 쓰는 키 (대소문자·앞뒤 공백 무시) */
export function languageKey(value: string) {
  return value.trim().toLowerCase();
}

export type LanguageIssue =
  | { code: 'required' }
  | { code: 'tooMany'; params: { max: number } }
  | { code: 'tooLong'; params: { max: number } };

// 화면과 서버가 같은 규칙으로 검사한다. normalizeLanguages 를 거친 값을 받는다. 문제가 없으면 null.
export function checkLanguages(
  values: readonly string[],
  { isRequired }: { isRequired: boolean },
): LanguageIssue | null {
  if (values.length === 0) return isRequired ? { code: 'required' } : null;
  if (values.length > LANGUAGE_LIMITS.maxItems)
    return { code: 'tooMany', params: { max: LANGUAGE_LIMITS.maxItems } };
  if (values.some((value) => value.length > LANGUAGE_LIMITS.maxLength))
    return { code: 'tooLong', params: { max: LANGUAGE_LIMITS.maxLength } };
  return null;
}

/** 저장하기 전에 앞뒤 공백을 지우고 빈 값·중복을 뺀다. 서버에서는 외부 입력이라 배열·문자열이 아닌 값도 버린다 */
export function normalizeLanguages(values: unknown): string[] {
  if (!Array.isArray(values)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of values) {
    if (typeof raw !== 'string') continue;
    const value = raw.trim();
    const key = languageKey(value);
    if (value === '' || seen.has(key)) continue;
    seen.add(key);
    result.push(value);
  }
  return result;
}
