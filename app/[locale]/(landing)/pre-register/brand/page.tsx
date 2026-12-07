import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { PreRegisterBrandPage } from '@/pages/pre-register-brand';
import type { Locale } from '@/shared/i18n';

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = (await params).locale as Locale;
  const t = await getTranslations({ locale, namespace: 'preRegister.metadata' });
  return { title: `${t('brandTitle')} · COLLAPIA` };
}

export default async function Page({ params }: Props) {
  setRequestLocale((await params).locale as Locale);
  return <PreRegisterBrandPage />;
}
