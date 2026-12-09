'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import {
  parseReportTab,
  REPORT_STATUSES,
  type AdminReport,
  type ReportStatus,
} from '@/entities/admin';
import type { ReportDecisionResult } from '@/features/handle-report';
import { usePathname, useRouter } from '@/shared/i18n';
import { cn, useMediaQuery } from '@/shared/lib';
import { Badge, ButtonTabs, EmptyState, ListDetail, type BadgeTone } from '@/shared/ui';

import { ReportDetail } from './ReportDetail';

interface Props {
  initialReports: AdminReport[];
  /** 분쟁 결과 기한을 세는 오늘 (YYYY-MM-DD) */
  today: string;
}

const STATUS_TONE: Record<ReportStatus, BadgeTone> = {
  open: 'warning',
  resolved: 'success',
  dismissed: 'neutral',
};

// A5 신고 처리: 상태 탭(미처리 · 처리 완료 · 기각), 신고 목록, 상세와 처리. 협업 계약 분쟁도 같은 목록에서 처리한다.
export function ReportsBoard({ initialReports, today }: Props) {
  const t = useTranslations('adminReports');
  const tReason = useTranslations('adminReports.reasons');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const tab = parseReportTab(searchParams?.get('tab'));
  const [reports, setReports] = useState(initialReports);
  const [openId, setOpenId] = useState<string | null>(null);

  const visible = reports
    .filter((report) => report.status === tab)
    .sort((a, b) => b.reportedOn.localeCompare(a.reportedOn));
  const counts = Object.fromEntries(
    REPORT_STATUSES.map((status) => [status, reports.filter((r) => r.status === status).length]),
  ) as Record<ReportStatus, number>;
  const selected =
    visible.find((report) => report.id === openId) ?? (isDesktop ? (visible[0] ?? null) : null);

  const dateFormat = new Intl.DateTimeFormat(locale, {
    month: '2-digit',
    day: '2-digit',
    timeZone: 'UTC',
  });

  function selectTab(next: ReportStatus) {
    router.replace(next === 'open' ? pathname : `${pathname}?tab=${next}`, { scroll: false });
    setOpenId(null);
  }

  function applyResult(id: string, result: ReportDecisionResult) {
    setReports((current) =>
      current.map((report) =>
        report.id === id
          ? {
              ...report,
              status: result.status,
              outcome: result.outcome,
              resolution: result.resolution,
              resolvedOn: result.resolvedOn,
            }
          : report,
      ),
    );
  }

  const detail = selected && (
    <ReportDetail
      key={`${selected.id}-${selected.status}`}
      report={selected}
      today={today}
      onHandled={(result) => applyResult(selected.id, result)}
    />
  );

  return (
    <div className="flex flex-col gap-5">
      <ButtonTabs
        label={t('tabsLabel')}
        value={tab}
        onChange={selectTab}
        items={REPORT_STATUSES.map((status) => ({
          value: status,
          label: t(`tabs.${status}`),
          count: counts[status],
        }))}
      />
      <ListDetail
        isDesktop={isDesktop}
        isDetailWide
        detail={detail ?? null}
        onClose={() => setOpenId(null)}
        asideLabel={t('detail.label')}
        panelTitle={selected ? tReason(selected.reason) : ''}
        closeLabel={t('detail.close')}
        list={
          <section
            aria-label={t('listLabel')}
            className="rounded-card border border-neutral-200 bg-neutral-0"
          >
            {visible.length === 0 ? (
              <EmptyState title={t('empty')} />
            ) : (
              <ul>
                {visible.map((report) => (
                  <li key={report.id} className="border-b border-neutral-200 last:border-b-0">
                    <button
                      type="button"
                      aria-current={selected?.id === report.id ? 'true' : undefined}
                      onClick={() => setOpenId(report.id)}
                      className={cn(
                        'flex w-full flex-col gap-2 px-5 py-4 text-left text-sm transition-colors hover:bg-neutral-50 aria-[current=true]:bg-neutral-100',
                      )}
                    >
                      <span className="flex items-start justify-between gap-3">
                        <span className="font-medium text-neutral-900">
                          {tReason(report.reason)}
                        </span>
                        <span className="shrink-0 text-neutral-500 tabular-nums">
                          {dateFormat.format(new Date(report.reportedOn))}
                        </span>
                      </span>
                      <span className="text-neutral-600">
                        {t('summary', {
                          where: t(`targets.${report.targetType}`),
                          reporter: report.reporter.name,
                          target: report.target.name,
                        })}
                      </span>
                      <span className="flex gap-2">
                        <Badge tone={STATUS_TONE[report.status]}>
                          {t(`statuses.${report.status}`)}
                        </Badge>
                        {report.kind === 'dispute' && <Badge>{t('dispute')}</Badge>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        }
      />
    </div>
  );
}
