'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import {
  allowedReportActions,
  REPORT_MESSAGE_MAX,
  SUSPENSION_DURATIONS,
  type AdminReport,
  type ReportAction,
  type SuspensionDuration,
} from '@/entities/admin';
import { Button, ConfirmDialog, Field, Notice, Select, Textarea } from '@/shared/ui';

import { handleReport, type ReportDecisionResult } from '../api/handleReport.action';

interface Props {
  report: AdminReport;
  onHandled: (result: ReportDecisionResult) => void;
}

// 신고 처리: 기각 / 경고 / 공고 숨김 / 후기 숨김 / 이용 정지. 메모는 신고자에게 결과로 보인다.
// 정지·숨김은 한 번 더 묻는다. 부모는 신고마다 key 를 달아 상태를 새로 시작한다.
type Confirmable = 'suspend' | 'hideJob' | 'hideReview';
const CONFIRMABLE: ReportAction[] = ['suspend', 'hideJob', 'hideReview'];

export function ReportActionPanel({ report, onHandled }: Props) {
  const t = useTranslations('adminReports.review');
  const [message, setMessage] = useState('');
  const [duration, setDuration] = useState<SuspensionDuration>('7');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  const [confirming, setConfirming] = useState<Confirmable | null>(null);
  const [isPending, startTransition] = useTransition();

  const actions = allowedReportActions(report);

  function run(action: ReportAction) {
    startTransition(async () => {
      const result = await handleReport(report.id, report.status, {
        action,
        message,
        duration: action === 'suspend' ? duration : undefined,
      });
      setConfirming(null);
      if (result.ok) {
        setErrors({});
        setNotice('');
        onHandled(result.data);
      } else {
        setErrors(result.fieldErrors ?? {});
        setNotice(result.fieldErrors ? '' : result.message);
      }
    });
  }

  function choose(action: ReportAction) {
    if (message.trim() === '') {
      setErrors({ message: t('errors.messageRequired') });
      return;
    }
    if (CONFIRMABLE.includes(action)) setConfirming(action as Confirmable);
    else run(action);
  }

  return (
    <div className="flex flex-col gap-4">
      {notice && <Notice tone="warning">{notice}</Notice>}
      <Field
        label={t('memoLabel')}
        htmlFor="report-memo"
        error={errors.message}
        hint={t('memoHint', { count: message.length, max: REPORT_MESSAGE_MAX })}
      >
        <Textarea
          id="report-memo"
          rows={3}
          value={message}
          maxLength={REPORT_MESSAGE_MAX}
          placeholder={t('memoPlaceholder')}
          onChange={(event) => {
            setMessage(event.target.value);
            setErrors({});
          }}
        />
      </Field>
      {actions.includes('suspend') && (
        <Field label={t('durationLabel')} htmlFor="report-duration">
          <Select
            id="report-duration"
            value={duration}
            onChange={(event) => setDuration(event.target.value as SuspensionDuration)}
          >
            {SUSPENSION_DURATIONS.map((value) => (
              <option key={value} value={value}>
                {t(`durations.${value}`)}
              </option>
            ))}
          </Select>
        </Field>
      )}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fit,minmax(7rem,1fr))]">
        {actions.map((action) => (
          <Button
            key={action}
            variant={action === 'suspend' ? 'primary' : 'secondary'}
            disabled={isPending}
            onClick={() => choose(action)}
          >
            {t(`actions.${action}`)}
          </Button>
        ))}
      </div>
      <ConfirmDialog
        isOpen={confirming !== null}
        onClose={() => setConfirming(null)}
        title={confirming ? t(`confirm.${confirming}.title`) : ''}
        description={confirming ? t(`confirm.${confirming}.description`) : undefined}
        confirmLabel={confirming ? t(`actions.${confirming}`) : ''}
        cancelLabel={t('confirm.cancel')}
        isPending={isPending}
        onConfirm={() => confirming && run(confirming)}
      />
    </div>
  );
}
