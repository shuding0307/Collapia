import 'server-only';

import { publicEnv } from '@/shared/config/env';

// 이 Supabase 프로젝트에서 소셜 로그인 provider 가 켜져 있는지 (대시보드 Authentication > Providers).
// 꺼져 있으면 로그인 주소로 보냈을 때 Supabase 의 오류 화면(JSON)이 떠서, 보내기 전에 미리 확인한다. 1분 동안 결과를 재사용한다.
export async function isOAuthProviderEnabled(provider: 'kakao'): Promise<boolean> {
  try {
    const response = await fetch(new URL('/auth/v1/settings', publicEnv.NEXT_PUBLIC_SUPABASE_URL), {
      headers: { apikey: publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY },
      next: { revalidate: 60 },
    });
    if (!response.ok) return false;
    const body = (await response.json()) as { external?: Record<string, boolean> };
    return body.external?.[provider] === true;
  } catch {
    return false;
  }
}
