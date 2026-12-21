import { getTranslations } from 'next-intl/server';

import { SignOutButton } from '@/features/sign-out';
import { countUnread } from '@/entities/notification/server';
import type { Viewer } from '@/entities/viewer';
import { Link } from '@/shared/i18n';
import { buttonStyles } from '@/shared/ui';

import { NAV_BY_ROLE, TABS_BY_ROLE } from '../config/nav';
import { HeaderLoginLink } from './HeaderLoginLink';
import { ChatLink } from './ChatLink';
import { MainNav } from './MainNav';
import { MobileMenu } from './MobileMenu';
import { NotificationBell } from './NotificationBell';
import { ProfileMenu } from './ProfileMenu';

interface Props {
  viewer: Viewer | null;
  isSignupPending?: boolean;
}

// 로그인 여부·역할에 따라 바뀌는 헤더 부분 (메뉴 + 오른쪽 계정 영역).
export async function HeaderViewerArea({ viewer, isSignupPending = false }: Props) {
  const t = await getTranslations('nav');
  // 페이지마다 안 읽은 수만 센다. 목록은 종을 열 때 읽는다.
  const unreadCount = viewer && viewer.role !== 'admin' ? await countUnread(viewer.id) : null;
  const items = NAV_BY_ROLE[viewer?.role ?? 'guest'].map((item) => ({
    href: item.href,
    label: t(item.labelKey),
  }));

  // 모바일 서랍 메뉴: 탭이 있는 역할은 탭 목록(내 프로필 주소를 채운다), 관리자는 상단 메뉴를 그대로. 채팅은 헤더 아이콘이 맡는다.
  const drawerItems = viewer
    ? (
        TABS_BY_ROLE[viewer.role] ??
        NAV_BY_ROLE[viewer.role].map((item) => ({ ...item, icon: undefined }))
      )
        .filter((item) => item.labelKey !== 'messages')
        .flatMap((item) => {
          const href = item.href === 'profile' ? viewer.profileHref : item.href;
          return href ? [{ href, label: t(item.labelKey), icon: item.icon }] : [];
        })
    : [];

  return (
    <>
      {items.length > 0 && (
        <div className="hidden md:block">
          <MainNav items={items} label={t('label')} />
        </div>
      )}
      <div className="ml-auto flex min-w-0 items-center gap-1 sm:gap-2">
        {viewer ? (
          <>
            {viewer.role !== 'admin' && <ChatLink label={t('messages')} />}
            {unreadCount !== null && (
              <NotificationBell unreadCount={unreadCount} viewerId={viewer.id} />
            )}
            <ProfileMenu
              name={viewer.name}
              avatarUrl={viewer.avatarUrl}
              profileHref={viewer.profileHref}
              isCompany={viewer.role === 'company'}
              canPostJob={viewer.role === 'company' || viewer.role === 'manager'}
            />
            <MobileMenu items={drawerItems} />
          </>
        ) : isSignupPending ? (
          <>
            <SignOutButton
              className={buttonStyles({ variant: 'ghost', size: 'sm', className: 'shrink-0' })}
            />
            <Link
              href="/onboarding"
              className={buttonStyles({ variant: 'primary', size: 'sm', className: 'shrink-0' })}
            >
              {t('continueSignup')}
            </Link>
          </>
        ) : (
          <>
            <HeaderLoginLink className="shrink-0">{t('login')}</HeaderLoginLink>
            <Link
              href="/signup"
              className={buttonStyles({
                variant: 'primary',
                size: 'sm',
                className: 'shrink-0',
              })}
            >
              {t('signup')}
            </Link>
          </>
        )}
      </div>
    </>
  );
}
