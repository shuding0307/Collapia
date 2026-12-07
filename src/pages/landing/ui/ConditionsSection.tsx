import { getLocale, getTranslations } from 'next-intl/server';

import { DEFAULT_JOB_FILTERS, getJobs } from '@/entities/job';
import { Link, toLanguageLabel } from '@/shared/i18n';
import { formatMoney } from '@/shared/lib';
import { buttonStyles, Card } from '@/shared/ui';

import { LandingSection } from './LandingSection';

// 공고 한 건의 조건표. 목록과 같은 공고 데이터를 써서 실제 공고와 같은 모양으로 보여준다.
export async function ConditionsSection() {
  const [t, tJob, tLanguage, locale, { items }] = await Promise.all([
    getTranslations('landing.conditions'),
    getTranslations('job'),
    getTranslations('languageNames'),
    getLocale(),
    getJobs(DEFAULT_JOB_FILTERS),
  ]);
  const job = items[0];
  if (!job) return null;

  const languageLabel = toLanguageLabel((code) => tLanguage(code));
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });
  const rows: [string, string][] = [
    [
      t('pay'),
      `${tJob(`payType.${job.payType}`)} ${formatMoney(job.payAmount, job.currency, locale)}`,
    ],
    [t('headcount'), t('headcountValue', { count: job.headcount })],
    [
      t('deadline'),
      job.daysLeft === null
        ? tJob('deadline.rolling')
        : tJob('deadline.daysLeft', { days: job.daysLeft }),
    ],
    [t('platform'), job.platforms.map((p) => tJob(`platform.${p}`)).join(', ')],
    [t('length'), tJob('videoLength', { seconds: job.videoLengthSec })],
    [t('face'), tJob(`face.${job.faceRequirement}`)],
    [t('language'), job.languages.map(languageLabel).join(', ')],
    [t('country'), job.countries.map((code) => regionNames.of(code) ?? code).join(', ')],
    [t('shipping'), job.productShipping ? t('yes') : t('no')],
  ];

  return (
    <LandingSection id="conditions">
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col gap-5">
          <h2 id="conditions-title" className="text-2xl font-semibold text-neutral-900 md:text-3xl">
            {t('title')}
          </h2>
          <p className="max-w-xl leading-relaxed text-neutral-600">{t('description')}</p>
          <Link href="/jobs" className={buttonStyles({ className: 'self-start' })}>
            {t('cta')}
          </Link>
        </div>

        <Card className="p-0">
          <h3 className="border-b border-neutral-200 px-6 py-4 font-semibold text-neutral-900">
            {job.title}
          </h3>
          <dl aria-label={t('listLabel')} className="divide-y divide-neutral-200">
            {rows.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-6 px-6 py-3 text-sm">
                <dt className="text-neutral-500">{label}</dt>
                <dd className="text-right text-neutral-900 tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>
    </LandingSection>
  );
}
