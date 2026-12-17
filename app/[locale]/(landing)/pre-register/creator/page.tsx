import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { PreRegisterCreatorPage } from '@/pages/pre-register-creator';
import type { Locale } from '@/shared/i18n';
import { pageMetadata } from '@/shared/lib';

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = (await params).locale as Locale;
  const t = await getTranslations({ locale, namespace: 'preRegister.metadata' });
  return pageMetadata({
    locale,
    path: '/pre-register/creator',
    title: `${t('creatorTitle')} · COLLAPIA`,
  });
}

export default async function Page({ params }: Props) {
  setRequestLocale((await params).locale as Locale);
  return <PreRegisterCreatorPage />;
}
