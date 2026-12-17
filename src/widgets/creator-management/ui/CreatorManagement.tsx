'use client';

import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';

import {
  approvedCount,
  collaborationToday,
  COLLABORATION_TABS,
  deriveStage,
  stageOfTab,
  type Collaboration,
  type CollaborationForm,
  type CollaborationTab,
  type StepStatus,
} from '@/entities/collaboration';
import { toSocialHandle } from '@/entities/creator';
import { StartChatButton } from '@/features/start-chat-with-creator';
import { usePathname, useRouter } from '@/shared/i18n';
import { cn } from '@/shared/lib';
import { Avatar, Button, buttonStyles, EmptyState, Select, SidePanel } from '@/shared/ui';

import { CollaborationDetail } from './CollaborationDetail';
import { StageBadge } from './StageBadge';

interface Props {
  initial: Collaboration[];
  /** 처음부터 상세 패널을 열 협업 (알림 링크 /studio/creators/[id]) */
  initialOpenId?: string;
}

interface Filters {
  tab: CollaborationTab;
  brand: string | null;
  job: string | null;
  form: CollaborationForm | null;
}

function parseFilters(params: URLSearchParams): Filters {
  const tab = COLLABORATION_TABS.find((value) => value === params.get('tab')) ?? 'all';
  const form = params.get('form');
  return {
    tab,
    brand: params.get('brand'),
    job: params.get('job'),
    form: form === 'long' || form === 'single' ? form : null,
  };
}

function serialize(filters: Filters) {
  const params = new URLSearchParams();
  if (filters.tab !== 'all') params.set('tab', filters.tab);
  if (filters.brand) params.set('brand', filters.brand);
  if (filters.job) params.set('job', filters.job);
  if (filters.form) params.set('form', filters.form);
  return params.toString();
}

