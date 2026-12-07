import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { BrandListPage } from '@/pages/brand-list';
import { routing, type Locale } from '@/shared/i18n';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// 누구나 볼 수 있고 검색엔진에도 노출된다. 필터가 붙은 주소와 2페이지부터는 noindex (policy/crawling), 5단계에서 ISR.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const requested = (await params).locale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: 'brandList' });
  return { title: t('metaTitle'), description: t('metaDescription') };
}

export default async function Page({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  return <BrandListPage searchParams={searchParams} />;
}
