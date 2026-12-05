import { getTranslations } from 'next-intl/server';

import { LocaleSwitch } from '@/features/switch-locale';
import type { Viewer } from '@/entities/viewer';
import { Link } from '@/shared/i18n';
import { buttonStyles } from '@/shared/ui';

import { HeaderViewerArea } from './HeaderViewerArea';
import { Logo } from './Logo';

interface Props {
  /** minimal: 가입·온보딩 화면처럼 메뉴 없이 로고와 "공고 둘러보기"만 */
  variant: 'full' | 'minimal';
  /** undefined: 로그인 정보를 읽는 중 (메뉴 자리를 비워 둔다) */
  viewer?: Viewer | null;
}

export async function SiteHeader({ variant, viewer }: Props) {
  const t = await getTranslations('nav');
  const isAdmin = viewer?.role === 'admin';

  return (
    <header className="sticky top-0 z-20 border-b border-neutral-200 bg-neutral-0">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-8 px-4 md:px-8">
        <Logo suffix={variant === 'full' && isAdmin ? t('adminSuffix') : undefined} />
        {variant === 'full' ? (
          <div className="flex flex-1 items-center gap-2">
            {viewer !== undefined ? (
              <HeaderViewerArea viewer={viewer} />
            ) : (
              <div className="ml-auto" />
            )}
            <LocaleSwitch />
          </div>
        ) : (
          <div className="ml-auto flex items-center gap-2">
            <LocaleSwitch />
            <Link href="/jobs" className={buttonStyles({ size: 'sm' })}>
              {t('browseJobs')}
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
