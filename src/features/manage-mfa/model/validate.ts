// 인증 앱(TOTP)의 6자리 숫자
export const MFA_CODE_PATTERN = /^\d{6}$/;

export function normalizeMfaCode(value: string) {
  return value.replace(/\s+/g, '');
}
