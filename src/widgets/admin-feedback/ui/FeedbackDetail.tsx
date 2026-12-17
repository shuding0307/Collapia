import { useTranslations } from 'next-intl';

import type { AdminFeedback } from '@/entities/admin';
import { FeedbackPanel, type FeedbackUpdateResult } from '@/features/handle-feedback';
import { Badge } from '@/shared/ui';

interface Props {
  feedback: AdminFeedback;
  onUpdated: (result: FeedbackUpdateResult) => void;
}

// 상세: 내용 · 스크린샷 · 보낸 사람 · 화면 주소 · 브라우저 정보 · 처리 패널. 스크린샷은 운영팀만 볼 수 있다.
export function FeedbackDetail({ feedback, onUpdated }: Props) {
  const t = useTranslations('adminFeedback.detail');
  const tKind = useTranslations('adminFeedback.kinds');
  const tRole = useTranslations('adminFeedback.roles');

  const rows: Array<[string, React.ReactNode]> = [
    [t('sender'), `${feedback.sender.name} · ${tRole(feedback.sender.role)}`],
    [
      t('page'),
      <span key="page" className="font-mono text-xs break-all">
        {feedback.pageUrl}
      </span>,
    ],
    [t('browser'), feedback.browser],
    [t('date'), feedback.createdOn.replaceAll('-', '.')],
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-2">
        <Badge>{tKind(feedback.kind)}</Badge>
      </div>
      <p className="text-sm leading-relaxed whitespace-pre-wrap text-neutral-900">
        {feedback.body}
      </p>

      <dl className="flex flex-col">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex items-baseline justify-between gap-4 border-b border-neutral-200 py-3 text-sm"
          >
            <dt className="shrink-0 text-neutral-600">{label}</dt>
            <dd className="text-right font-medium text-neutral-900">{value}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="feedback-shots" className="flex flex-col gap-3">
        <h3 id="feedback-shots" className="text-sm font-medium text-neutral-900">
          {t('screenshots')}
        </h3>
        {feedback.screenshots.length === 0 ? (
          <p className="text-sm text-neutral-500">{t('noScreenshots')}</p>
        ) : (
          <ul className="grid grid-cols-3 gap-2">
            {feedback.screenshots.map((name, index) => {
              const url = feedback.screenshotUrls?.[index];
              return url ? (
                <li key={name}>
                  <a href={url} target="_blank" rel="noopener noreferrer">
                    {/* 비공개 버킷의 5분짜리 서명 URL 이라 이미지 최적화를 거치지 않는다 */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={t('screenshotLabel', { name })}
                      className="aspect-[4/3] w-full rounded-control border border-neutral-200 object-cover"
                    />
                  </a>
                </li>
              ) : (
                <li
                  key={name}
                  role="img"
                  aria-label={t('screenshotLabel', { name })}
                  className="flex aspect-[4/3] items-center justify-center rounded-control border border-neutral-200 bg-neutral-100 p-2 text-center text-xs break-all text-neutral-500"
                >
                  {name}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <FeedbackPanel feedback={feedback} onUpdated={onUpdated} />
    </div>
  );
}
