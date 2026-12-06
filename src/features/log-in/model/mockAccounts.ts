import type { ViewerRole } from '@/entities/viewer';

// 목업 계정. 3단계에서 Supabase Auth 로 바꾸고 지운다. 개발 중에 역할별로 로그인해 볼 수 있다.
export const MOCK_PASSWORD = 'password1234';

export const MOCK_ACCOUNTS: Array<{ email: string; role: ViewerRole }> = [
  { email: 'creator@collapia.example', role: 'creator' },
  { email: 'company@collapia.example', role: 'company' },
  { email: 'manager@collapia.example', role: 'manager' },
  { email: 'admin@collapia.example', role: 'admin' },
];

export type LoginCheck =
  { ok: true; role: ViewerRole } | { ok: false; field: 'email' | 'password' };

// 가입된 이메일인지, 비밀번호가 맞는지를 따로 알려 준다 (수현 결정, 2026-12-06).
export function checkCredentials(email: string, password: string): LoginCheck {
  const account = MOCK_ACCOUNTS.find((item) => item.email === email.trim().toLowerCase());
  if (!account) return { ok: false, field: 'email' };
  if (password !== MOCK_PASSWORD) return { ok: false, field: 'password' };
  return { ok: true, role: account.role };
}
