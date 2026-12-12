import { getTranslations } from 'next-intl/server';

import { Link } from '@/shared/i18n';
import { buttonStyles } from '@/shared/ui';

import { viewerOwnsManager } from './viewerIsManager';

interface Props {
  managerId: string;
}

// 본인에게만 보이는 "프로필 편집" (매니저 프로필 편집 화면 /me/manager-profile).
export async function ManagerEditButton({ managerId }: Props) {
  if (!(await viewerOwnsManager(managerId))) return null;
  const t = await getTranslations('managerPage');
  return (
    <Link href="/me/manager-profile" className={buttonStyles({ isFullWidth: true })}>
      {t('editProfile')}
    </Link>
  );
}
