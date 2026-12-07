'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { Button, Field, Textarea } from '@/shared/ui';

import { approveStep, requestRevision } from '../api/collaborationActions.action';
import { REVISION_REASON_MAX } from '../model/limits';

interface Props {
  collaborationId: string;
  stepId: string;
  onApproved: () => void;
  onRevisionRequested: (reason: string) => void;
}

// 확인 대기 단계의 승인 / 보완 요청. 보완 요청은 사유를 꼭 적어야 하고, 크리에이터가 다시 내면 "확인 대기"로 돌아온다.
export function StepReviewActions({
  collaborationId,
  stepId,
  onApproved,
  onRevisionRequested,
}: Props) {
  const t = useTranslations('collabs.review');
  const [isAsking, setIsAsking] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  function approve() {
    startTransition(async () => {
      const result = await approveStep(collaborationId, stepId);
      if (result.ok) onApproved();
      else setError(result.message);
    });
  }

  function requestChange(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await requestRevision(collaborationId, stepId, reason);
      if (result.ok) onRevisionRequested(result.data.reason);
      else setError(result.fieldErrors?.reason ?? result.message);
    });
  }

  if (isAsking) {
    return (
      <form noValidate onSubmit={requestChange} className="flex flex-col gap-2">
        <Field
          label={t('reasonLabel')}
          htmlFor={`reason-${stepId}`}
          error={error}
          hint={t('reasonCount', { count: reason.length, max: REVISION_REASON_MAX })}
        >
          <Textarea
            id={`reason-${stepId}`}
            rows={2}
            value={reason}
            maxLength={REVISION_REASON_MAX}
            placeholder={t('reasonPlaceholder')}
            onChange={(event) => {
              setReason(event.target.value);
              setError('');
            }}
          />
        </Field>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => setIsAsking(false)}>
            {t('cancel')}
          </Button>
          <Button type="submit" size="sm" variant="primary" disabled={isPending}>
            {t('sendRevision')}
          </Button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex gap-2">
        <Button size="sm" variant="primary" disabled={isPending} onClick={approve}>
          {t('approve')}
        </Button>
        <Button
          size="sm"
          onClick={() => {
            setError('');
            setIsAsking(true);
          }}
        >
          {t('revision')}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
