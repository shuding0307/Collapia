import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { PRIVACY_KO, PrivacyPage } from '@/pages/legal';
import { routing, type Locale } from '@/shared/i18n';

interface Props {
  params: Promise<{ locale: string }>;
}

// 시행 전 초안인 동안은 검색엔진에 노출하지 않는다 (status 가 effective 가 되면 색인).
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const requested = (await params).locale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: 'legal' });
  return {
    title: t('privacyTitle'),
    description: t('privacyDescription'),
    robots: PRIVACY_KO.status === 'draft' ? { index: false } : undefined,
  };
}

export default async function Page({ params }: Props) {
  setRequestLocale((await params).locale as Locale);
  return <PrivacyPage />;
}
