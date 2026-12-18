import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { AppProviders, GoogleTagManager } from '@/app';
import { getSiteUrl } from '@/shared/config/site';
import { routing } from '@/shared/i18n';

import '@/app/styles/globals.css';

interface Props {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Omit<Props, 'children'>): Promise<Metadata> {
  const requested = (await params).locale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  return {
    metadataBase: new URL(getSiteUrl()),
    applicationName: t('title'),
    title: t('title'),
    description: t('description'),
    // 검색 키워드 (policy/crawling). 구글은 안 쓰지만 네이버 등이 참고한다. 화면마다 따로 지정하지 않으면 모두 이어받는다.
    keywords: t('keywords').split(','),
  };
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return (
    <html lang={locale}>
      <body>
        <AppProviders>{children}</AppProviders>
        <GoogleTagManager />
      </body>
    </html>
  );
}
