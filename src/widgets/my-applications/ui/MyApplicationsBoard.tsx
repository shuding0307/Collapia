'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import {
  countByTab,
  matchesTab,
  MY_APPLICATION_TABS,
  type MyApplicationCard,
  type MyApplicationTab,
} from '@/entities/application';
import { APPLICATION_RULES_NOTICE_ENABLED } from '@/shared/config/features';
import { Link } from '@/shared/i18n';
import { buttonStyles, EmptyState, InfoDisclosure, LinkTabs } from '@/shared/ui';

import { ApplicationCard } from './ApplicationCard';

interface Props {
  initialCards: MyApplicationCard[];
  tab: MyApplicationTab;
}

const RULE_KEYS = ['sampleRejected', 'sampleClosed', 'rolling', 'reapply'] as const;

function tabHref(tab: MyApplicationTab) {
  return tab === 'all' ? '/me/applications' : `/me/applications?tab=${tab}`;
}

const TODAY = '2026-12-05';

// 지원 목록과 상태 탭. 지원 취소·제안 거절은 서버 액션이 끝나면 이 화면의 목록에서 바로 바뀐다.
export function MyApplicationsBoard({ initialCards, tab }: Props) {
  const t = useTranslations('myApplications');
  const [cards, setCards] = useState(initialCards);
  // 서버가 새 목록을 보내면 (지원 직후, 새로고침) 그 목록으로 다시 맞춘다
  const [syncedCards, setSyncedCards] = useState(initialCards);
  if (syncedCards !== initialCards) {
    setSyncedCards(initialCards);
    setCards(initialCards);
  }
  const counts = countByTab(cards);
  const visible = cards.filter((card) => matchesTab(card, tab));

  function handleWithdrawn(applicationId: string) {
    setCards((prev) =>
      prev.map((card) =>
        card.kind === 'application' && card.id === applicationId
          ? { ...card, status: 'withdrawn', endedOn: TODAY }
          : card,
      ),
    );
  }

  function handleDeclined(offerId: string) {
    setCards((prev) => prev.filter((card) => !(card.kind === 'offer' && card.id === offerId)));
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between md:gap-6">
        <LinkTabs
          variant="pill"
          label={t('tabs.label')}
          activeHref={tabHref(tab)}
          items={MY_APPLICATION_TABS.map((value) => ({
            href: tabHref(value),
            label: t(`tabs.${value}`),
            count: counts[value],
          }))}
        />
        {APPLICATION_RULES_NOTICE_ENABLED && (
          <InfoDisclosure
            label={t('rules.label')}
            title={t('rules.title')}
            trigger="hover"
            className="md:w-72 md:shrink-0"
          >
            <ul className="flex flex-col gap-1">
              {RULE_KEYS.map((key) => (
                <li key={key}>{t(`rules.items.${key}`)}</li>
              ))}
            </ul>
          </InfoDisclosure>
        )}
      </div>

      {visible.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {visible.map((card) => (
            <li key={`${card.kind}-${card.id}`}>
              <ApplicationCard
                card={card}
                onWithdrawn={handleWithdrawn}
                onDeclined={handleDeclined}
              />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title={t(`empty.${tab}`)}
          action={
            tab === 'all' || tab === 'active' ? (
              <Link href="/jobs" className={buttonStyles({ size: 'sm' })}>
                {t('empty.browse')}
              </Link>
            ) : undefined
          }
        />
      )}
    </div>
  );
}
