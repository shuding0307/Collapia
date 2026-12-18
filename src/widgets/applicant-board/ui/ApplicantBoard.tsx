'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

import {
  APPLICANT_STATUSES,
  matchesApplicantFilters,
  type Applicant,
  type ApplicantStatus,
  type SentFeedback,
  type TeamNote,
} from '@/entities/applicant';
import type { StatusChange } from '@/features/change-application-status';
import { ApplicantToolbar, useApplicantFilters } from '@/features/filter-applicants';
import { useBrandIdentityGate } from '@/features/register-brand-identity';
import { Link } from '@/shared/i18n';
import { cn } from '@/shared/lib';
import { buttonStyles, EmptyState, Notice, SidePanel } from '@/shared/ui';

import { ApplicantCard } from './ApplicantCard';
import { ApplicantDetail } from './ApplicantDetail';

interface Props {
  jobId: string;
  headcount: number;
  /** 마감일 ("YYYY-MM-DD"), 상시모집은 null */
  deadline: string | null;
  initialApplicants: Applicant[];
  /** 관리자 보기: 상태·의견·메모를 바꿀 수 없다 */
  readOnly?: boolean;
  /** 이 공고의 브랜드와 신원정보 등록 여부 (선정에 필요) */
  org: { slug: string; name: string; hasIdentity: boolean };
}

