'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { MOCK_TODAY, type BrandLinks, type ReceivedInvite, type SentRequest } from '@/entities/org';
import { Card, EmptyState } from '@/shared/ui';

import { ReceivedInviteCard } from './ReceivedInviteCard';
import { RequestForm } from './RequestForm';
import { SentRequestRow } from './SentRequestRow';

interface Props {
  initial: BrandLinks;
}

// 05-2 브랜드 연결: 받은 초대, 브랜드에 연결 요청 보내기, 보낸 요청. 처리하면 목록이 바로 바뀐다 (목업: 새로고침하면 처음으로).
export function BrandLinksBoard({ initial }: Props) {
  const t = useTranslations('brandLinks');
  const [invites, setInvites] = useState(initial.invites);
  const [requests, setRequests] = useState(initial.requests);

  function resolveInvite(invite: ReceivedInvite, accepted: boolean) {
    setInvites((prev) => prev.filter((item) => item.id !== invite.id));
    if (accepted) {
      // 같은 브랜드에 보낸 대기 중 요청이 있으면 초대 수락으로 대신한다.
      setRequests((prev) => [
        {
          id: `conn-${invite.id}`,
          orgId: invite.orgId,
          orgName: invite.orgName,
          isVerified: invite.isVerified,
          requestedOn: invite.receivedOn,
          status: 'connected',
          resolvedOn: MOCK_TODAY,
        },
        ...prev.filter((item) => item.orgId !== invite.orgId),
      ]);
    }
  }

  function addRequest(request: SentRequest) {
    setRequests((prev) => [request, ...prev.filter((item) => item.orgId !== request.orgId)]);
  }

  return (
    <div className="flex flex-col gap-6">
      <Card as="section" className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-neutral-900">{t('invites.title')}</h2>
          {invites.length > 0 && (
            <span
              aria-label={t('invites.count', { count: invites.length })}
              className="inline-flex size-6 items-center justify-center rounded-full bg-neutral-900 text-xs text-neutral-0 tabular-nums"
            >
              {invites.length}
            </span>
          )}
        </div>
        {invites.length > 0 ? (
          invites.map((invite) => (
            <ReceivedInviteCard key={invite.id} invite={invite} onResolved={resolveInvite} />
          ))
        ) : (
          <EmptyState title={t('invites.empty')} />
        )}
      </Card>

      <RequestForm requests={requests} onSent={addRequest} />

      <Card as="section" className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-neutral-900">{t('sent.title')}</h2>
        {requests.length > 0 ? (
          <ul className="divide-y divide-neutral-200">
            {requests.map((request) => (
              <SentRequestRow
                key={request.id}
                request={request}
                onCancelled={(id) => setRequests((prev) => prev.filter((item) => item.id !== id))}
              />
            ))}
          </ul>
        ) : (
          <EmptyState title={t('sent.empty')} />
        )}
      </Card>

      <p className="rounded-control border border-dashed border-neutral-300 px-4 py-3 text-sm leading-relaxed text-neutral-600">
        {t('afterNote')}
      </p>
    </div>
  );
}
