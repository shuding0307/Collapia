import { getTranslations } from 'next-intl/server';

import { listNotifications } from '@/entities/notification/server';
import type { Viewer } from '@/entities/viewer';
import { Link } from '@/shared/i18n';
import { buttonStyles } from '@/shared/ui';

import { NAV_BY_ROLE } from '../config/nav';
import { MainNav } from './MainNav';
import { NotificationBell } from './NotificationBell';
import { ProfileMenu } from './ProfileMenu';

interface Props {
  viewer: Viewer | null;
}

// 로그인 여부·역할에 따라 바뀌는 헤더 부분 (메뉴 + 오른쪽 계정 영역).
export async function HeaderViewerArea({ viewer }: Props) {
  const t = await getTranslations('nav');
  const notifications =
    viewer && viewer.role !== 'admin' ? await listNotifications(viewer.id) : null;
  const items = NAV_BY_ROLE[viewer?.role ?? 'guest'].map((item) => ({
    href: item.href,
    label: t(item.labelKey),
  }));

  return (
    <>
      <div className="hidden md:block">
        <MainNav items={items} label={t('label')} />
      </div>
      <div className="ml-auto flex items-center gap-2">
        {viewer ? (
          <>
            {notifications && (
              <NotificationBell notifications={notifications} viewerId={viewer.id} />
            )}
            <ProfileMenu
              name={viewer.name}
              avatarUrl={viewer.avatarUrl}
              profileHref={viewer.profileHref}
              isCompany={viewer.role === 'company'}
            />
          </>
        ) : (
          <>
            <Link href="/login" className={buttonStyles({ variant: 'ghost', size: 'sm' })}>
              {t('login')}
            </Link>
            <Link href="/signup" className={buttonStyles({ variant: 'primary', size: 'sm' })}>
              {t('signup')}
            </Link>
          </>
        )}
      </div>
    </>
  );
}
