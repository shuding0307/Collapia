import { useTranslations } from 'next-intl';

import { JobCard, type JobSummary } from '@/entities/job';
import { toMinorUnits } from '@/shared/lib';
import { Card } from '@/shared/ui';

import type { JobContentLang, JobDraft, PostingOrg } from '../model/draft';

interface Props {
  draft: JobDraft;
  org: PostingOrg | undefined;
  managerName: string | null;
  /** 보고 있는 언어 탭. 그 언어 제목, 없으면 다른 언어 제목으로 보여준다 */
  contentLang: JobContentLang;
}

function toNumber(value: string) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

// 입력한 값으로 만든 공고 카드 미리보기 (실제 목록 카드와 같은 컴포넌트). 눌러도 이동하지 않는다.
export function JobPreview({ draft, org, managerName, contentLang }: Props) {
  const t = useTranslations('jobCreate.preview');

  const job: JobSummary = {
    id: 'preview',
    title:
      (contentLang === 'ko'
        ? draft.titleKo.trim() || draft.title.trim()
        : draft.title.trim() || draft.titleKo.trim()) || t('titlePlaceholder'),
    org: {
      id: org?.id ?? 'preview',
      slug: 'preview',
      name: org?.name ?? t('brandPlaceholder'),
      logoUrl: null,
      isVerified: org?.isVerified ?? false,
    },
    managerName,
    photoUrl: null,
    jobType: draft.jobType,
    platforms: draft.platforms,
    otherPlatforms: draft.otherPlatforms.map((value) => value.trim()).filter(Boolean),
    faceRequirement: draft.faceRequirement,
    languages: draft.languages,
    countries: draft.countries,
    payType: draft.payType,
    payAmount: toMinorUnits(toNumber(draft.payAmount), draft.currency),
    currency: draft.currency,
    payUsdEquiv: 0,
    headcount: toNumber(draft.headcount),
    applicantCount: 0,
    videoLengthSec: toNumber(draft.videoLengthSec),
    isRolling: draft.isRolling,
    isClosed: false,
    daysLeft: draft.isRolling ? null : draft.deadlineDaysLeft,
    productShipping: draft.productShipping,
    sampleRequired: draft.sampleRequired === true,
    createdAt: '',
  };

  return (
    <Card as="aside" aria-label={t('label')} className="flex flex-col gap-3 p-5">
      <p className="text-sm text-neutral-500">{t('label')}</p>
      {/* 미리보기 카드는 누를 수 없다 */}
      <div inert aria-hidden="true">
        <JobCard job={job} isCompact />
      </div>
    </Card>
  );
}
