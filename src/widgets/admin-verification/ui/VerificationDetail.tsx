import { useTranslations } from 'next-intl';

import type { VerificationRequest } from '@/entities/admin';
import { ReviewPanel, type ReviewResult } from '@/features/review-verification';
import { Badge, Notice } from '@/shared/ui';

interface Props {
  request: VerificationRequest;
  onReviewed: (result: ReviewResult) => void;
}

// 상세: 신청자 정보 · 첨부 증빙 · 처리 패널. 증빙 미리보기는 4단계 업로드 연결 뒤에 실제 파일로 바뀐다.
export function VerificationDetail({ request, onReviewed }: Props) {
  const t = useTranslations('adminVerify.detail');
  const tType = useTranslations('adminVerify.types');
  const tBlock = useTranslations('adminVerify.autoBlock');

  const rows: Array<[string, React.ReactNode]> = [
    [
      t('brand'),
      request.brandDomain ? `${request.brandName} (${request.brandDomain})` : request.brandName,
    ],
    ...(request.email
      ? ([
          [
            t('email'),
            `${request.email} · ${request.isEmailCodeVerified ? t('emailChecked') : t('emailUnchecked')}`,
          ],
        ] as Array<[string, React.ReactNode]>)
      : []),
    [t('joinedOn'), request.joinedOn.replaceAll('-', '.')],
    [t('requestedOn'), request.requestedOn.replaceAll('-', '.')],
    [
      t('jobsReports'),
      t('jobsReportsValue', { jobs: request.openJobCount, reports: request.reportCount }),
    ],
  ];

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-lg font-semibold text-neutral-900">
        {t('title', { name: request.applicantName, type: tType(request.applicantType) })}
      </h2>

      <dl className="flex flex-col">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex items-baseline justify-between gap-4 border-b border-neutral-200 py-3 text-sm"
          >
            <dt className="shrink-0 text-neutral-600">{label}</dt>
            <dd className="text-right font-medium break-all text-neutral-900">{value}</dd>
          </div>
        ))}
      </dl>

      {request.autoApprovalBlock && (
        <Notice tone="warning" title={t('autoBlockTitle')}>
          {tBlock(request.autoApprovalBlock, { domain: request.brandDomain ?? '' })}
        </Notice>
      )}

      <section aria-labelledby="verify-attachments" className="flex flex-col gap-3">
        <h3 id="verify-attachments" className="text-sm font-medium text-neutral-900">
          {t('attachments')}
        </h3>
        {request.attachments.length === 0 ? (
          <p className="text-sm text-neutral-500">{t('noAttachments')}</p>
        ) : (
          request.attachments.map((file) => (
            <figure key={file.id} className="flex flex-col gap-2">
              {file.url && file.kind === 'image' ? (
                <a href={file.url} target="_blank" rel="noopener noreferrer">
                  {/* 비공개 버킷의 5분짜리 서명 URL 이라 이미지 최적화를 거치지 않는다 */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={file.url}
                    alt={t('previewLabel', { name: file.name })}
                    className="h-36 w-full rounded-control border border-neutral-200 object-contain"
                  />
                </a>
              ) : file.url ? (
                <a
                  href={file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-36 items-center justify-center rounded-control border border-neutral-200 bg-neutral-100 px-4 text-center text-sm text-neutral-900 underline underline-offset-4"
                >
                  {t('openFile', { name: file.name })}
                </a>
              ) : (
                <div
                  role="img"
                  aria-label={t('previewLabel', { name: file.name })}
                  className="flex h-36 items-center justify-center rounded-control border border-neutral-200 bg-neutral-100 px-4 text-center text-sm text-neutral-500"
                >
                  {file.name}
                </div>
              )}
              <figcaption className="flex items-center gap-2 text-xs text-neutral-500">
                <Badge>{file.kind === 'pdf' ? 'PDF' : t('image')}</Badge>
                {file.name}
              </figcaption>
            </figure>
          ))
        )}
      </section>

      <ReviewPanel request={request} onReviewed={onReviewed} />
    </div>
  );
}
