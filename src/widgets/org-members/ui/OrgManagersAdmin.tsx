import { getTranslations } from 'next-intl/server';

import { getViewer } from '@/entities/viewer';
import { Link } from '@/shared/i18n';
import { buttonStyles } from '@/shared/ui';

import type { OrgProfile } from '@/entities/org';

interface Props {
  org: Pick<OrgProfile, 'id' | 'slug' | 'pendingRequestCount'>;
}

// 매니저 카드 아래 owner·admin 용 영역: 매니저 초대와 대기 중인 연결 요청 (수락·거절은 05-1 화면에서).
export async function OrgManagersAdmin({ org }: Props) {
  const [t, viewer] = await Promise.all([getTranslations('brandPage.managers'), getViewer()]);
  const role = viewer?.orgs.find((item) => item.slug === org.slug)?.role;
  if (role !== 'owner' && role !== 'admin') return null;

  const managersHref = `/studio/brands/${org.id}/managers`;
  return (
    <div className="flex flex-col gap-3 border-t border-neutral-200 pt-4">
      {org.pendingRequestCount > 0 && (
        <p className="flex items-center justify-between gap-3 text-sm text-neutral-600">
          {t('pendingRequests', { count: org.pendingRequestCount })}
          <Link href={managersHref} className="text-neutral-900 underline underline-offset-2">
            {t('viewRequests')}
          </Link>
        </p>
      )}
      <Link href={managersHref} className={buttonStyles({ isFullWidth: true })}>
        {t('invite')}
      </Link>
    </div>
  );
}
