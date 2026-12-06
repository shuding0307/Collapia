'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { JOB_ACTION_MESSAGE_MAX, needsReview, type AdminJob } from '@/entities/admin';
import { Button, ConfirmDialog, Field, Notice, Textarea } from '@/shared/ui';

import { reviewJob, type JobReviewInput, type JobReviewResult } from '../api/reviewJob.action';

interface Props {
  job: AdminJob;
  onReviewed: (result: JobReviewResult) => void;
}

// 공고 처리: 문제 없음 / 수정 요청 / 숨김 / 숨김 해제 / 삭제. 사유는 등록자에게 그대로 보인다.
// 부모는 공고마다 key 를 달아 상태를 새로 시작한다.
export function JobReviewPanel({ job, onReviewed }: Props) {
  const t = useTranslations('adminJobs.review');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function run(input: JobReviewInput) {
    startTransition(async () => {
      const result = await reviewJob(
        job.id,
        {
          status: job.status,
          hasFlags: job.reviewFlags.length > 0,
          isEditRequested: job.isEditRequested,
        },
        input,
      );
      setIsDeleteOpen(false);
      if (result.ok) {
        setErrors({});
        setNotice('');
        setMessage('');
        onReviewed(result.data);
      } else {
        setErrors(result.fieldErrors ?? {});
        setNotice(result.fieldErrors ? '' : result.message);
      }
    });
  }

  if (job.status === 'draft') return <Notice>{t('draftNotice')}</Notice>;

  const deleteButton = (
    <Button
      variant="ghost"
      className="text-danger"
      disabled={isPending}
      onClick={() => {
        if (message.trim() === '') {
          setErrors({ message: t('errors.messageRequired') });
          return;
        }
        setIsDeleteOpen(true);
      }}
    >
      {t('delete')}
    </Button>
  );

  return (
    <div className="flex flex-col gap-4">
      {notice && <Notice tone="warning">{notice}</Notice>}
      {job.status === 'hidden' && job.message && (
        <Notice title={t('hiddenTitle', { date: (job.decidedOn ?? '').replaceAll('-', '.') })}>
          {job.message}
        </Notice>
      )}
      {job.isEditRequested && job.message && job.status !== 'hidden' && (
        <Notice title={t('editRequestedTitle')}>{job.message}</Notice>
      )}

      {job.status !== 'hidden' && (
        <Field
          label={t('messageLabel')}
          htmlFor="job-message"
          error={errors.message}
          hint={t('messageHint', { count: message.length, max: JOB_ACTION_MESSAGE_MAX })}
        >
          <Textarea
            id="job-message"
            rows={4}
            value={message}
            maxLength={JOB_ACTION_MESSAGE_MAX}
            placeholder={t('messagePlaceholder')}
            onChange={(event) => {
              setMessage(event.target.value);
              setErrors({});
            }}
          />
        </Field>
      )}

      {job.status === 'hidden' ? (
        <div className="flex flex-col gap-2">
          <Button variant="primary" disabled={isPending} onClick={() => run({ kind: 'unhide' })}>
            {t('unhide')}
          </Button>
          <Field label={t('deleteReasonLabel')} htmlFor="job-message" error={errors.message}>
            <Textarea
              id="job-message"
              rows={3}
              value={message}
              maxLength={JOB_ACTION_MESSAGE_MAX}
              onChange={(event) => {
                setMessage(event.target.value);
                setErrors({});
              }}
            />
          </Field>
          {deleteButton}
        </div>
      ) : (
        <>
          <div className={needsReview(job) ? 'grid grid-cols-3 gap-2' : 'grid grid-cols-2 gap-2'}>
            {needsReview(job) && (
              <Button disabled={isPending} onClick={() => run({ kind: 'clear' })}>
                {t('clear')}
              </Button>
            )}
            <Button disabled={isPending} onClick={() => run({ kind: 'requestEdit', message })}>
              {t('requestEdit')}
            </Button>
            <Button
              variant="primary"
              disabled={isPending}
              onClick={() => run({ kind: 'hide', message })}
            >
              {t('hide')}
            </Button>
          </div>
          {deleteButton}
        </>
      )}

      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        title={t('deleteConfirm.title')}
        description={t('deleteConfirm.description')}
        confirmLabel={t('deleteConfirm.confirm')}
        cancelLabel={t('deleteConfirm.cancel')}
        isPending={isPending}
        onConfirm={() => run({ kind: 'delete', message })}
      />
    </div>
  );
}
