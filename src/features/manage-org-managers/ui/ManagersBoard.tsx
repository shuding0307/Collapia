'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { MOCK_TODAY, type OrgConnections, type SentInvite } from '@/entities/org';
import { Card, EmptyState, LinkTabs } from '@/shared/ui';

import { MANAGER_TABS, type ManagerTab } from '../model/tabs';

import { InviteForm } from './InviteForm';
import { InviteRow, ManagerRow, RequestRow } from './ConnectionRows';

interface Props {
  orgId: string;
  orgName: string;
  initial: OrgConnections;
  tab: ManagerTab;
}

function tabHref(orgId: string, tab: ManagerTab) {
  const base = `/studio/brands/${orgId}/managers`;
  return tab === 'requests' ? base : `${base}?tab=${tab}`;
}

// 05-1 담당 매니저 관리: 초대 보내기, 받은 요청 · 보낸 초대 · 담당 매니저 탭. 처리하면 목록이 바로 바뀐다 (목업: 새로고침하면 처음으로).
export function ManagersBoard({ orgId, orgName, initial, tab }: Props) {
  const t = useTranslations('orgManagers');
  const [data, setData] = useState(initial);

  function acceptOrDecline(requestId: string, accepted: boolean) {
    setData((prev) => {
      const request = prev.requests.find((item) => item.id === requestId);
      return {
        ...prev,
        requests: prev.requests.filter((item) => item.id !== requestId),
        managers:
          accepted && request
            ? [
                ...prev.managers,
                {
                  id: request.managerId,
                  name: request.name,
                  agencyName: request.agencyName,
                  openJobCount: 0,
                  since: MOCK_TODAY,
                },
              ]
            : prev.managers,
      };
    });
  }

  function upsertInvite(invite: SentInvite) {
    setData((prev) => ({
      ...prev,
      invites: prev.invites.some((item) => item.id === invite.id)
        ? prev.invites.map((item) => (item.id === invite.id ? invite : item))
        : [invite, ...prev.invites],
    }));
  }

  const counts = {
    requests: data.requests.length,
    invites: data.invites.length,
    managers: data.managers.length,
  };

  return (
    <div className="flex flex-col gap-6">
      <InviteForm orgId={orgId} onInvited={upsertInvite} />

      <Card as="section" className="flex flex-col gap-2">
        <LinkTabs
          label={t('tabs.label')}
          activeHref={tabHref(orgId, tab)}
          items={MANAGER_TABS.map((value) => ({
            href: tabHref(orgId, value),
            label: t(`tabs.${value}`),
            count: counts[value],
          }))}
        />
        <p className="pt-2 text-sm text-neutral-600">{t(`tabIntro.${tab}`, { brand: orgName })}</p>

        {counts[tab] === 0 ? (
          <EmptyState title={t(`empty.${tab}`)} />
        ) : (
          <ul className="divide-y divide-neutral-200">
            {tab === 'requests' &&
              data.requests.map((request) => (
                <RequestRow
                  key={request.id}
                  orgId={orgId}
                  request={request}
                  onResolved={acceptOrDecline}
                />
              ))}
            {tab === 'invites' &&
              data.invites.map((invite) => (
                <InviteRow
                  key={invite.id}
                  orgId={orgId}
                  invite={invite}
                  onResent={upsertInvite}
                  onCancelled={(id) =>
                    setData((prev) => ({
                      ...prev,
                      invites: prev.invites.filter((item) => item.id !== id),
                    }))
                  }
                />
              ))}
            {tab === 'managers' &&
              data.managers.map((manager) => (
                <ManagerRow
                  key={manager.id}
                  orgId={orgId}
                  orgName={orgName}
                  manager={manager}
                  onRemoved={(id) =>
                    setData((prev) => ({
                      ...prev,
                      managers: prev.managers.filter((item) => item.id !== id),
                    }))
                  }
                />
              ))}
          </ul>
        )}
      </Card>

      <p className="rounded-control border border-dashed border-neutral-300 px-4 py-3 text-sm leading-relaxed text-neutral-600">
        {t('afterNote', { brand: orgName })}
      </p>
    </div>
  );
}
