'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useTransition } from 'react';

import {
  daysUntil,
  type ConnectedManager,
  type ManagerRequest,
  type SentInvite,
} from '@/entities/org';
import { Link } from '@/shared/i18n';
import { Avatar, Badge, Button, buttonStyles, ConfirmActionButton } from '@/shared/ui';

import {
  cancelInvite,
  removeManager,
  respondToManagerRequest,
  resendInvite,
} from '../api/manageManagers.action';

function monthDay(date: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    month: 'numeric',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));
}

function Row({
  name,
  meta,
  children,
  avatar,
}: {
  name: React.ReactNode;
  meta: React.ReactNode;
  avatar: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex flex-col gap-3 py-4 md:flex-row md:items-center md:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar name={avatar} />
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-medium text-neutral-900">{name}</span>
          <span className="text-sm text-neutral-600">{meta}</span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </li>
  );
}

interface RequestProps {
  orgId: string;
  request: ManagerRequest;
  onResolved: (requestId: string, accepted: boolean) => void;
}

// 받은 요청: 프로필 보기 · 거절 · 수락. 수락하면 바로 연결된다.
export function RequestRow({ orgId, request, onResolved }: RequestProps) {
  const t = useTranslations('orgManagers.requests');
  const locale = useLocale();
  const [isPending, startTransition] = useTransition();
  const kind = request.agencyName
    ? `${request.name} · ${request.agencyName}`
    : `${request.name} · ${t(`kind.${request.kind}`)}`;

  return (
    <Row
      avatar={request.name}
      name={kind}
      meta={
        request.message
          ? t('metaWithMessage', {
              date: monthDay(request.requestedOn, locale),
              message: request.message,
            })
          : t('metaNoMessage', { date: monthDay(request.requestedOn, locale) })
      }
    >
      <Link href={`/managers/${request.managerId}`} className={buttonStyles({ size: 'sm' })}>
        {t('viewProfile')}
      </Link>
      <ConfirmActionButton
        size="sm"
        label={t('decline')}
        title={t('declineTitle', { name: request.name })}
        description={t('declineBody')}
        confirmLabel={t('decline')}
        cancelLabel={t('cancel')}
        onConfirm={() => respondToManagerRequest(orgId, request.id, false)}
        onDone={() => onResolved(request.id, false)}
      />
      <Button
        size="sm"
        variant="primary"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            const result = await respondToManagerRequest(orgId, request.id, true);
            if (result.ok) onResolved(request.id, true);
          })
        }
      >
        {t('accept')}
      </Button>
    </Row>
  );
}

interface InviteProps {
  orgId: string;
  invite: SentInvite;
  onResent: (invite: SentInvite) => void;
  onCancelled: (inviteId: string) => void;
}

// 보낸 초대: 대기 중이면 남은 일수, 만료됐으면 만료 표시. 다시 보내기 · 취소.
export function InviteRow({ orgId, invite, onResent, onCancelled }: InviteProps) {
  const t = useTranslations('orgManagers.invites');
  const locale = useLocale();
  const [isPending, startTransition] = useTransition();
  const isExpired = invite.status === 'expired';

  return (
    <Row
      avatar={invite.to}
      name={invite.to}
      meta={
        isExpired
          ? t('metaExpired', { date: monthDay(invite.sentOn, locale) })
          : t('metaPending', {
              date: monthDay(invite.sentOn, locale),
              days: daysUntil(invite.expiresOn),
            })
      }
    >
      <Badge>{isExpired ? t('expired') : t('pending')}</Badge>
      <Button
        size="sm"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            const result = await resendInvite(orgId, invite.id);
            if (result.ok) onResent({ ...result.data, to: invite.to });
          })
        }
      >
        {t('resend')}
      </Button>
      <ConfirmActionButton
        size="sm"
        label={t('cancel')}
        title={t('cancelTitle', { to: invite.to })}
        confirmLabel={t('cancel')}
        cancelLabel={t('keep')}
        onConfirm={() => cancelInvite(orgId, invite.id)}
        onDone={() => onCancelled(invite.id)}
      />
    </Row>
  );
}

interface ManagerProps {
  orgId: string;
  orgName: string;
  manager: ConnectedManager;
  onRemoved: (managerId: string) => void;
}

// 연결된 담당 매니저. 담당을 해제하면 새 공고·수정은 못 하지만 이미 게시된 공고와 채팅 기록은 회사 쪽에 남는다.
export function ManagerRow({ orgId, orgName, manager, onRemoved }: ManagerProps) {
  const t = useTranslations('orgManagers.managers');
  const locale = useLocale();
  const name = manager.agencyName ? `${manager.name} · ${manager.agencyName}` : manager.name;

  return (
    <Row
      avatar={manager.name}
      name={name}
      meta={t('meta', { count: manager.openJobCount, date: monthDay(manager.since, locale) })}
    >
      <Badge tone="accent">{t('connected')}</Badge>
      <Link href={`/managers/${manager.id}`} className={buttonStyles({ size: 'sm' })}>
        {t('viewProfile')}
      </Link>
      <ConfirmActionButton
        size="sm"
        label={t('remove')}
        title={t('removeTitle', { name: manager.name })}
        description={t('removeBody', { brand: orgName })}
        confirmLabel={t('remove')}
        cancelLabel={t('keep')}
        onConfirm={() => removeManager(orgId, manager.id)}
        onDone={() => onRemoved(manager.id)}
      />
    </Row>
  );
}