// 14 크리에이터 관리: 선정한 크리에이터를 탭(전체·웜업 중·확인 대기·활동 중·종료)·필터(브랜드·공고·형태)로 보고, 상세 패널에서 웜업을 확인하고 활동을 시작한다.
// 처리하면 목록이 바로 바뀐다 (목업: 새로고침하면 처음으로). 모바일은 표 대신 카드 목록이다.
export function CreatorManagement({ initial, initialOpenId }: Props) {
  const t = useTranslations('collabs');
  const tForm = useTranslations('collabs.form');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = useMemo(
    () => parseFilters(new URLSearchParams(searchParams?.toString())),
    [searchParams],
  );
  const [items, setItems] = useState(initial);
  const [openId, setOpenId] = useState<string | null>(
    initial.some((item) => item.id === initialOpenId) ? (initialOpenId ?? null) : null,
  );

  const apply = useCallback(
    (next: Filters) => {
      const query = serialize(next);
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [router, pathname],
  );

  const brands = useMemo(
    () => [...new Map(items.map((item) => [item.org.id, item.org.name]))],
    [items],
  );
  const jobs = useMemo(
    () => [...new Map(items.map((item) => [item.jobId, item.jobTitle]))],
    [items],
  );

  // 탭 개수는 브랜드·공고·형태 필터를 적용한 결과로 센다.
  const scoped = items.filter(
    (item) =>
      (!filters.brand || item.org.id === filters.brand) &&
      (!filters.job || item.jobId === filters.job) &&
      (!filters.form || item.form === filters.form),
  );
  const counts = Object.fromEntries(
    COLLABORATION_TABS.map((tab) => {
      const stage = stageOfTab(tab);
      return [tab, scoped.filter((item) => !stage || item.stage === stage).length];
    }),
  ) as Record<CollaborationTab, number>;
  const stage = stageOfTab(filters.tab);
  const visible = scoped.filter((item) => !stage || item.stage === stage);
  const open = items.find((item) => item.id === openId) ?? null;

  function update(id: string, patch: (item: Collaboration) => Collaboration) {
    setItems((current) => current.map((item) => (item.id === id ? patch(item) : item)));
  }

  function handleStepChanged(
    collaboration: Collaboration,
    stepId: string,
    status: StepStatus,
    reason?: string,
  ) {
    update(collaboration.id, (item) => {
      const steps = item.steps.map((step) =>
        step.id === stepId
          ? { ...step, status, revisionReason: status === 'revision' ? (reason ?? null) : null }
          : step,
      );
      const next = { ...item, steps };
      return { ...next, stage: deriveStage(next) };
    });
  }

  const formatDay = (date: string) =>
    new Intl.DateTimeFormat(locale, { month: 'numeric', day: 'numeric', timeZone: 'UTC' }).format(
      new Date(`${date}T00:00:00Z`),
    );

  function account(item: Collaboration) {
    if (item.form === 'single') return '-';
    if (!item.accountLink) return t('table.noAccount');
    return (
      <a
        href={item.accountLink}
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-2"
      >
        {toSocialHandle(item.accountLink)}
      </a>
    );
  }

  const progress = (item: Collaboration) =>
    item.form === 'single'
      ? '-'
      : t('table.progressValue', { approved: approvedCount(item), total: item.steps.length });

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div role="group" aria-label={t('tabs.label')} className="flex gap-2 overflow-x-auto">
          {COLLABORATION_TABS.map((tab) => {
            const isActive = filters.tab === tab;
            return (
              <button
                key={tab}
                type="button"
                aria-pressed={isActive}
                onClick={() => apply({ ...filters, tab })}
                className={cn(
                  buttonStyles({ size: 'sm', variant: isActive ? 'primary' : 'secondary' }),
                  'shrink-0 rounded-full',
                )}
              >
                {t(`tabs.${tab}`)} <span className="tabular-nums">{counts[tab]}</span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-col gap-2 md:flex-row">
          {brands.length > 1 && (
            <Select
              aria-label={t('filter.brand')}
              value={filters.brand ?? ''}
              className="md:w-40"
              onChange={(event) => apply({ ...filters, brand: event.target.value || null })}
            >
              <option value="">{t('filter.allBrands')}</option>
              {brands.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </Select>
          )}
          <Select
            aria-label={t('filter.job')}
            value={filters.job ?? ''}
            className="md:w-52"
            onChange={(event) => apply({ ...filters, job: event.target.value || null })}
          >
            <option value="">{t('filter.allJobs')}</option>
            {jobs.map(([id, title]) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </Select>
          <Select
            aria-label={t('filter.form')}
            value={filters.form ?? ''}
            className="md:w-40"
            onChange={(event) =>
              apply({ ...filters, form: (event.target.value as CollaborationForm) || null })
            }
          >
            <option value="">{t('filter.allForms')}</option>
            <option value="long">{tForm('long')}</option>
            <option value="single">{tForm('single')}</option>
          </Select>
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState title={t(`empty.${filters.tab}`)} />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-card border border-neutral-200 bg-neutral-0 md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-neutral-200 text-neutral-500">
                <tr>
                  {(
                    ['creator', 'job', 'form', 'stage', 'progress', 'account', 'start'] as const
                  ).map((column) => (
                    <th key={column} scope="col" className="px-4 py-3 font-medium">
                      {t(`table.${column}`)}
                    </th>
                  ))}
                  <th scope="col" className="px-4 py-3">
                    <span className="sr-only">{t('table.actions')}</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {visible.map((item) => (
                  <tr key={item.id} className={cn(openId === item.id && 'bg-neutral-50')}>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-2 font-semibold text-neutral-900">
                        <Avatar name={item.creator.name} size="sm" />
                        {item.creator.name}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-neutral-900">{item.jobTitle}</td>
                    <td className="px-4 py-3 text-neutral-600">{tForm(item.form)}</td>
                    <td className="px-4 py-3">
                      <StageBadge stage={item.stage} />
                    </td>
                    <td className="px-4 py-3 text-neutral-600 tabular-nums">{progress(item)}</td>
                    <td className="px-4 py-3 text-neutral-600">{account(item)}</td>
                    <td className="px-4 py-3 text-neutral-600 tabular-nums">
                      {item.startedOn ? formatDay(item.startedOn) : '-'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <StartChatButton
                          size="sm"
                          collaborationId={item.id}
                          creatorName={item.creator.name}
                          conversationId={item.conversationId}
                        />
                        <Button size="sm" onClick={() => setOpenId(item.id)}>
                          {t('table.detail')}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="flex flex-col gap-3 md:hidden">
            {visible.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-3 rounded-card border border-neutral-200 bg-neutral-0 p-4"
              >
                <div className="flex items-center gap-3">
                  <Avatar name={item.creator.name} />
                  <span className="flex-1 text-sm font-semibold text-neutral-900">
                    {item.creator.name}
                  </span>
                  <StageBadge stage={item.stage} />
                </div>
                <p className="text-sm text-neutral-900">{item.jobTitle}</p>
                <p className="text-sm text-neutral-600">
                  {tForm(item.form)}
                  {item.form === 'long' ? ` · ${progress(item)}` : ''}
                  {item.startedOn
                    ? ` · ${t('table.startedOn', { date: formatDay(item.startedOn) })}`
                    : ''}
                </p>
                {item.form === 'long' && (
                  <p className="text-sm text-neutral-600">{account(item)}</p>
                )}
                <div className="flex gap-2">
                  <StartChatButton
                    size="sm"
                    collaborationId={item.id}
                    creatorName={item.creator.name}
                    conversationId={item.conversationId}
                  />
                  <Button size="sm" onClick={() => setOpenId(item.id)}>
                    {t('table.detail')}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="text-xs text-neutral-500">{t('note')}</p>

      <SidePanel
        isOpen={open !== null}
        onClose={() => setOpenId(null)}
        title={open?.creator.name ?? ''}
        closeLabel={t('detail.close')}
      >
        {open && (
          <CollaborationDetail
            collaboration={open}
            onStepChanged={(stepId, status, reason) =>
              handleStepChanged(open, stepId, status, reason)
            }
            onStarted={() =>
              update(open.id, (item) => ({
                ...item,
                stage: 'active',
                startedOn: collaborationToday(item.id),
              }))
            }
            onEnded={() =>
              update(open.id, (item) => ({
                ...item,
                stage: 'ended',
                endedOn: collaborationToday(item.id),
                reviewWindowOpen: true,
              }))
            }
            onReviewed={() => update(open.id, (item) => ({ ...item, reviewed: true }))}
            onAgreementChange={(agreement) => update(open.id, (item) => ({ ...item, agreement }))}
            onNoteAdded={(note) =>
              update(open.id, (item) => ({ ...item, notes: [...item.notes, note] }))
            }
            onNoteDeleted={(noteId) =>
              update(open.id, (item) => ({
                ...item,
                notes: item.notes.filter((note) => note.id !== noteId),
              }))
            }
          />
        )}
      </SidePanel>
    </div>
  );
}
