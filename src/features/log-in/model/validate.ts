import { z } from 'zod';

export interface LoginInput {
  email: string;
  password: string;
}

export interface Issue {
  code: 'required' | 'invalidEmail';
}
export type Issues = Record<string, Issue>;

export function validateLogin(input: LoginInput): Issues {
  const issues: Issues = {};
  const email = input.email.trim();
  if (!email) issues.email = { code: 'required' };
  else if (!z.email().safeParse(email).success) issues.email = { code: 'invalidEmail' };
  if (!input.password) issues.password = { code: 'required' };
  return issues;
}

// 로그인 뒤 돌아갈 곳: 같은 사이트 안의 경로만 받는다 (열린 리다이렉트 방지).
export function safeNextPath(next: string | undefined) {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/';
  return next;
}
