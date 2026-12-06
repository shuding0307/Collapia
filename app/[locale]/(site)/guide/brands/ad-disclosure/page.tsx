import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';

import { AdGuidePage } from '@/pages/ad-guide';
import { routing } from '@/shared/i18n';

interface Props {
  params: Promise<{ locale: string }>;
}

// 공개 안내 페이지: 검색엔진에 노출한다.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const requested = (await params).locale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: 'adGuide' });
  return { title: t('title'), description: t('lead') };
}

export default function Page({ params }: Props) {
  return <AdGuidePage params={params} />;
}
