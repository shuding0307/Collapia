import { getTranslations } from 'next-intl/server';

import { Link } from '@/shared/i18n';

interface Props {
  suffix?: string;
}

// 로고 · 워드마크는 아직 정하지 않았다 (DESIGN 7장). 정해지면 이 컴포넌트만 바꾼다.
export async function Logo({ suffix }: Props) {
  const t = await getTranslations('nav');
  return (
    <Link
      href="/"
      aria-label={t('home')}
      className="flex items-center gap-2 text-base font-semibold text-neutral-900"
    >
      COLLAPIA
      {suffix && <span className="text-sm font-medium text-neutral-500">{suffix}</span>}
    </Link>
  );
}
