import { Check } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import type { JobSummary } from '@/entities/job';
import { Reveal } from '@/shared/ui';

import { LandingSection } from '../LandingSection';
import { ExampleJobCard } from './ExampleJobCard';

const CHECKS = ['filter', 'sample', 'status'] as const;

// 지원 전에 확인할 수 있는 것 세 가지와 공고 한 건의 조건 예시.
export async function CreatorCheckSection() {
  const t = await getTranslations('landing.creator.check');
  // 조건을 어떻게 보여주는지 알려 주는 예시 공고 (실제 공고가 아니다. 카드에 "예시"가 표시된다)
  const job: JobSummary = {
    id: 'example',
    title: t('example.jobTitle'),
    org: {
      id: 'example',
      slug: 'example',
      name: t('example.orgName'),
      logoUrl: null,
      isVerified: true,
    },
    managerName: null,
    photoUrl: null,
    jobType: 'canvas_ugc',
    platforms: ['tiktok'],
    otherPlatforms: [],
    faceRequirement: 'any',
    languages: [],
    countries: [],
    payType: 'per_video',
    payAmount: 2000,
    currency: 'USD',
    payUsdEquiv: 200000,
    headcount: 5,
    applicantCount: 0,
    videoLengthSec: 30,
    isRolling: false,
    isClosed: false,
    daysLeft: 17,
    productShipping: false,
    sampleRequired: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  return (
    <LandingSection id="creator-check" isFullScreen>
      <Reveal className="grid items-center gap-7 rounded-2xl border border-neutral-200 bg-accent-subtle p-5 md:p-7 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="flex flex-col gap-6">
          <h2
            id="creator-check-title"
            className="text-2xl leading-snug font-semibold text-neutral-900 md:text-3xl md:leading-snug md:whitespace-pre-line"
          >
            {t('title')}
          </h2>
          <ul className="flex flex-col gap-4">
            {CHECKS.map((key, index) => (
              <Reveal
                as="li"
                key={key}
                index={index + 1}
                className="flex items-center gap-3 text-base font-semibold text-neutral-900"
              >
                <span
                  aria-hidden
                  className="flex size-5 shrink-0 items-center justify-center rounded-full bg-accent text-neutral-0"
                >
                  <Check size={12} strokeWidth={2.5} />
                </span>
                {t(key)}
              </Reveal>
            ))}
          </ul>
        </div>
        <ExampleJobCard job={job} />
      </Reveal>
    </LandingSection>
  );
}
