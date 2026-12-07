import { getTranslations } from 'next-intl/server';

import { Link } from '@/shared/i18n';
import { buttonStyles } from '@/shared/ui';

import { viewerOwnsManager } from './viewerIsManager';

interface Props {
  managerId: string;
}

// 본인에게만 보이는 "프로필 편집". 매니저 프로필 편집(04)은 아직 이 주소를 쓰지 않는다 — 4단계 전까지는 링크만 둔다.
export async function ManagerEditButton({ managerId }: Props) {
  if (!(await viewerOwnsManager(managerId))) return null;
  const t = await getTranslations('managerPage');
  return (
    <Link href="/me/profile" className={buttonStyles({ isFullWidth: true })}>
      {t('editProfile')}
    </Link>
  );
}
