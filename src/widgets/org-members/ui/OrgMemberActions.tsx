import { getTranslations } from 'next-intl/server';

import { getViewer } from '@/entities/viewer';
import { Link } from '@/shared/i18n';
import { buttonStyles } from '@/shared/ui';

import type { OrgProfile } from '@/entities/org';

interface Props {
  org: Pick<OrgProfile, 'id' | 'slug' | 'verification'>;
}

// 브랜드 페이지 오른쪽 위 버튼: 그 브랜드의 멤버에게만 보인다 (spec/brands.md 03).
// owner·admin: 페이지 편집, 공고 등록, (미인증이면) 인증 배지 신청 / 연결된 매니저: 공고 등록. 쿠키를 읽으므로 <Suspense> 안에서 쓴다.
export async function OrgMemberActions({ org }: Props) {
  const [t, viewer] = await Promise.all([getTranslations('brandPage.actions'), getViewer()]);
  const membership = viewer?.orgs.find((item) => item.slug === org.slug);
  if (!membership) return null;

  const canManage = membership.role === 'owner' || membership.role === 'admin';
  return (
    <>
      {canManage && !org.verification.isVerified && (
        <Link href="/me/verify" className={buttonStyles({ variant: 'ghost' })}>
          {t('applyVerification')}
        </Link>
      )}
      {canManage && (
        <Link href={`/studio/brands/${org.id}/settings`} className={buttonStyles()}>
          {t('editPage')}
        </Link>
      )}
      <Link href="/studio/jobs/new" className={buttonStyles({ variant: 'primary' })}>
        {t('postJob')}
      </Link>
    </>
  );
}
