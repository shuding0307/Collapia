import { getTranslations } from 'next-intl/server';

import type { AdminDashboard, DashboardRange } from '@/entities/admin';
import { Link } from '@/shared/i18n';
import { Card, SectionHeading } from '@/shared/ui';

interface Props {
  flow: AdminDashboard['flow'];
  range: DashboardRange;
}

// 기간별 흐름. 추이 그래프는 통계(A6)에서 보고, 여기는 숫자만 둔다.
export async function FlowCard({ flow, range }: Props) {
  const t = await getTranslations('adminDashboard.flow');
  const items = [
    { key: 'newJobs', value: flow.newJobs },
    { key: 'newApplications', value: flow.newApplications },
    { key: 'selections', value: flow.selections },
    { key: 'openChatRooms', value: flow.openChatRooms },
  ] as const;

  return (
    <Card as="section" aria-labelledby="admin-flow" className="flex flex-col gap-5">
      <SectionHeading
        title={<span id="admin-flow">{t(`title.${range}`)}</span>}
        action={
          <Link
            href="/admin/stats"
            className="text-sm text-neutral-900 underline underline-offset-4"
          >
            {t('more')}
          </Link>
        }
      />
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5">
        {items.map((item) => (
          <div key={item.key} className="flex flex-col gap-1">
            <dt className="text-sm text-neutral-600">{t(`items.${item.key}`)}</dt>
            <dd className="text-xl font-semibold text-neutral-900 tabular-nums">{item.value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
