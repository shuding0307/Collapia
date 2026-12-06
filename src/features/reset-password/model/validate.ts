import { z } from 'zod';

import { PASSWORD_MIN_LENGTH } from '@/shared/lib';

export interface Issue {
  code: 'required' | 'invalidEmail' | 'passwordTooShort' | 'passwordMismatch';
  params?: Record<string, number>;
}
export type Issues = Record<string, Issue>;

export function validateEmail(email: string): Issues {
  const text = email.trim();
  if (!text) return { email: { code: 'required' } };
  if (!z.email().safeParse(text).success) return { email: { code: 'invalidEmail' } };
  return {};
}

export function validateNewPassword(password: string, confirm: string): Issues {
  const issues: Issues = {};
  if (!password) issues.password = { code: 'required' };
  else if (password.length < PASSWORD_MIN_LENGTH) {
    issues.password = { code: 'passwordTooShort', params: { min: PASSWORD_MIN_LENGTH } };
  }
  if (password && confirm !== password) issues.passwordConfirm = { code: 'passwordMismatch' };
  return issues;
}

// 재설정 링크가 유효한 시간 (초안)
export const RESET_LINK_HOURS = 1;
