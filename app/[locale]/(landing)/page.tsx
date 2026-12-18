import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { LandingPage } from '@/pages/landing';
import type { Locale } from '@/shared/i18n';
import { pageMetadata } from '@/shared/lib';

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = (await params).locale as Locale;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  return pageMetadata({
    locale,
    path: '/',
    title: t('landingTitle'),
    description: t('landingDescription'),
  });
}

export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  return <LandingPage />;
}
