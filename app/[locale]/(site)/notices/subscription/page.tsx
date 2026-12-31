import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { SubscriptionNoticePage } from '@/pages/subscription-notice';
import { routing, type Locale } from '@/shared/i18n';

interface Props {
  params: Promise<{ locale: string }>;
}

// 약관 고지용 안내라 검색엔진에는 노출하지 않는다 (crawling 정책의 색인 범위 밖).
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const requested = (await params).locale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: 'subscriptionNotice' });
  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
    robots: { index: false },
  };
}

export default async function Page({ params }: Props) {
  setRequestLocale((await params).locale as Locale);
  return <SubscriptionNoticePage />;
}
