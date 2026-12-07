'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import {
  matchesVerificationTab,
  parseVerificationTab,
  VERIFICATION_TABS,
  type VerificationRequest,
  type VerificationStatus,
  type VerificationTab,
} from '@/entities/admin';
import type { ReviewResult } from '@/features/review-verification';
import { usePathname, useRouter } from '@/shared/i18n';
import { cn, useMediaQuery } from '@/shared/lib';
import { Badge, ButtonTabs, EmptyState, ListDetail, type BadgeTone } from '@/shared/ui';

import { VerificationDetail } from './VerificationDetail';

interface Props {
  initialRequests: VerificationRequest[];
}

const STATUS_TONE: Record<VerificationStatus, BadgeTone> = {
  pending: 'neutral',
  info_requested: 'warning',
  auto_approved: 'warning',
  approved: 'success',
  rejected: 'danger',
  revoked: 'danger',
};

const GRID = 'md:grid md:grid-cols-[1.4fr_0.7fr_1fr_1.4fr_0.7fr_0.9fr] md:items-center md:gap-4';

// A2 인증 요청: 상태 탭, 신청 목록, 처리 패널. PC 는 목록 옆에 패널이 항상 보이고, 모바일은 신청서를 누르면 전체 화면 패널이 열린다.
export function VerificationBoard({ initialRequests }: Props) {
  const t = useTranslations('adminVerify');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const tab = parseVerificationTab(searchParams?.get('tab'));
  const [requests, setRequests] = useState(initialRequests);
  const [openId, setOpenId] = useState<string | null>(null);

  const visible = requests.filter((item) => matchesVerificationTab(item.status, tab));
  const counts = Object.fromEntries(
    VERIFICATION_TABS.map((value) => [
      value,
      requests.filter((item) => matchesVerificationTab(item.status, value)).length,
    ]),
  ) as Record<VerificationTab, number>;
  // PC 는 아무것도 안 골랐거나 고른 신청서가 이 탭에 없으면 맨 위 신청서를 보여준다.
  const selected =
    visible.find((item) => item.id === openId) ?? (isDesktop ? (visible[0] ?? null) : null);

  const dateFormat = new Intl.DateTimeFormat(locale, {
    month: '2-digit',
    day: '2-digit',
    timeZone: 'UTC',
  });

  function selectTab(next: VerificationTab) {
    router.replace(next === 'pending' ? pathname : `${pathname}?tab=${next}`, { scroll: false });
    setOpenId(null);
  }

  function applyResult(id: string, result: ReviewResult) {
    setRequests((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, status: result.status, decidedOn: result.decidedOn, message: result.message }
          : item,
      ),
    );
  }

  const detail = selected && (
    <VerificationDetail
      key={`${selected.id}-${selected.status}`}
      request={selected}
      onReviewed={(result) => applyResult(selected.id, result)}
    />
  );

  return (
    <div className="flex flex-col gap-5">
      <ButtonTabs
        label={t('tabsLabel')}
        value={tab}
        onChange={selectTab}
        items={VERIFICATION_TABS.map((value) => ({
          value,
          label: t(`tabs.${value}`),
          count: value === 'all' ? undefined : counts[value],
        }))}
      />
      <ListDetail
        isDesktop={isDesktop}
        detail={detail ?? null}
        onClose={() => setOpenId(null)}
        asideLabel={t('detail.label')}
        panelTitle={
          selected
            ? t('detail.title', {
                name: selected.applicantName,
                type: t(`types.${selected.applicantType}`),
              })
            : ''
        }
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
                  <span>{t('columns.applicant')}</span>
                  <span>{t('columns.type')}</span>
                  <span>{t('columns.brand')}</span>
                  <span>{t('columns.methods')}</span>
                  <span>{t('columns.requestedOn')}</span>
                  <span>{t('columns.status')}</span>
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
                        <span className="flex flex-col">
                          <span className="font-medium text-neutral-900">{item.applicantName}</span>
                          <span className="text-neutral-500">
                            {item.applicantOrg ?? t('individual')}
                          </span>
                        </span>
                        <span className="text-neutral-900">{t(`types.${item.applicantType}`)}</span>
                        <span className="text-neutral-900">{item.brandName}</span>
                        <span className="flex flex-col text-neutral-900">
                          {item.methods.map((method) => (
                            <span key={method}>
                              {t(`methods.${method}`)}
                              {method === 'domainEmail' && item.isEmailCodeVerified && (
                                <span className="ml-1 text-success">{t('emailChecked')}</span>
                              )}
                            </span>
                          ))}
                        </span>
                        <span className="text-neutral-600 tabular-nums">
                          {dateFormat.format(new Date(item.requestedOn))}
                        </span>
                        <span>
                          <Badge tone={STATUS_TONE[item.status]}>
                            {t(`statuses.${item.status}`)}
                          </Badge>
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
