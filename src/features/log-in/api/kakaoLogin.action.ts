'use server';

import { redirect as redirectTo } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import { isOAuthProviderEnabled } from '@/shared/api/supabase/oauth-providers';
import { getRequestOrigin } from '@/shared/api/supabase/request-origin';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { fail, type ActionResult } from '@/shared/lib';

import { safeNextPath } from '../model/validate';

// 카카오로 로그인 (API 3-1 signInWithKakao). 카카오로 보냈다가 /api/auth/callback 으로 돌아오면 next 로 간다.
// 처음 오는 사람은 로그인이 아니라 가입 화면에서 동의를 받아야 한다. 카카오 provider 는 Supabase 대시보드에서 켜야 한다 (dev-plan 7-3).
export async function startKakaoLogin(next: string | undefined): Promise<ActionResult<null>> {
  const [tErrors, t, origin] = await Promise.all([
    getTranslations('errors'),
    getTranslations('login.errors'),
    getRequestOrigin(),
  ]);
  if (!(await isOAuthProviderEnabled('kakao'))) return fail('INTERNAL', t('kakaoUnavailable'));
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'kakao',
    options: {
      redirectTo: `${origin}/api/auth/callback?next=${encodeURIComponent(safeNextPath(next))}`,
      skipBrowserRedirect: true,
    },
  });
  if (error || !data.url) return fail('INTERNAL', t('kakaoUnavailable'));
  redirectTo(data.url);
  return fail('INTERNAL', tErrors('INTERNAL'));
}
