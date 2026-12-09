'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { Link, usePathname } from '@/shared/i18n';
import { loginHref } from '@/shared/lib';
import { Button, Chip, Dialog, Field, FieldGroup, Notice, Textarea } from '@/shared/ui';

import { submitReport, type SubmitReportResult } from '../api/submitReport.action';
import {
  isDispute,
  reasonsFor,
  REPORT_DETAILS_MAX,
  type ReportReason,
  type ReportTarget,
} from '../model/types';

interface Props {
  target: ReportTarget;
  /** 버튼에 보일 내용 */
  children: React.ReactNode;
  className?: string;
}

// 신고하기 / 문제 신고 버튼. 누르면 지금 화면 위에 신고 창이 열린다 (페이지 이동 없음).
// 협업 상세에서는 분쟁 접수로 열리고 사유가 달라진다. 창은 열 때마다 새로 시작한다.
export function ReportButton({ target, children, className }: Props) {
  const t = useTranslations('reportDialog');
  const [isOpen, setIsOpen] = useState(false);
  const [openCount, setOpenCount] = useState(0);

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => {
          setOpenCount((count) => count + 1);
          setIsOpen(true);
        }}
      >
        {children}
      </button>
      <Dialog
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={t(isDispute(target) ? 'disputeTitle' : 'title')}
        closeLabel={t('close')}
      >
        <ReportForm key={openCount} target={target} onClose={() => setIsOpen(false)} />
      </Dialog>
    </>
  );
}

function ReportForm({ target, onClose }: { target: ReportTarget; onClose: () => void }) {
  const t = useTranslations('reportDialog');
  const pathname = usePathname();
  const dispute = isDispute(target);
  const [reason, setReason] = useState<ReportReason | ''>('');
  const [details, setDetails] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  const [isGuest, setIsGuest] = useState(false);
  const [done, setDone] = useState<SubmitReportResult | null>(null);
  const [isPending, startTransition] = useTransition();

  function submit() {
    startTransition(async () => {
      const result = await submitReport({ target, reason, details });
      if (result.ok) setDone(result.data);
      else {
        setErrors(result.fieldErrors ?? {});
        setIsGuest(result.error === 'UNAUTHENTICATED');
        setNotice(result.fieldErrors ? '' : result.message);
      }
    });
  }

  if (done) {
    return (
      <div className="flex flex-col gap-4">
        <p role="status" className="text-sm font-medium text-neutral-900">
          {t(dispute ? 'doneDispute' : 'done')}
        </p>
        <p className="text-sm leading-relaxed text-neutral-600">
          {dispute
            ? t('doneDisputeBody', { date: (done.resultDueOn ?? '').replaceAll('-', '.') })
            : t('doneBody')}
        </p>
        <Button variant="primary" onClick={onClose}>
          {t('confirm')}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed text-neutral-600">
        {t(dispute ? 'disputeIntro' : 'intro')}
      </p>
      {notice && (
        <Notice tone="warning">
          {notice}
          {isGuest && (
            <>
              {' '}
              <Link
                href={loginHref(pathname)}
                className="text-neutral-900 underline underline-offset-4"
              >
                {t('login')}
              </Link>
            </>
          )}
        </Notice>
      )}
      <FieldGroup legend={t('reasonLabel')}>
        <div className="flex flex-wrap gap-2">
          {reasonsFor(target).map((value) => (
            <Chip
              key={value}
              type="radio"
              name="report-reason"
              label={t(`reasons.${value}`)}
              checked={reason === value}
              onChange={() => {
                setReason(value);
                setErrors({});
              }}
            />
          ))}
        </div>
        {errors.reason && (
          <p role="alert" className="text-xs text-danger">
            {errors.reason}
          </p>
        )}
      </FieldGroup>
      <Field
        label={t('detailsLabel')}
        htmlFor="report-details"
        error={errors.details}
        hint={t('detailsHint', { count: details.length, max: REPORT_DETAILS_MAX })}
        isRequired={dispute || reason === 'other'}
      >
        <Textarea
          id="report-details"
          rows={4}
          value={details}
          maxLength={REPORT_DETAILS_MAX}
          placeholder={t(dispute ? 'disputePlaceholder' : 'detailsPlaceholder')}
          onChange={(event) => {
            setDetails(event.target.value);
            setErrors({});
          }}
        />
      </Field>
      <p className="text-xs text-neutral-500">{t('privacy')}</p>
      <div className="flex justify-end gap-2">
        <Button onClick={onClose}>{t('cancel')}</Button>
        <Button variant="primary" disabled={isPending} onClick={submit}>
          {isPending ? t('submitting') : t(dispute ? 'submitDispute' : 'submit')}
        </Button>
      </div>
    </div>
  );
}
