import { setRequestLocale } from 'next-intl/server';

import { LandingPage } from '@/pages/landing';
import type { Locale } from '@/shared/i18n';

interface Props {
  params: Promise<{ locale: string }>;
}

export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  return <LandingPage />;
}
