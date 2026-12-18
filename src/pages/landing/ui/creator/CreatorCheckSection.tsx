import { Check } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { DEFAULT_JOB_FILTERS, getJobs } from '@/entities/job';
import { Reveal } from '@/shared/ui';

import { LandingSection } from '../LandingSection';
import { ExampleJobCard } from './ExampleJobCard';

const CHECKS = ['filter', 'sample', 'status'] as const;

// 지원 전에 확인할 수 있는 것 세 가지와 공고 한 건의 조건 예시.
export async function CreatorCheckSection() {
  const [t, { items }] = await Promise.all([
    getTranslations('landing.creator.check'),
    getJobs(DEFAULT_JOB_FILTERS),
  ]);
  const job = items[0];

  return (
    <LandingSection id="creator-check" isFullScreen>
      <Reveal className="grid items-center gap-7 rounded-2xl border border-neutral-200 bg-accent-subtle p-5 md:p-7 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="flex flex-col gap-6">
          <h2
            id="creator-check-title"
            className="text-2xl leading-snug font-semibold text-neutral-900 md:text-[28px] md:leading-snug md:whitespace-pre-line"
          >
            {t('title')}
          </h2>
          <ul className="flex flex-col gap-3.5">
            {CHECKS.map((key, index) => (
              <Reveal
                as="li"
                key={key}
                index={index + 1}
                className="flex items-center gap-3 text-[15px] font-semibold text-neutral-900"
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
        {job && <ExampleJobCard job={job} />}
      </Reveal>
    </LandingSection>
  );
}
