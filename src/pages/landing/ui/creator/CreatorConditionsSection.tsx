import { getLocale, getTranslations } from 'next-intl/server';

import { DEFAULT_JOB_FILTERS, getJobs } from '@/entities/job';
import { isPrelaunchMode } from '@/shared/config/prelaunch';
import { Link } from '@/shared/i18n';
import { formatMoney } from '@/shared/lib';
import { buttonStyles, Card } from '@/shared/ui';

import { LandingSection } from '../LandingSection';

// 공고 한 건의 핵심 조건 다섯 가지 (보수 · 모집 인원 · 플랫폼 · 영상 길이 · 얼굴 노출).
export async function CreatorConditionsSection() {
  const [t, tRow, tJob, locale, { items }] = await Promise.all([
    getTranslations('landing.creator.conditions'),
    getTranslations('landing.conditions'),
    getTranslations('job'),
    getLocale(),
    getJobs(DEFAULT_JOB_FILTERS),
  ]);
  const job = items[0];
  if (!job) return null;

  const rows: [string, string][] = [
    [
      tRow('pay'),
      `${tJob(`payType.${job.payType}`)} ${formatMoney(job.payAmount, job.currency, locale)}`,
    ],
    [tRow('headcount'), tRow('headcountValue', { count: job.headcount })],
    [tRow('platform'), job.platforms.map((p) => tJob(`platform.${p}`)).join(', ')],
    [tRow('length'), tJob('videoLength', { seconds: job.videoLengthSec })],
    [tRow('face'), tJob(`face.${job.faceRequirement ?? 'any'}`)],
  ];

  return (
    <LandingSection id="creator-conditions" tone="surface">
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col gap-5">
          <h2
            id="creator-conditions-title"
            className="text-2xl font-semibold text-neutral-900 md:text-3xl"
          >
            {t('title')}
          </h2>
          <p className="max-w-xl leading-relaxed text-neutral-600">{t('description')}</p>
          {/* 사전 신청 모드에서는 공고 목록을 열지 않아서 링크를 뺀다 */}
          {!isPrelaunchMode() && (
            <Link href="/jobs" className={buttonStyles({ className: 'self-start' })}>
              {t('cta')}
            </Link>
          )}
        </div>

        <Card className="p-0">
          <h3 className="border-b border-neutral-200 px-6 py-4 font-semibold text-neutral-900">
            {job.title}
          </h3>
          <dl aria-label={tRow('listLabel')} className="divide-y divide-neutral-200">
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
