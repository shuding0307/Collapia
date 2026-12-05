import { getTranslations } from 'next-intl/server';

import { DEFAULT_JOB_FILTERS, getJobs, JobCard } from '@/entities/job';
import { Link } from '@/shared/i18n';
import { buttonStyles, PageContainer } from '@/shared/ui';

// 첫 화면: 무엇을 하는 곳인지, 누구를 위한 곳인지, 실제 공고 카드 3개.
export async function HeroSection() {
  const [t, { items }] = await Promise.all([
    getTranslations('landing.hero'),
    getJobs(DEFAULT_JOB_FILTERS),
  ]);
  const facts = [t('factPlatforms'), t('factLanguages'), t('factFree')];

  return (
    <section aria-labelledby="hero-title" className="py-12 break-keep md:py-20">
      <PageContainer className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,32rem)] lg:gap-16">
        <div className="flex flex-col gap-6">
          <h1
            id="hero-title"
            className="text-3xl leading-tight font-semibold tracking-tight text-neutral-900 md:text-5xl md:leading-tight"
          >
            {t('title')}
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-neutral-600 md:text-lg">
            {t('description')}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link href="/jobs" className={buttonStyles({ variant: 'primary' })}>
              {t('primary')}
            </Link>
            <Link href="/signup" className={buttonStyles()}>
              {t('secondary')}
            </Link>
          </div>
          <ul
            aria-label={t('factsLabel')}
            className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-neutral-500"
          >
            {facts.map((fact) => (
              <li
                key={fact}
                className="after:ml-4 after:text-neutral-300 after:content-['/'] last:after:hidden"
              >
                {fact}
              </li>
            ))}
          </ul>
        </div>

        <ul aria-label={t('previewLabel')} className="flex flex-col gap-3">
          {items.slice(0, 3).map((job) => (
            <li key={job.id}>
              <JobCard job={job} />
            </li>
          ))}
        </ul>
      </PageContainer>
    </section>
  );
}
