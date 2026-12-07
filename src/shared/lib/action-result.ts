// 에러 코드 목록은 docs/architecture/API.md 1-2장과 같아야 한다. 문구는 messages/*.json 의 errors.*.
export const ERROR_CODES = [
  'VALIDATION_FAILED',
  'UNAUTHENTICATED',
  'EMAIL_NOT_VERIFIED',
  'FORBIDDEN',
  'ONBOARDING_REQUIRED',
  'ORG_NOT_VERIFIED',
  'ORG_POST_LIMIT',
  'NOT_FOUND',
  'CONFLICT',
  'INVALID_TRANSITION',
  'JOB_CLOSED',
  'CONSENT_REQUIRED',
  'RATE_LIMITED',
  'TRANSLATION_UNAVAILABLE',
  'INTERNAL',
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ErrorCode; message: string; fieldErrors?: Record<string, string> };

export function ok<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

export function fail(
  error: ErrorCode,
  message: string,
  fieldErrors?: Record<string, string>,
): ActionResult<never> {
  return fieldErrors ? { ok: false, error, message, fieldErrors } : { ok: false, error, message };
}
