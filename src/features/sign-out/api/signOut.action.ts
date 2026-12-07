'use server';

import { cookies } from 'next/headers';

import { PREVIEW_ROLE_COOKIE } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';

// 로그아웃: 로그인 세션을 끝낸다. 개발 서버의 미리보기 역할도 비로그인으로 돌려서 로그아웃한 모습 그대로 보게 한다.
export async function signOut() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  (await cookies()).set(PREVIEW_ROLE_COOKIE, 'guest', { path: '/', sameSite: 'lax' });
}
