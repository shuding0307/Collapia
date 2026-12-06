'use server';

import { cookies } from 'next/headers';

import { PREVIEW_ROLE_COOKIE, PREVIEW_ROLES, type PreviewRole } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';

// 퍼블리싱 확인용(개발 서버만): 헤더·메뉴를 역할별로 바꿔 본다. 실제 로그인 세션이 있으면 미리보기가 가려지므로 먼저 로그아웃한다.
// 4~9단계에서 화면을 실데이터로 바꾸면 슬라이스째 지운다.
export async function setPreviewRole(role: PreviewRole) {
  if (!PREVIEW_ROLES.includes(role)) return;
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  (await cookies()).set(PREVIEW_ROLE_COOKIE, role, { path: '/', sameSite: 'lax' });
}
