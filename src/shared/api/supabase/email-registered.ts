import 'server-only';

import { publicEnv } from '@/shared/config/env';
import { serverEnv } from '@/shared/config/server-env';

// 가입된 이메일인지 확인한다 (로그인·비밀번호 찾기에서 "가입되지 않은 이메일이에요"를 따로 알려 주기로 한 결정, 2026-12-06).
// Supabase Auth 는 로그인 실패 때 이메일 오류와 비밀번호 오류를 구분해 주지 않아서, 실패했을 때만 관리자 API 로 이메일을 찾아본다.
// 계정 열거가 가능해지는 대신 로그인 한도(IP 당 분당 5회)로 막는다 (SECURITY.md). 서버 전용.
// TODO(10단계): 사용자가 많아지면 DB 함수(email_registered)로 바꾼다. 지금은 관리자 API 의 filter 검색을 쓴다.
export async function isEmailRegistered(email: string): Promise<boolean> {
  const target = email.trim().toLowerCase();
  const url = new URL('/auth/v1/admin/users', publicEnv.NEXT_PUBLIC_SUPABASE_URL);
  url.searchParams.set('filter', target);
  url.searchParams.set('per_page', '20');
  const response = await fetch(url, {
    headers: { apikey: serverEnv.SUPABASE_SECRET_KEY },
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`auth admin users lookup failed: ${response.status}`);
  const body = (await response.json()) as { users?: Array<{ email?: string | null }> };
  return (body.users ?? []).some((user) => user.email?.toLowerCase() === target);
}
