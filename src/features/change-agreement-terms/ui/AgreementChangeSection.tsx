'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import {
  AGREEMENT_CHANGE_RESPONSE_DAYS,
  AgreementTermsDiff,
  applyAcceptedChange,
  canProposeChange,
  COLLABORATION_MOCK_DAY,
  effectiveChangeStatus,
  pendingChange,
  toSeoulDay,
  updateChangeStatus,
  type Agreement,
  type AgreementChange,
  type CollaborationStage,
} from '@/entities/collaboration';
import { isUuid } from '@/shared/lib';
import { Badge, Button, ConfirmActionButton, Notice } from '@/shared/ui';

import {
  respondToAgreementChange,
  withdrawAgreementChange,
  type ChangeSide,
} from '../api/agreementChange.action';

import { ProposeChangeButton } from './ProposeChangeButton';

interface Props {
  collaborationId: string;
  stage: CollaborationStage;
  agreement: Agreement;
  /** 지금 보는 사람이 어느 쪽인지 */
  side: ChangeSide;
  onAgreementChange: (next: Agreement) => void;
}

// 조건 변경: 상대가 낸 변경안에 동의 / 거절, 내가 낸 변경안 거두기, 새 변경안 제안, 지난 변경안 기록.
// 동의하면 조건서가 바뀌고 버전이 오르며, 이전 버전과 기록은 지우지 않는다 (policy/collaboration-agreement).
export function AgreementChangeSection({
  collaborationId,
  stage,
  agreement,
  side,
  onAgreementChange,
}: Props) {
  const t = useTranslations('agreementChange');
  const locale = useLocale();
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();
  const pending = pendingChange(agreement);
  const history = agreement.changes
    .filter((change) => effectiveChangeStatus(change) !== 'pending')
    .reverse();
  const formatDay = (day: string) =>
    new Intl.DateTimeFormat(locale, { month: 'numeric', day: 'numeric', timeZone: 'UTC' }).format(
      new Date(`${day}T00:00:00Z`),
    );

  if (agreement.status !== 'accepted') return null;

  // 거두기·거절한 날 (실제 협업은 오늘, 목업은 목업의 "오늘"). 이벤트 처리 중에만 부른다.
  const respondedToday = () => (isUuid(collaborationId) ? toSeoulDay() : COLLABORATION_MOCK_DAY);

  function respond(change: AgreementChange, decision: 'accept' | 'decline') {
    startTransition(async () => {
      const result = await respondToAgreementChange(collaborationId, decision, {
        id: change.id,
        status: change.status,
        proposedBy: change.proposedBy,
        expiresOn: change.expiresOn,
      });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setError('');
      onAgreementChange(
        decision === 'accept'
          ? applyAcceptedChange(agreement, change.id, result.data.respondedOn)
          : updateChangeStatus(agreement, change.id, 'declined', result.data.respondedOn),
      );
    });
  }

  return (
    <section
      aria-labelledby="agreement-change-title"
      className="flex flex-col gap-3 rounded-card border border-neutral-200 p-4"
    >
      <div className="flex items-center justify-between gap-3">
        <h3 id="agreement-change-title" className="text-sm font-semibold text-neutral-900">
          {t('title')}
        </h3>
        <span className="text-xs text-neutral-500 tabular-nums">
          {t('version', { version: agreement.version })}
        </span>
      </div>

      {error && <Notice tone="warning">{error}</Notice>}

      {pending ? (
        <div className="flex flex-col gap-3 rounded-control border border-neutral-200 bg-neutral-50 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-neutral-900">
              {pending.proposedBy === side
                ? t('pending.mine')
                : t('pending.theirs', { name: pending.proposerName })}
            </p>
            <span className="text-xs text-neutral-500 tabular-nums">
              {formatDay(pending.proposedOn)}
            </span>
          </div>
          <p className="text-sm whitespace-pre-wrap text-neutral-700">{pending.note}</p>
          <p className="text-xs text-neutral-500">
            {t('pending.deadline', {
              date: formatDay(pending.expiresOn),
              days: AGREEMENT_CHANGE_RESPONSE_DAYS,
            })}
          </p>
          <AgreementTermsDiff before={pending.baseTerms} after={pending.terms} />
          <div className="flex flex-wrap justify-end gap-2">
            {pending.proposedBy === side ? (
              <ConfirmActionButton
                size="sm"
                label={t('withdraw.label')}
                title={t('withdraw.title')}
                description={t('withdraw.body')}
                confirmLabel={t('withdraw.label')}
                cancelLabel={t('close')}
                onConfirm={() =>
                  withdrawAgreementChange(collaborationId, {
                    id: pending.id,
                    status: pending.status,
                    proposedBy: pending.proposedBy,
                    expiresOn: pending.expiresOn,
                  })
                }
                onDone={() =>
                  onAgreementChange(
                    updateChangeStatus(agreement, pending.id, 'withdrawn', respondedToday()),
                  )
                }
              />
            ) : (
              <>
                <ConfirmActionButton
                  size="sm"
                  label={t('decline.label')}
                  title={t('decline.title')}
                  description={t('decline.body')}
                  confirmLabel={t('decline.label')}
                  cancelLabel={t('close')}
                  onConfirm={() =>
                    respondToAgreementChange(collaborationId, 'decline', {
                      id: pending.id,
                      status: pending.status,
                      proposedBy: pending.proposedBy,
                      expiresOn: pending.expiresOn,
                    })
                  }
                  onDone={() =>
                    onAgreementChange(
                      updateChangeStatus(agreement, pending.id, 'declined', respondedToday()),
                    )
                  }
                />
                <Button
                  size="sm"
                  variant="primary"
                  disabled={isPending}
                  onClick={() => respond(pending, 'accept')}
                >
                  {t('accept')}
                </Button>
              </>
            )}
          </div>
          {pending.proposedBy !== side && (
            <p className="text-xs text-neutral-500">{t('acceptHint')}</p>
          )}
        </div>
      ) : (
        <p className="text-sm text-neutral-600">{t('none')}</p>
      )}

      {canProposeChange({ stage, agreement }) && (
        <ProposeChangeButton
          collaborationId={collaborationId}
          stage={stage}
          agreement={agreement}
          onProposed={(change) =>
            onAgreementChange({ ...agreement, changes: [...agreement.changes, change] })
          }
        />
      )}

      {history.length > 0 && (
        <details className="text-sm">
          <summary className="w-fit cursor-pointer text-neutral-900 underline underline-offset-4">
            {t('history', { count: history.length })}
          </summary>
          <ul className="mt-2 flex flex-col divide-y divide-neutral-200">
            {history.map((change) => (
              <li key={change.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    tone={effectiveChangeStatus(change) === 'accepted' ? 'success' : 'neutral'}
                  >
                    {t(`statuses.${effectiveChangeStatus(change)}`)}
                  </Badge>
                  <span className="text-neutral-900">
                    {t('historyLine', {
                      name: change.proposerName,
                      date: formatDay(change.proposedOn),
                    })}
                  </span>
                </div>
                <p className="whitespace-pre-wrap text-neutral-600">{change.note}</p>
                <AgreementTermsDiff before={change.baseTerms} after={change.terms} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
