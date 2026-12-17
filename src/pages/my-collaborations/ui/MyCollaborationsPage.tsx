import { BadgeCheck } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import {
  canWriteReview,
  creatorTodos,
  type Collaboration,
  type CollaborationStage,
} from '@/entities/collaboration';
import { listCreatorCollaborations } from '@/entities/collaboration/server';
import { toSocialHandle } from '@/entities/creator';
import { getViewer } from '@/entities/viewer';
import { WriteReviewButton } from '@/features/write-review';
import { REVIEWS_ENABLED } from '@/shared/config/features';
import { Link, redirect, type Locale } from '@/shared/i18n';
import { loginHref } from '@/shared/lib';
import {
  Avatar,
  Badge,
  buttonStyles,
  Card,
  EmptyState,
  LinkTabs,
  PageContainer,
} from '@/shared/ui';

const TABS = ['active', 'ended'] as const;
type Tab = (typeof TABS)[number];

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function parseTab(value: string | string[] | undefined): Tab {
  const raw = Array.isArray(value) ? value[0] : value;
  return TABS.find((tab) => tab === raw) ?? 'active';
}

function tabHref(tab: Tab) {
  return tab === 'active' ? '/me/collaborations' : `/me/collaborations?tab=${tab}`;
}

const STAGE_TONE: Record<CollaborationStage, 'neutral' | 'accent' | 'success'> = {
  agreement: 'neutral',
  warmup: 'neutral',
  review: 'accent',
  active: 'success',
  ended: 'neutral',
};

