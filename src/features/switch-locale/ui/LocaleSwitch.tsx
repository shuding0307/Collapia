'use client';

import { Globe } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { Link, usePathname } from '@/shared/i18n';

// PC 상단 오른쪽 언어 버튼 (spec/language.md). 지금 보고 있는 주소 그대로 다른 언어로 옮긴다.
export function LocaleSwitch() {
  const t = useTranslations('locale');
  const locale = useLocale();
  const pathname = usePathname();
  const otherLocale = locale === 'ko' ? 'en' : 'ko';

  return (
    <Link
      href={pathname}
      locale={otherLocale}
      aria-label={t('label')}
      className="inline-flex h-9 items-center gap-1.5 rounded-control px-2.5 text-sm text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
    >
      <Globe aria-hidden size={16} strokeWidth={1.5} />
      <span lang={otherLocale}>{t('switchTo')}</span>
    </Link>
  );
}
