import { getAuthUser, getViewer } from '@/entities/viewer';
import { redirect, type Locale } from '@/shared/i18n';

// 온보딩은 로그인한 사람만, 아직 온보딩을 마치지 않은 사람만 들어온다.
// 로그인하지 않았으면 로그인으로(돌아올 곳 포함), 이미 마쳤으면 홈으로 보낸다. 쿠키를 읽으므로 <Suspense> 안에서 쓴다.
export async function requireOnboardingAccess(locale: Locale, next: string) {
  const user = await getAuthUser();
  if (!user) redirect({ href: `/login?next=${encodeURIComponent(next)}`, locale });
  if ((await getViewer()) !== null) redirect({ href: '/', locale });
}
