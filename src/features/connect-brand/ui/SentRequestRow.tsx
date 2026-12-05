'use client';

import { useLocale, useTranslations } from 'next-intl';

import { OrgVerifiedBadge, type SentRequest } from '@/entities/org';
import { Avatar, Badge, ConfirmActionButton } from '@/shared/ui';

import { cancelConnectionRequest } from '../api/connectBrand.action';

interface Props {
  request: SentRequest;
  onCancelled: (requestId: string) => void;
}

// 보낸 요청: 대기 중이면 취소할 수 있고, 연결되면 "연결됨", 거절되면 사유 없이 "이번에는 연결되지 않았어요".
export function SentRequestRow({ request, onCancelled }: Props) {
  const t = useTranslations('brandLinks.sent');
  const locale = useLocale();
  const format = (date: string) =>
    new Intl.DateTimeFormat(locale, { month: 'numeric', day: 'numeric', timeZone: 'UTC' }).format(
      new Date(`${date}T00:00:00Z`),
    );
  const requested = format(request.requestedOn);
  const resolved = request.resolvedOn ? format(request.resolvedOn) : '';

  return (
    <li className="flex flex-col gap-3 py-4 md:flex-row md:items-center md:justify-between">
      <div className="flex items-center gap-3">
        <Avatar name={request.orgName} />
        <div className="flex flex-col">
          <span className="flex flex-wrap items-center gap-2 text-sm font-medium text-neutral-900">
            {request.orgName}
            {request.isVerified && <OrgVerifiedBadge domain={null} />}
          </span>
          <span className="text-sm text-neutral-600">
            {request.status === 'pending' && t('metaPending', { date: requested })}
            {request.status === 'connected' && t('metaConnected', { date: resolved })}
            {request.status === 'declined' && t('metaDeclined', { date: requested })}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Badge tone={request.status === 'connected' ? 'accent' : 'neutral'}>
          {t(`status.${request.status}`)}
        </Badge>
        {request.status === 'pending' && (
          <ConfirmActionButton
            size="sm"
            label={t('cancel')}
            title={t('cancelTitle', { brand: request.orgName })}
            confirmLabel={t('cancel')}
            cancelLabel={t('close')}
            onConfirm={() => cancelConnectionRequest(request.id)}
            onDone={() => onCancelled(request.id)}
          />
        )}
      </div>
    </li>
  );
}
