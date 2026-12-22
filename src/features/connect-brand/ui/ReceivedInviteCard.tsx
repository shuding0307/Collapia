'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { daysUntil, OrgVerifiedBadge, todayIso, type ReceivedInvite } from '@/entities/org';
import { Avatar, Button, Card, ConfirmActionButton, Notice } from '@/shared/ui';

import { respondToBrandInvite } from '../api/connectBrand.action';

interface Props {
  invite: ReceivedInvite;
  onResolved: (invite: ReceivedInvite, accepted: boolean) => void;
}

// 받은 초대: 거절 · 수락하고 연결. 수락하면 바로 연결돼 그 브랜드 이름으로 공고를 올릴 수 있다.
export function ReceivedInviteCard({ invite, onResolved }: Props) {
  const t = useTranslations('brandLinks.invites');
  const locale = useLocale();
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();
  const received = new Intl.DateTimeFormat(locale, {
    month: 'numeric',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${invite.receivedOn}T00:00:00Z`));

  return (
    <Card className="flex flex-col gap-4 border-neutral-900 md:flex-row md:items-center md:justify-between">
      <div className="flex items-center gap-4">
        <Avatar name={invite.orgName} shape="square" size="lg" />
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-base font-semibold text-neutral-900">{invite.orgName}</span>
            {invite.isVerified && <OrgVerifiedBadge domain={null} />}
          </div>
          <p className="text-sm text-neutral-600">
            {t('meta', {
              name: invite.invitedBy,
              date: received,
              days: daysUntil(invite.expiresOn, todayIso()),
            })}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        {error && <Notice tone="warning">{error}</Notice>}
        <div className="flex gap-2">
          <ConfirmActionButton
            label={t('decline')}
            title={t('declineTitle', { brand: invite.orgName })}
            description={t('declineBody')}
            confirmLabel={t('decline')}
            cancelLabel={t('close')}
            onConfirm={() => respondToBrandInvite(invite.id, false)}
            onDone={() => onResolved(invite, false)}
          />
          <Button
            variant="primary"
            disabled={isPending}
            onClick={() =>
              startTransition(async () => {
                const result = await respondToBrandInvite(invite.id, true);
                if (result.ok) onResolved(invite, true);
                else setError(result.message);
              })
            }
          >
            {t('accept')}
          </Button>
        </div>
      </div>
    </Card>
  );
}
