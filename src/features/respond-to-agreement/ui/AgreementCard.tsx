'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import {
  AgreementTermsView,
  type Agreement,
  type CollaborationStage,
} from '@/entities/collaboration';
import { Button, Card, Checkbox, ConfirmActionButton } from '@/shared/ui';

import { acceptAgreement, declineAgreement } from '../api/agreement.action';

interface Props {
  collaborationId: string;
  agreement: Agreement;
  onAccepted: (stage: CollaborationStage) => void;
  onDeclined: () => void;
}

// 15 조건 확인 (처음 들어오면): "COLLAPIA 는 당사자가 아니에요" 고지, 브랜드 신원정보, 조건서, 광고 표기 체크, 동의 / 거절, 남은 일수.
// 동의해야 아래 단계가 열린다.
export function AgreementCard({ collaborationId, agreement, onAccepted, onDeclined }: Props) {
  const t = useTranslations('myCollabs.agreement');
  const locale = useLocale();
  const [acknowledged, setAcknowledged] = useState(false);
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();
  const expires = agreement.expiresOn
    ? new Intl.DateTimeFormat(locale, { month: 'numeric', day: 'numeric', timeZone: 'UTC' }).format(
        new Date(`${agreement.expiresOn}T00:00:00Z`),
      )
    : '';

  function accept() {
    startTransition(async () => {
      const result = await acceptAgreement(collaborationId, acknowledged);
      if (result.ok) onAccepted(result.data.stage);
      else setError(result.fieldErrors?.adAck ?? result.message);
    });
  }

  return (
    <Card as="section" aria-labelledby="agreement-title" className="flex flex-col gap-5 p-5 md:p-6">
      <div className="flex flex-col gap-1">
        <h2 id="agreement-title" className="text-lg font-semibold text-neutral-900">
          {t('title')}
        </h2>
        <p className="text-sm text-neutral-600">{t('intro', { date: expires })}</p>
      </div>
      <AgreementTermsView agreement={agreement} />
      <div className="flex flex-col gap-3 border-t border-neutral-200 pt-4">
        <Checkbox
          label={t('acknowledge')}
          checked={acknowledged}
          onChange={(event) => {
            setAcknowledged(event.target.checked);
            setError('');
          }}
        />
        {error && (
          <p role="alert" className="text-xs text-danger">
            {error}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
          <ConfirmActionButton
            label={t('decline')}
            title={t('declineTitle')}
            description={t('declineBody')}
            confirmLabel={t('decline')}
            cancelLabel={t('close')}
            onConfirm={() => declineAgreement(collaborationId)}
            onDone={onDeclined}
          />
          <Button variant="primary" disabled={isPending} onClick={accept}>
            {t('accept')}
          </Button>
        </div>
      </div>
    </Card>
  );
}
