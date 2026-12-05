import { getLocale, getTranslations } from 'next-intl/server';

import { Link } from '@/shared/i18n';

export async function LandingPage() {
  const t = await getTranslations('landing');
  const locale = await getLocale();
  const otherLocale = locale === 'ko' ? 'en' : 'ko';

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-6 px-4">
      <p className="text-sm font-semibold text-neutral-500">COLLAPIA</p>
      <h1 className="text-3xl font-semibold text-neutral-900">{t('title')}</h1>
      <p className="text-neutral-600">{t('description')}</p>
      <Link
        href="/"
        locale={otherLocale}
        className="w-fit rounded-control border border-neutral-200 bg-neutral-0 px-4 py-2 text-sm text-neutral-600 hover:border-neutral-300"
      >
        {t('switchLanguage')}
      </Link>
    </main>
  );
}
