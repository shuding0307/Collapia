import { getTranslations } from 'next-intl/server';

import type { AdminDashboard } from '@/entities/admin';
import { Card } from '@/shared/ui';

interface Props {
  summary: AdminDashboard['summary'];
  flow: AdminDashboard['flow'];
}

function Stat({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <Card as="div" className="flex flex-col gap-2 p-5">
      <p className="text-sm text-neutral-600">{label}</p>
      <p className="text-3xl font-semibold text-neutral-900 tabular-nums">{value}</p>
      <p className="text-sm text-neutral-500">{note}</p>
    </Card>
  );
}

export async function SummaryCards({ summary, flow }: Props) {
  const t = await getTranslations('adminDashboard.summary');
  return (
    <section aria-label={t('label')} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Stat
        label={t('verifications')}
        value={summary.pendingVerifications}
        note={
          summary.oldestVerificationDays === null
            ? t('noneWaiting')
            : t('oldest', { days: summary.oldestVerificationDays })
        }
      />
      <Stat
        label={t('reports')}
        value={summary.unhandledReports}
        note={t('newToday', { count: summary.newReportsToday })}
      />
      <Stat
        label={t('jobs')}
        value={summary.jobsToReview}
        note={t('jobsNote', { open: summary.openJobs, draft: summary.draftJobs })}
      />
      <Stat
        label={t('signups')}
        value={flow.signups.total}
        note={t('signupsNote', {
          creator: flow.signups.creator,
          company: flow.signups.company,
          manager: flow.signups.manager,
        })}
      />
    </section>
  );
}
