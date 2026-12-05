import { setRequestLocale } from 'next-intl/server';

import { SiteShell } from '@/widgets/site-shell';
import type { Locale } from '@/shared/i18n';

interface Props {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

// 가입 · 로그인 · 온보딩: 메뉴 없는 헤더 (와이어프레임 01).
export default async function AuthLayout({ children, params }: Props) {
  setRequestLocale((await params).locale as Locale);
  return <SiteShell variant="minimal">{children}</SiteShell>;
}
