import { useLocale, useTranslations } from 'next-intl';

import { disputeDaysLeft, disputeDueOn, type AdminReport } from '@/entities/admin';
import { ReportActionPanel, SampleView, type ReportDecisionResult } from '@/features/handle-report';
import { Link } from '@/shared/i18n';
import { cn } from '@/shared/lib';
import { Badge, Notice } from '@/shared/ui';

interface Props {
  report: AdminReport;
  today: string;
  onHandled: (result: ReportDecisionResult) => void;
}

function Evidence({ report }: { report: AdminReport }) {
  const t = useTranslations('adminReports.detail');
  const { evidence } = report;
  if (evidence.kind === 'messages') {
    return (
      <section
        aria-labelledby="report-evidence"
        className="flex flex-col gap-3 rounded-card border border-neutral-200 bg-neutral-50 p-4"
      >
        <h3 id="report-evidence" className="text-sm text-neutral-600">
          {t('evidenceMessages')}
        </h3>
        <ul className="flex flex-col gap-2">
          {evidence.items.map((item, index) => (
            <li
              key={index}
              className={cn(
                'max-w-[85%] rounded-card px-3 py-2 text-sm',
                item.from === 'reporter'
                  ? 'self-end bg-neutral-900 text-neutral-0'
                  : 'self-start border border-neutral-200 bg-neutral-0 text-neutral-900',
              )}
            >
              {item.text}
            </li>
          ))}
        </ul>
      </section>
    );
  }
  return (
    <section
      aria-labelledby="report-evidence"
      className="flex flex-col gap-2 rounded-card border border-neutral-200 bg-neutral-50 p-4"
    >
      <h3 id="report-evidence" className="text-sm text-neutral-600">
        {evidence.kind === 'review'
          ? t('evidenceReview', { rating: evidence.rating })
          : t('evidenceText')}
      </h3>
      <p className="text-sm text-neutral-900">{evidence.text}</p>
    </section>
  );
}

// 상세: 신고자 · 대상 · 관련 공고 · 신고 사유 · 신고된 내용(해당 부분만) · 샘플 보기 · 처리.
export function ReportDetail({ report, today, onHandled }: Props) {
  const t = useTranslations('adminReports.detail');
  const tReason = useTranslations('adminReports.reasons');
  const tRole = useTranslations('adminReports.roles');
  const tOutcome = useTranslations('adminReports.outcomes');
  const locale = useLocale();
  const dateFormat = new Intl.DateTimeFormat(locale, {
    month: '2-digit',
    day: '2-digit',
    timeZone: 'UTC',
  });

  const targetRole = report.target.role ? tRole(report.target.role) : null;
  const targetText = [
    report.target.name,
    targetRole,
    report.target.warningCount ? t('warnings', { count: report.target.warningCount }) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const rows: Array<[string, React.ReactNode]> = [
    [t('reporter'), `${report.reporter.name} · ${tRole(report.reporter.role)}`],
    [
      t('target'),
      report.target.href ? (
        <Link href={report.target.href} className="underline underline-offset-4">
          {targetText}
        </Link>
      ) : (
        targetText
      ),
    ],
    ...(report.relatedJob
      ? ([[t('relatedJob'), report.relatedJob]] as Array<[string, React.ReactNode]>)
      : []),
    [t('details'), report.details],
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-semibold text-neutral-900">{tReason(report.reason)}</h2>
        {report.kind === 'dispute' && <Badge>{t('dispute')}</Badge>}
      </div>

      <dl className="flex flex-col">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex items-baseline justify-between gap-6 border-b border-neutral-200 py-3 text-sm"
          >
            <dt className="shrink-0 text-neutral-600">{label}</dt>
            <dd className="text-right font-medium text-neutral-900">{value}</dd>
          </div>
        ))}
      </dl>

      {report.kind === 'dispute' && report.status === 'open' && (
        <Notice>
          {t('disputeDue', {
            date: dateFormat.format(new Date(disputeDueOn(report.reportedOn))),
            days: Math.max(disputeDaysLeft(report.reportedOn, today), 0),
          })}
        </Notice>
      )}

      <Evidence report={report} />

      {report.hasSample && <SampleView key={report.id} reportId={report.id} />}

      {report.status === 'open' ? (
        <ReportActionPanel report={report} onHandled={onHandled} />
      ) : (
        <div className="flex flex-col gap-2 text-sm">
          <p className="font-medium text-neutral-900">
            {t('resolved', {
              date: report.resolvedOn ? dateFormat.format(new Date(report.resolvedOn)) : '',
              outcome: report.outcome ? tOutcome(report.outcome) : '',
            })}
          </p>
          {report.resolution && (
            <p className="text-neutral-600">
              <span className="font-medium text-neutral-900">{t('shownToReporter')}</span>
              <br />
              {report.resolution}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
