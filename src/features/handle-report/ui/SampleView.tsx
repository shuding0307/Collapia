'use client';

import { ExternalLink } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { SAMPLE_REASON_MAX } from '@/entities/admin';
import { Button, Dialog, Field, Notice, Textarea } from '@/shared/ui';

import { viewReportedSample } from '../api/handleReport.action';

interface Props {
  reportId: string;
}

// 신고된 지원의 비공개 샘플: 사유를 적어야 링크가 열리고, 열람 기록이 남는다. 팀 메모는 보이지 않는다.
// 부모는 신고마다 key 를 달아 열린 링크를 새로 시작한다.
export function SampleView({ reportId }: Props) {
  const t = useTranslations('adminReports.sample');
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [urls, setUrls] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();

  function submit() {
    startTransition(async () => {
      const result = await viewReportedSample(reportId, reason);
      if (result.ok) {
        setUrls(result.data.urls);
        setIsOpen(false);
        setError('');
      } else {
        setError(result.fieldErrors?.reason ?? result.message);
      }
    });
  }

  return (
    <section aria-labelledby="report-sample" className="flex flex-col gap-3">
      <h3 id="report-sample" className="text-sm font-medium text-neutral-900">
        {t('title')}
      </h3>
      <p className="text-sm text-neutral-600">{t('description')}</p>
      {urls.length > 0 ? (
        <Notice title={t('logged')}>
          <ul className="flex flex-col gap-1">
            {urls.map((url, index) => (
              <li key={url}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 break-all text-neutral-900 underline underline-offset-4"
                >
                  {urls.length > 1 ? `${t('open')} ${index + 1}` : t('open')}
                  <ExternalLink aria-hidden size={14} strokeWidth={1.5} />
                </a>
              </li>
            ))}
          </ul>
        </Notice>
      ) : (
        <Button className="w-fit" onClick={() => setIsOpen(true)}>
          {t('show')}
        </Button>
      )}
      <Dialog
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={t('dialogTitle')}
        closeLabel={t('close')}
      >
        <p className="text-sm text-neutral-600">{t('dialogDescription')}</p>
        <Field
          label={t('reasonLabel')}
          htmlFor="sample-reason"
          error={error}
          hint={t('reasonHint', { count: reason.length, max: SAMPLE_REASON_MAX })}
        >
          <Textarea
            id="sample-reason"
            rows={3}
            value={reason}
            maxLength={SAMPLE_REASON_MAX}
            placeholder={t('reasonPlaceholder')}
            onChange={(event) => {
              setReason(event.target.value);
              setError('');
            }}
          />
        </Field>
        <div className="flex justify-end gap-2">
          <Button onClick={() => setIsOpen(false)}>{t('cancel')}</Button>
          <Button variant="primary" disabled={isPending} onClick={submit}>
            {t('confirm')}
          </Button>
        </div>
      </Dialog>
    </section>
  );
}
