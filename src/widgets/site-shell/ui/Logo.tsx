import { getTranslations } from 'next-intl/server';

import { Link } from '@/shared/i18n';

import { LogoWordmark } from './LogoWordmark';

interface Props {
  suffix?: string;
}

export async function Logo({ suffix }: Props) {
  const t = await getTranslations('nav');
  return (
    <Link
      href="/"
      aria-label={t('home')}
      className="flex shrink-0 items-center gap-2 text-neutral-900"
    >
      <LogoWordmark className="h-5 w-auto" />
      {suffix && <span className="text-sm font-medium text-neutral-500">{suffix}</span>}
    </Link>
  );
}
