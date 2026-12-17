import { getLocale, getTranslations } from 'next-intl/server';

import type { AdminActionLog } from '@/entities/admin';
import { Card, SectionHeading } from '@/shared/ui';

function formatLogTime(iso: string, locale: string) {
  const parts = new Intl.DateTimeFormat(locale, {
    timeZone: 'Asia/Seoul',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(iso));
  const pick = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('month')}/${pick('day')} ${pick('hour')}:${pick('minute')}`;
}

export async function ActionLogCard({ actions }: { actions: AdminActionLog[] }) {
  const [t, tReason, locale] = await Promise.all([
    getTranslations('adminDashboard'),
    getTranslations('adminReports.reasons'),
    getLocale(),
  ]);

  function text(action: AdminActionLog) {
    switch (action.kind) {
      case 'warn':
        return t('log.warn', {
          target: action.target,
          reason: action.note ?? (action.reason ? tReason(action.reason) : ''),
        });
      case 'suspend':
        return t('log.suspend', {
          target: action.target,
          reason: action.note ?? (action.reason ? tReason(action.reason) : ''),
        });
      case 'approveVerification':
        return t('log.approveVerification', {
          target: action.target,
          method: t(`methods.${action.method}`),
        });
    }
  }

  return (
    <Card as="section" aria-labelledby="admin-log" className="flex flex-col gap-2">
      <SectionHeading title={<span id="admin-log">{t('logTitle')}</span>} />
      <ul>
        {actions.map((action) => (
          <li
            key={action.id}
            className="flex gap-6 border-b border-neutral-200 py-3.5 text-sm last:border-b-0"
          >
            <time dateTime={action.at} className="w-24 shrink-0 text-neutral-500 tabular-nums">
              {formatLogTime(action.at, locale)}
            </time>
            <span className="min-w-0 text-neutral-900">{text(action)}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
