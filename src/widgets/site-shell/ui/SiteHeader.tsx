import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import { SignOutButton } from '@/features/sign-out';
import { LocaleSwitch } from '@/features/switch-locale';
import type { Viewer } from '@/entities/viewer';
import { isPrelaunchMode, PRE_REGISTER_PATHS } from '@/shared/config/prelaunch';
import { Link } from '@/shared/i18n';
import { buttonStyles } from '@/shared/ui';

import { HeaderViewerArea } from './HeaderViewerArea';
import { Logo } from './Logo';

interface Props {
  /** minimal: 가입·온보딩 화면처럼 메뉴 없이 로고와 "공고 둘러보기"만 · prelaunch: 사전 신청 모드, 로고와 언어 버튼만 */
  variant: 'full' | 'minimal' | 'prelaunch';
  /** undefined: 로그인 정보를 읽는 중 (메뉴 자리를 비워 둔다) */
  viewer?: Viewer | null;
  /** 계정은 있는데 가입(역할 선택 · 기본 정보)을 마치지 않은 사람: 로그인·회원가입 대신 "가입 이어서 하기" */
  isSignupPending?: boolean;
}

// 현재 주소(usePathname)는 주소에 따라 달라지는 경로에서는 요청 때 알 수 있어서, 자리를 비워 둔 채 Suspense 로 감싼다.
function LocaleSwitchSlot() {
  return (
    <Suspense fallback={<span aria-hidden className="inline-block h-9 w-9 sm:w-24" />}>
      <LocaleSwitch isIconOnlyOnMobile />
    </Suspense>
  );
}

export async function SiteHeader({ variant, viewer, isSignupPending = false }: Props) {
  const t = await getTranslations('nav');
  const isAdmin = viewer?.role === 'admin';

  return (
    <header className="sticky top-0 z-20 overflow-x-clip border-b border-neutral-200 bg-neutral-0">
      <div className="mx-auto flex h-16 w-full max-w-6xl min-w-0 items-center gap-2 px-4 sm:gap-8 md:px-8">
        <Logo suffix={variant === 'full' && isAdmin ? t('adminSuffix') : undefined} />
        {variant === 'full' ? (
          <div className="flex min-w-0 flex-1 items-center gap-1 sm:gap-2">
            {viewer !== undefined ? (
              <HeaderViewerArea viewer={viewer} isSignupPending={isSignupPending} />
            ) : (
              <div className="ml-auto" />
            )}
            <LocaleSwitchSlot />
          </div>
        ) : (
          <div className="ml-auto flex items-center gap-2">
            <LocaleSwitchSlot />
            {variant === 'minimal' && isSignupPending && (
              // 가입 · 온보딩 화면의 헤더에는 계정 메뉴가 없어서, 가입을 마치지 않은 계정이 빠져나갈 길을 둔다
              <SignOutButton
                className={buttonStyles({ variant: 'ghost', size: 'sm', className: 'shrink-0' })}
              />
            )}
            {variant === 'minimal' && (
              // 사전 신청 모드에서는 공고 목록이 닫혀 있어 크리에이터 사전 신청으로 보낸다
              <Link
                href={isPrelaunchMode() ? PRE_REGISTER_PATHS.creator : '/jobs'}
                className={buttonStyles({ size: 'sm' })}
              >
                {isPrelaunchMode() ? t('preRegister') : t('browseJobs')}
              </Link>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
