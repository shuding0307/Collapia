import { setRequestLocale } from 'next-intl/server';

import { SiteShell } from '@/widgets/site-shell';
import type { Locale } from '@/shared/i18n';

interface Props {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

export default async function LandingLayout({ children, params }: Props) {
  setRequestLocale((await params).locale as Locale);
  return <SiteShell isFlush>{children}</SiteShell>;
}
