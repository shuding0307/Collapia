import { z } from 'zod';

// 비밀번호 최소 길이 (policy/accounts: 10자 이상)
export const PASSWORD_MIN_LENGTH = 10;

export interface SignupConsents {
  age14: boolean;
  terms: boolean;
  privacy: boolean;
  overseasTransfer: boolean;
  /** 선택: 마케팅 목적 개인정보 이용 */
  marketingUse: boolean;
  /** 선택: 공고·지원 소식 이메일 수신 */
  jobInfoEmail: boolean;
}

export interface SignupInput {
  email: string;
  password: string;
  passwordConfirm: string;
  consents: SignupConsents;
}

export const REQUIRED_CONSENTS = ['age14', 'terms', 'privacy', 'overseasTransfer'] as const;

export interface Issue {
  code: 'required' | 'invalidEmail' | 'passwordTooShort' | 'passwordMismatch' | 'consentRequired';
  params?: Record<string, number>;
}
export type Issues = Record<string, Issue>;

// 광고·이벤트 이메일 동의는 MVP 에서 받지 않는다 (광고 메일을 안 보냄, NOTIFICATIONS 1-1장).
export function validateSignup(input: SignupInput): Issues {
  const issues: Issues = {};
  const email = input.email.trim();
  if (!email) issues.email = { code: 'required' };
  else if (!z.email().safeParse(email).success) issues.email = { code: 'invalidEmail' };

  if (!input.password) issues.password = { code: 'required' };
  else if (input.password.length < PASSWORD_MIN_LENGTH) {
    issues.password = { code: 'passwordTooShort', params: { min: PASSWORD_MIN_LENGTH } };
  }
  if (input.password && input.passwordConfirm !== input.password) {
    issues.passwordConfirm = { code: 'passwordMismatch' };
  }
  for (const key of REQUIRED_CONSENTS) {
    if (!input.consents[key]) issues[`consents.${key}`] = { code: 'consentRequired' };
  }
  return issues;
}
