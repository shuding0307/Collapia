import { getLocale, getTranslations } from 'next-intl/server';

import { isPrelaunchMode } from '@/shared/config/prelaunch';
import { Link } from '@/shared/i18n';

// 사이트 하단: 약관 · 개인정보처리방침 · 언어 링크 (spec/language.md).
// 사전 신청 모드에서는 열지 않은 화면(약관 · 처리방침)으로 가는 링크를 뺀다.
export async function SiteFooter() {
  const t = await getTranslations('footer');
  const locale = await getLocale();
  const linkClass = 'text-neutral-500 transition-colors hover:text-neutral-900';

  return (
    <footer className="border-t border-neutral-200 bg-neutral-0">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-8 text-sm md:px-8">
        <span className="font-semibold text-neutral-900">COLLAPIA</span>
        {!isPrelaunchMode() && (
          <>
            <Link href="/terms" className={linkClass}>
              {t('terms')}
            </Link>
            <Link href="/privacy" className={linkClass}>
              {t('privacy')}
            </Link>
          </>
        )}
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
        <span className="w-full text-neutral-500 md:ml-auto md:w-auto">{t('copyright')}</span>
      </div>
    </footer>
  );
}
