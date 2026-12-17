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
