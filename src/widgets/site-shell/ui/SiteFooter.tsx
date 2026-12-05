import { getLocale, getTranslations } from 'next-intl/server';

import { Link } from '@/shared/i18n';

// 사이트 하단: 약관 · 개인정보처리방침 · 언어 링크 (spec/language.md).
export async function SiteFooter() {
  const t = await getTranslations('footer');
  const locale = await getLocale();
  const linkClass = 'text-neutral-500 transition-colors hover:text-neutral-900';

  return (
    <footer className="border-t border-neutral-200 bg-neutral-0">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-6 px-8 py-8 text-sm">
        <span className="font-semibold text-neutral-900">COLLAPIA</span>
        <Link href="/terms" className={linkClass}>
          {t('terms')}
        </Link>
        <Link href="/privacy" className={linkClass}>
          {t('privacy')}
        </Link>
        <nav aria-label={t('language')} className="flex items-center gap-2">
          <Link
            href="/"
            locale="ko"
            lang="ko"
            aria-current={locale === 'ko' ? 'true' : undefined}
            className={linkClass}
          >
            한국어
          </Link>
          <span aria-hidden className="text-neutral-300">
            ·
          </span>
          <Link
            href="/"
            locale="en"
            lang="en"
            aria-current={locale === 'en' ? 'true' : undefined}
            className={linkClass}
          >
            English
          </Link>
        </nav>
        <span className="ml-auto text-neutral-500">{t('copyright')}</span>
      </div>
    </footer>
  );
}