// 16 내 협업: 협업 중이거나 협업했던 브랜드 목록. 진행 중 / 종료 탭, 브랜드별로 묶고, 해야 할 일은 맨 위에 모아 보여준다.
// 쿠키·params·searchParams 를 읽으므로 호출하는 쪽의 <Suspense> 안에서 쓴다.
export async function MyCollaborationsPage({ params, searchParams }: Props) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  setRequestLocale(locale as Locale);
  const typedLocale = locale as Locale;

  const viewer = await getViewer();
  if (!viewer) redirect({ href: loginHref('/me/collaborations'), locale: typedLocale });
  if (viewer?.role !== 'creator') redirect({ href: '/', locale: typedLocale });
  if (!viewer) return null;

  const [t, tStage, tForm, all] = await Promise.all([
    getTranslations('myCollabs.list'),
    getTranslations('collabs.stage'),
    getTranslations('collabs.form'),
    listCreatorCollaborations({
      id: viewer.id,
      handle: viewer.profileHref?.split('/').pop() ?? '',
    }),
  ]);
  const tab = parseTab(query.tab);
  const isEnded = (item: Collaboration) => item.stage === 'ended';
  const counts: Record<Tab, number> = {
    active: all.filter((item) => !isEnded(item)).length,
    ended: all.filter(isEnded).length,
  };
  const visible = all.filter((item) => (tab === 'ended' ? isEnded(item) : !isEnded(item)));
  const todos = all.flatMap((item) => creatorTodos(item));

  // 브랜드별로 묶는다 (처음 나온 순서)
  const groups = [...new Map(visible.map((item) => [item.org.id, item.org])).values()].map(
    (org) => ({
      org,
      items: visible.filter((item) => item.org.id === org.id),
    }),
  );

  const formatDay = new Intl.DateTimeFormat(locale, {
    month: 'numeric',
    day: 'numeric',
    timeZone: 'UTC',
  });
  const day = (date: string) => formatDay.format(new Date(`${date}T00:00:00Z`));

  return (
    <PageContainer size="medium" className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
      <LinkTabs
        variant="pill"
        label={t('tabs.label')}
        activeHref={tabHref(tab)}
        items={TABS.map((value) => ({
          href: tabHref(value),
          label: t(`tabs.${value}`),
          count: counts[value],
        }))}
      />

      {tab === 'active' && todos.length > 0 && (
        <Card
          as="section"
          aria-labelledby="todo-title"
          className="flex flex-col gap-3 border-neutral-900 p-5"
        >
          <h2 id="todo-title" className="text-base font-semibold text-neutral-900">
            {t('todo.title')} <span className="tabular-nums">{todos.length}</span>
          </h2>
          <ul className="flex flex-col divide-y divide-neutral-200">
            {todos.map((todo) => {
              const item = all.find((collab) => collab.id === todo.collaborationId);
              return (
                <li
                  key={`${todo.collaborationId}-${todo.stepId ?? todo.kind}`}
                  className="py-3 first:pt-0 last:pb-0"
                >
                  <Link
                    href={`/me/collaborations/${todo.collaborationId}`}
                    className="flex items-center justify-between gap-3 text-sm text-neutral-900 hover:underline"
                  >
                    <span>
                      {item?.org.name} ·{' '}
                      {todo.kind === 'agreement'
                        ? t('todo.agreement', { job: todo.title })
                        : todo.kind === 'agreementChange'
                          ? t('todo.agreementChange', { job: todo.title })
                          : todo.title}
                    </span>
                    <Badge tone={todo.status === 'revision' ? 'warning' : 'neutral'}>
                      {t(`todo.status.${todo.status}`)}
                    </Badge>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {groups.length === 0 ? (
        <EmptyState title={t(`empty.${tab}`)} />
      ) : (
        groups.map(({ org, items }) => (
          <Card
            key={org.id}
            as="section"
            aria-label={org.name}
            className="flex flex-col gap-4 p-5 md:p-6"
          >
            <div className="flex items-center gap-4">
              <Avatar name={org.name} shape="square" size="lg" />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="flex flex-wrap items-center gap-2 text-base font-semibold text-neutral-900">
                  {org.name}
                  {org.isVerified ? (
                    <span className="inline-flex items-center gap-1 text-sm font-normal text-neutral-600">
                      <BadgeCheck aria-hidden size={14} strokeWidth={1.5} />
                      {t('verified')}
                    </span>
                  ) : (
                    <span className="text-sm font-normal text-neutral-500">{t('unverified')}</span>
                  )}
                </p>
                <p className="text-sm text-neutral-600">
                  {org.industry} ·{' '}
                  {new Intl.DisplayNames(locale, { type: 'region' }).of(org.country) ?? org.country}
                </p>
              </div>
              <Link href={`/brands/${org.slug}`} className={buttonStyles({ size: 'sm' })}>
                {t('brandPage')}
              </Link>
            </div>
            <ul className="flex flex-col divide-y divide-neutral-200 border-t border-neutral-200">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-3 py-4 md:flex-row md:items-center md:justify-between"
                >
                  <div className="flex min-w-0 flex-col gap-1">
                    <p className="text-base font-semibold text-neutral-900">{item.jobTitle}</p>
                    <p className="text-sm text-neutral-600">
                      {tForm(item.form)} ·{' '}
                      {item.startedOn
                        ? t('startedOn', { date: day(item.startedOn) })
                        : t('notStarted')}{' '}
                      ·{' '}
                      {item.form === 'single' ? (
                        t('noAccount')
                      ) : item.accountLink ? (
                        <a
                          href={item.accountLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline underline-offset-2"
                        >
                          {toSocialHandle(item.accountLink)}
                        </a>
                      ) : (
                        t('accountNotYet')
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={STAGE_TONE[item.stage]}>{tStage(item.stage)}</Badge>
                    <Link
                      href={`/me/collaborations/${item.id}`}
                      className={buttonStyles({ size: 'sm', variant: 'primary' })}
                    >
                      {t('detail')}
                    </Link>
                    {item.conversationId && (
                      <Link
                        href={`/messages/${item.conversationId}`}
                        className={buttonStyles({ size: 'sm' })}
                      >
                        {t('chat')}
                      </Link>
                    )}
                    {REVIEWS_ENABLED && canWriteReview(item) && (
                      <WriteReviewButton
                        collaborationId={item.id}
                        side="creator"
                        targetName={org.name}
                        size="sm"
                      />
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        ))
      )}
      <p className="rounded-control border border-dashed border-neutral-300 px-4 py-3 text-sm text-neutral-600">
        {t('note')}
      </p>
    </PageContainer>
  );
}
