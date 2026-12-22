'use server';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';

// 로그아웃: 로그인 세션을 끝낸다.
export async function signOut() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
}
