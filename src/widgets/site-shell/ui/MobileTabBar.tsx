import { getTranslations } from 'next-intl/server';

import type { Viewer } from '@/entities/viewer';

import { TABS_BY_ROLE } from '../config/nav';

import { BottomTabs } from './BottomTabs';

interface Props {
  viewer: Viewer | null;
}

// 역할에 맞는 탭을 골라 문구와 내 프로필 주소를 채운다. 탭이 없는 역할은 아무것도 그리지 않는다.
export async function MobileTabBar({ viewer }: Props) {
  const tabs = viewer ? TABS_BY_ROLE[viewer.role] : undefined;
  if (!viewer || !tabs) return null;

  const t = await getTranslations('nav');
  const items = tabs.flatMap((tab) => {
    const href = tab.href === 'profile' ? viewer.profileHref : tab.href;
    return href ? [{ href, label: t(tab.labelKey), icon: tab.icon }] : [];
  });

  return <BottomTabs items={items} label={t('tabLabel')} />;
}
