import { useLocale, useTranslations } from 'next-intl';

import { DeclineOfferButton } from '@/features/decline-offer';
import { WithdrawApplicationButton } from '@/features/withdraw-application';
import {
  ApplicationProgress,
  ApplicationStatusBadge,
  ENDED_STATUSES,
  formatMonthDay,
  IN_PROGRESS_STATUSES,
  type MyApplicationCard,
  type MyApplicationItem,
} from '@/entities/application';
import { SAMPLE_RETENTION_NOTICE_ENABLED } from '@/shared/config/features';
import { Link } from '@/shared/i18n';
import { buttonStyles, Card } from '@/shared/ui';
import { cn } from '@/shared/lib';

interface Props {
  card: MyApplicationCard;
  onWithdrawn: (applicationId: string) => void;
  onDeclined: (offerId: string) => void;
}

// 모바일은 짧은 글자("채팅"), PC 는 긴 글자("채팅 열기") — M5.
function Label({ long, short }: { long: string; short: string }) {
  return (
    <>
      <span className="md:hidden">{short}</span>
      <span className="hidden md:inline">{long}</span>
    </>
  );
}

function ApplicationMeta({ card }: { card: MyApplicationItem }) {
  const t = useTranslations('myApplications.meta');
  const locale = useLocale();
  const applied = formatMonthDay(card.appliedOn, locale);
  const ended = card.endedOn ? formatMonthDay(card.endedOn, locale) : null;
  const text =
    card.status === 'withdrawn'
      ? t('withdrawn', { applied, ended: ended ?? '' })
      : card.status === 'expired'
        ? t('expired', { applied, ended: ended ?? '' })
        : card.status === 'rejected'
          ? t('rejected', { applied, ended: ended ?? '' })
          : t('applied', { applied });
  return <>{text}</>;
}

