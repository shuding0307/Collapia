'use server';

import { cookies } from 'next/headers';

import { PREVIEW_ROLE_COOKIE } from '@/entities/viewer';

// TODO(3단계 가입·로그인): supabase.auth.signOut() 으로 바꾼다. 지금은 미리보기 역할만 비로그인으로 돌린다.
export async function signOut() {
  (await cookies()).set(PREVIEW_ROLE_COOKIE, 'guest', { path: '/', sameSite: 'lax' });
}
