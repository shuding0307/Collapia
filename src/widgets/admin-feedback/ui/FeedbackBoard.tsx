'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import {
  FEEDBACK_KINDS,
  FEEDBACK_STATUSES,
  parseFeedbackTab,
  type AdminFeedback,
  type FeedbackKind,
  type FeedbackStatus,
} from '@/entities/admin';
import type { FeedbackUpdateResult } from '@/features/handle-feedback';
import { usePathname, useRouter } from '@/shared/i18n';
import { cn, useMediaQuery } from '@/shared/lib';
import { Badge, ButtonTabs, EmptyState, ListDetail, Select } from '@/shared/ui';

import { FeedbackDetail } from './FeedbackDetail';

interface Props {
  initialFeedback: AdminFeedback[];
}

const GRID = 'md:grid md:grid-cols-[0.8fr_1.6fr_0.9fr_1.2fr_0.6fr] md:items-center md:gap-4';

// A7 의견함: 상태 탭(새 의견 · 확인 중 · 반영 예정 · 반영 완료 · 닫음), 종류 필터, 의견 목록, 상세와 처리.
export function FeedbackBoard({ initialFeedback }: Props) {
  const t = useTranslations('adminFeedback');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const tab = parseFeedbackTab(searchParams?.get('tab'));
  const [items, setItems] = useState(initialFeedback);
  const [openId, setOpenId] = useState<string | null>(null);
  const [kind, setKind] = useState<FeedbackKind | ''>('');

  const counts = Object.fromEntries(
    FEEDBACK_STATUSES.map((status) => [
      status,
      items.filter((item) => item.status === status).length,
    ]),
  ) as Record<FeedbackStatus, number>;
  const visible = items
    .filter((item) => item.status === tab)
    .filter((item) => (kind ? item.kind === kind : true))
    .sort((a, b) => b.createdOn.localeCompare(a.createdOn));
  const selected =
    visible.find((item) => item.id === openId) ?? (isDesktop ? (visible[0] ?? null) : null);

  const dateFormat = new Intl.DateTimeFormat(locale, {
    month: '2-digit',
    day: '2-digit',
    timeZone: 'UTC',
  });

  function selectTab(next: FeedbackStatus) {
    router.replace(next === 'new' ? pathname : `${pathname}?tab=${next}`, { scroll: false });
    setOpenId(null);
  }

  function applyResult(id: string, result: FeedbackUpdateResult) {
    setItems((current) =>
      current.map((item) => {
        if (item.id !== id) return item;
        if (result.kind === 'status') return { ...item, status: result.status };
        if (result.kind === 'note') return { ...item, internalNote: result.note };
        // 실제 의견은 답변이 하나라 같은 id 의 답변을 바꾼다 (목업은 쌓인다)
        return {
          ...item,
          replies: [...item.replies.filter((reply) => reply.id !== result.reply.id), result.reply],
        };
      }),
    );
  }

  const detail = selected && (
    <FeedbackDetail
      key={`${selected.id}-${selected.status}`}
      feedback={selected}
      onUpdated={(result) => applyResult(selected.id, result)}
    />
  );

  return (
    <div className="flex flex-col gap-5">
      <ButtonTabs
        label={t('tabsLabel')}
        value={tab}
        onChange={selectTab}
        items={FEEDBACK_STATUSES.map((status) => ({
          value: status,
          label: t(`tabs.${status}`),
          count: counts[status],
        }))}
      />
      <div className="md:w-56">
        <Select
          aria-label={t('kindFilter.label')}
          value={kind}
          onChange={(event) => setKind(event.target.value as FeedbackKind | '')}
        >
          <option value="">{t('kindFilter.all')}</option>
          {FEEDBACK_KINDS.map((value) => (
            <option key={value} value={value}>
              {t(`kinds.${value}`)}
            </option>
          ))}
        </Select>
      </div>
      <ListDetail
        isDesktop={isDesktop}
        detail={detail ?? null}
        onClose={() => setOpenId(null)}
        asideLabel={t('detail.label')}
        panelTitle={selected ? t(`kinds.${selected.kind}`) : ''}
        closeLabel={t('detail.close')}
        list={
          <section
            aria-label={t('listLabel')}
            className="rounded-card border border-neutral-200 bg-neutral-0"
          >
            {visible.length === 0 ? (
              <EmptyState title={t('empty')} />
            ) : (
              <>
                <div
                  aria-hidden
                  className={cn(
                    'hidden border-b border-neutral-200 px-5 py-3 text-xs text-neutral-500',
                    GRID,
                  )}
                >
                  <span>{t('columns.kind')}</span>
                  <span>{t('columns.body')}</span>
                  <span>{t('columns.sender')}</span>
                  <span>{t('columns.page')}</span>
                  <span>{t('columns.date')}</span>
                </div>
                <ul>
                  {visible.map((item) => (
                    <li key={item.id} className="border-b border-neutral-200 last:border-b-0">
                      <button
                        type="button"
                        aria-current={selected?.id === item.id ? 'true' : undefined}
                        onClick={() => setOpenId(item.id)}
                        className={cn(
                          'flex w-full flex-col gap-1.5 px-5 py-4 text-left text-sm transition-colors hover:bg-neutral-50 aria-[current=true]:bg-neutral-100',
                          GRID,
                        )}
                      >
                        <span>
                          <Badge>{t(`kinds.${item.kind}`)}</Badge>
                        </span>
                        <span className="line-clamp-2 text-neutral-900">{item.body}</span>
                        <span className="text-neutral-900">{item.sender.name}</span>
                        <span className="truncate font-mono text-xs text-neutral-600">
                          {item.pageUrl}
                        </span>
                        <span className="text-neutral-600 tabular-nums">
                          {dateFormat.format(new Date(item.createdOn))}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        }
      />
    </div>
  );
}