function ApplicationNote({ card }: { card: MyApplicationItem }) {
  const t = useTranslations('myApplications.notes');
  const tReason = useTranslations('myApplications.rejectionReason');
  const locale = useLocale();

  if (card.status === 'selected')
    return <p className="text-sm text-neutral-600">{t('selected')}</p>;
  if (card.status === 'withdrawn')
    return <p className="text-sm text-neutral-600">{t('withdrawn')}</p>;
  if (card.status === 'expired') {
    return (
      <p className="text-sm text-neutral-600">
        {SAMPLE_RETENTION_NOTICE_ENABLED && card.sampleDeleteOn
          ? t('expiredWithSample', { date: formatMonthDay(card.sampleDeleteOn, locale) })
          : t('expired')}
      </p>
    );
  }
  if (card.status === 'rejected') {
    return (
      <div className="flex flex-col gap-1 text-sm text-neutral-600">
        <p>{t('rejected')}</p>
        {card.rejection && (
          <p>
            {tReason('label')}{' '}
            {[
              card.rejection.code === 'other' ? null : tReason(card.rejection.code),
              card.rejection.note,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        )}
      </div>
    );
  }
  return null;
}

function ApplicationActions({
  card,
  onWithdrawn,
}: {
  card: MyApplicationItem;
  onWithdrawn: Props['onWithdrawn'];
}) {
  const t = useTranslations('myApplications.actions');
  const chat = card.conversationId ? `/messages/${card.conversationId}` : null;
  const job = `/jobs/${card.jobId}`;
  const primary = buttonStyles({ variant: 'primary', className: 'flex-1 md:flex-none' });
  const secondary = buttonStyles({ className: 'flex-1 md:flex-none' });

  if (card.status === 'applied' || card.status === 'reviewing') {
    return (
      <div className="flex flex-wrap gap-2">
        {chat && (
          <Link href={chat} className={primary}>
            <Label long={t('openChat')} short={t('openChatShort')} />
          </Link>
        )}
        <Link href={job} className={chat ? secondary : primary}>
          <Label long={t('viewJob')} short={t('viewJobShort')} />
        </Link>
        <WithdrawApplicationButton
          applicationId={card.id}
          onWithdrawn={onWithdrawn}
          className="h-9 px-3 md:h-11 md:px-4"
        />
      </div>
    );
  }
  if (card.status === 'selected' && card.collaborationId) {
    return (
      <div className="flex flex-wrap gap-2">
        <Link href={`/me/collaborations/${card.collaborationId}`} className={primary}>
          {t('collaboration')}
        </Link>
        {chat && (
          <Link href={chat} className={secondary}>
            <Label long={t('openChat')} short={t('openChatShort')} />
          </Link>
        )}
      </div>
    );
  }
  if (card.status === 'withdrawn' || card.status === 'expired') {
    return (
      <div className="flex flex-wrap gap-2">
        <Link href={`${job}/apply`} className={primary}>
          {t('reapply')}
        </Link>
        <Link href={card.status === 'expired' && chat ? chat : job} className={secondary}>
          {card.status === 'expired' && chat ? t('chatHistory') : t('viewJob')}
        </Link>
      </div>
    );
  }
  return (
    <button
      type="button"
      disabled
      className={buttonStyles({ className: 'self-start max-md:w-full' })}
    >
      {t('cannotReapply')}
    </button>
  );
}

// 지원 한 건 또는 받은 제안 한 건 (12). 끝난 지원은 배경을 한 단계 옅게 해서 진행 중과 구분한다.
export function ApplicationCard({ card, onWithdrawn, onDeclined }: Props) {
  const t = useTranslations('myApplications');
  const locale = useLocale();
  const isEnded = card.kind === 'application' && ENDED_STATUSES.includes(card.status);
  const subtitle = [
    card.orgName,
    card.managerName ? t('manager', { name: card.managerName }) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Card as="article" className={cn('flex flex-col gap-4 p-5 md:p-6', isEnded && 'bg-neutral-50')}>
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="text-base font-semibold text-neutral-900 md:text-lg">{card.jobTitle}</h2>
          <p className="text-sm text-neutral-600">
            {subtitle} ·{' '}
            {card.kind === 'offer' ? (
              t('meta.offer', { date: formatMonthDay(card.offeredOn, locale) })
            ) : (
              <ApplicationMeta card={card} />
            )}
          </p>
        </div>
        <ApplicationStatusBadge status={card.kind === 'offer' ? 'offer' : card.status} />
      </header>

      {card.kind === 'application' && IN_PROGRESS_STATUSES.includes(card.status) && (
        <ApplicationProgress status={card.status as 'applied' | 'reviewing' | 'selected'} />
      )}

      {card.kind === 'application' ? (
        <>
          <ApplicationNote card={card} />
          <ApplicationActions card={card} onWithdrawn={onWithdrawn} />
        </>
      ) : (
        <>
          {card.message && <p className="text-sm text-neutral-600">“{card.message}”</p>}
          <OfferActions card={card} onDeclined={onDeclined} />
        </>
      )}
    </Card>
  );
}

function OfferActions({
  card,
  onDeclined,
}: {
  card: Extract<MyApplicationCard, { kind: 'offer' }>;
  onDeclined: Props['onDeclined'];
}) {
  const t = useTranslations('myApplications.actions');
  return (
    <div className="flex flex-wrap gap-2">
      <Link
        href={`/jobs/${card.jobId}/apply?offer=${card.id}`}
        className={buttonStyles({ variant: 'primary', className: 'flex-1 md:flex-none' })}
      >
        <Label long={t('acceptOffer')} short={t('acceptOfferShort')} />
      </Link>
      {card.conversationId && (
        <Link
          href={`/messages/${card.conversationId}`}
          className={buttonStyles({ className: 'hidden md:inline-flex' })}
        >
          {t('askByChat')}
        </Link>
      )}
      <DeclineOfferButton offerId={card.id} onDeclined={onDeclined} />
    </div>
  );
}