// 13 지원자 보드: 4열 보드(PC 기본)와 목록(모바일 기본), 필터, 카드 → 상세 패널. 상태를 바꾸면 크리에이터의 지원 현황과 채팅에 바로 반영돼요 (목업: 새로고침하면 처음으로).
export function ApplicantBoard({
  jobId,
  headcount,
  deadline,
  initialApplicants,
  readOnly = false,
  org,
}: Props) {
  const t = useTranslations('applicants');
  const locale = useLocale();
  const tStatus = useTranslations('application.status');
  const { filters } = useApplicantFilters();
  const [applicants, setApplicants] = useState(initialApplicants);
  // 서버가 새 지원자 목록을 보내면 (새 지원, 새로고침) 그 목록으로 다시 맞춘다
  const [syncedApplicants, setSyncedApplicants] = useState(initialApplicants);
  if (syncedApplicants !== initialApplicants) {
    setSyncedApplicants(initialApplicants);
    setApplicants(initialApplicants);
  }
  const [openId, setOpenId] = useState<string | null>(null);
  const [rejectIntent, setRejectIntent] = useState(false);
  const gate = useBrandIdentityGate({
    orgSlug: org.slug,
    orgName: org.name,
    initialRegistered: org.hasIdentity,
  });

  const selectedCount = applicants.filter((item) => item.status === 'selected').length;
  const isFull = selectedCount >= headcount;
  const open = applicants.find((item) => item.id === openId) ?? null;

  // 상태 칩 개수는 상태 필터를 뺀 나머지 필터를 적용한 결과로 센다.
  const matched = useMemo(
    () => applicants.filter((item) => matchesApplicantFilters(item, filters)),
    [applicants, filters],
  );
  const counts = useMemo(() => {
    const result = { all: matched.length } as Record<ApplicantStatus | 'all', number>;
    for (const status of APPLICANT_STATUSES) {
      result[status] = matched.filter((item) => item.status === status).length;
    }
    return result;
  }, [matched]);

  function update(id: string, patch: (item: Applicant) => Applicant) {
    setApplicants((current) => current.map((item) => (item.id === id ? patch(item) : item)));
  }

  function handleStatusChanged(
    applicant: Applicant,
    status: ApplicantStatus,
    change: StatusChange,
  ) {
    update(applicant.id, (item) => ({
      ...item,
      status,
      selectedOn: status === 'selected' ? change.changedAt.slice(0, 10) : item.selectedOn,
      rejection:
        status === 'rejected'
          ? {
              code: change.rejection?.code ?? null,
              note: change.rejection?.note ?? null,
              at: change.changedAt,
              canReopen: true,
            }
          : null,
    }));
    setRejectIntent(false);
  }

  function handleOpen(applicant: Applicant, intent?: 'reject') {
    setRejectIntent(intent === 'reject');
    setOpenId(applicant.id);
  }

  const view = filters.view;
  const listItems = matched.filter((item) => !filters.status || item.status === filters.status);

  const boardClass = view === null ? 'hidden md:grid' : view === 'board' ? 'grid' : 'hidden';
  const listClass = view === null ? 'md:hidden' : view === 'list' ? 'flex' : 'hidden';

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-neutral-600 tabular-nums">
        {t('summary', { headcount, selected: selectedCount })} ·{' '}
        {deadline
          ? t('deadline', {
              date: new Intl.DateTimeFormat(locale, {
                month: 'numeric',
                day: 'numeric',
                timeZone: 'UTC',
              }).format(new Date(`${deadline.slice(0, 10)}T00:00:00Z`)),
            })
          : t('rolling')}
      </p>
      {readOnly && <Notice>{t('readOnlyNotice')}</Notice>}
      {isFull && !readOnly && (
        <Notice>
          {t('fullNotice', { count: headcount })}{' '}
          <Link href={`/jobs/${jobId}`} className="underline underline-offset-2">
            {t('viewJob')}
          </Link>
        </Notice>
      )}
      <ApplicantToolbar counts={counts} matchedCount={matched.length} />

      {applicants.length === 0 ? (
        <EmptyState title={t('empty.title')} description={t('empty.description')} />
      ) : (
        <>
          <div
            className={cn(
              'items-start gap-4 md:grid-cols-4',
              boardClass,
              view === 'board' && 'overflow-x-auto md:overflow-visible',
            )}
          >
            {APPLICANT_STATUSES.map((status) => {
              const items = matched.filter((item) => item.status === status);
              return (
                <section
                  key={status}
                  aria-label={tStatus(status)}
                  className="flex min-w-72 flex-col gap-3 rounded-card bg-neutral-100 p-3 md:min-w-0"
                >
                  <h2 className="flex items-center justify-between px-1 text-sm font-semibold text-neutral-900">
                    {tStatus(status)}
                    <span className="text-neutral-500 tabular-nums">{items.length}</span>
                  </h2>
                  {items.map((applicant) => (
                    <ApplicantCard
                      key={applicant.id}
                      applicant={applicant}
                      variant="card"
                      isFull={isFull}
                      readOnly={readOnly}
                      onOpen={handleOpen}
                      onStatusChanged={handleStatusChanged}
                      identityRegistered={gate.isRegistered}
                      requestSelect={gate.requestSelect}
                    />
                  ))}
                  {items.length === 0 && (
                    <p className="px-1 py-4 text-sm text-neutral-500">{t('columnEmpty')}</p>
                  )}
                </section>
              );
            })}
          </div>

          <div className={cn('flex-col gap-3', listClass)}>
            {listItems.length > 0 ? (
              listItems.map((applicant) => (
                <ApplicantCard
                  key={applicant.id}
                  applicant={applicant}
                  variant="row"
                  isFull={isFull}
                  readOnly={readOnly}
                  onOpen={handleOpen}
                  onStatusChanged={handleStatusChanged}
                  identityRegistered={gate.isRegistered}
                  requestSelect={gate.requestSelect}
                />
              ))
            ) : (
              <EmptyState
                title={t('noMatch.title')}
                action={
                  <Link
                    href={`/studio/jobs/${jobId}/applicants`}
                    className={buttonStyles({ size: 'sm' })}
                  >
                    {t('noMatch.reset')}
                  </Link>
                }
              />
            )}
          </div>
        </>
      )}

      <SidePanel
        isOpen={open !== null}
        onClose={() => setOpenId(null)}
        title={open?.creator.name ?? ''}
        closeLabel={t('detail.close')}
      >
        {open && (
          <ApplicantDetail
            applicant={open}
            rejectIntent={rejectIntent}
            isFull={isFull}
            readOnly={readOnly}
            identityRegistered={gate.isRegistered}
            requestSelect={gate.requestSelect}
            onStatusChanged={handleStatusChanged}
            onFeedbackSent={(applicant: Applicant, feedback: SentFeedback) =>
              update(applicant.id, (item) => ({
                ...item,
                feedbacks: [...item.feedbacks, feedback],
              }))
            }
            onNoteAdded={(applicant: Applicant, note: TeamNote) =>
              update(applicant.id, (item) => ({ ...item, notes: [...item.notes, note] }))
            }
            onNoteDeleted={(applicant: Applicant, noteId: string) =>
              update(applicant.id, (item) => ({
                ...item,
                notes: item.notes.filter((note) => note.id !== noteId),
              }))
            }
          />
        )}
      </SidePanel>
      {gate.dialog}
    </div>
  );
}
