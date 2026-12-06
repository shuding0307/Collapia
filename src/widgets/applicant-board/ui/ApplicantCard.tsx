'use client';

import { Play } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useTransition } from 'react';

import { isRejectionUndoable, type Applicant, type ApplicantStatus } from '@/entities/applicant';
import { changeApplicationStatus } from '@/features/change-application-status';
import { Link } from '@/shared/i18n';
import { cn } from '@/shared/lib';
import { Avatar, Badge, Button, buttonStyles, Tag } from '@/shared/ui';

interface Props {
  applicant: Applicant;
  /** 카드를 누르면 상세 패널을 연다. reject 는 "불합격" 버튼으로 열었을 때 */
  onOpen: (applicant: Applicant, intent?: 'reject') => void;
  onStatusChanged: (applicant: Applicant, status: ApplicantStatus) => void;
  isFull: boolean;
  readOnly: boolean;
  /** 목록 보기의 한 줄 모양 */
  variant: 'card' | 'row';
  /** 브랜드 신원정보가 등록돼 있는지 · 선정 전 관문 (신원정보가 없으면 입력 창이 먼저 뜬다) */
  identityRegistered: boolean;
  requestSelect: (proceed: () => void) => void;
}

// 지원자 카드: 사진·이름·재지원, 국가·언어·얼굴 노출, 필수 조건, 샘플, 다음 단계 버튼. 선정 전에는 채팅 버튼이 없다 (선정하면 14 크리에이터 관리에서 채팅).
export function ApplicantCard({
  applicant,
  onOpen,
  onStatusChanged,
  isFull,
  readOnly,
  variant,
  identityRegistered,
  requestSelect,
}: Props) {
  const t = useTranslations('applicants.card');
  const tStatus = useTranslations('application.status');
  const tFace = useTranslations('creator.face');
  const locale = useLocale();
  const [isPending, startTransition] = useTransition();
  const languageNames = new Intl.DisplayNames(locale, { type: 'language' });
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });
  const { creator } = applicant;
  const formatDay = (date: string) =>
    new Intl.DateTimeFormat(locale, { month: 'numeric', day: 'numeric', timeZone: 'UTC' }).format(
      new Date(`${date}T00:00:00Z`),
    );
  const meta = [
    regionNames.of(creator.country) ?? creator.country,
    creator.languages.map((code) => languageNames.of(code) ?? code).join(', '),
    tFace(creator.faceVisibility),
  ].join(' · ');
  const failed = applicant.requirements.failed;

  function change(next: ApplicantStatus, from: ApplicantStatus = applicant.status) {
    const run = (registered: boolean) =>
      startTransition(async () => {
        const result = await changeApplicationStatus(applicant.id, from, next, null, registered);
        if (result.ok) onStatusChanged(applicant, next);
      });
    if (next === 'selected') requestSelect(() => run(true));
    else run(identityRegistered);
  }

  const canReopen =
    applicant.status === 'rejected' &&
    applicant.rejection !== null &&
    isRejectionUndoable(applicant.rejection.at);

  const actions = readOnly ? null : (
    <div className="flex flex-wrap gap-2">
      {applicant.status === 'applied' && (
        <Button size="sm" disabled={isPending} onClick={() => change('reviewing')}>
          {t('startReview')}
        </Button>
      )}
      {applicant.status === 'reviewing' && (
        <>
          <Button
            size="sm"
            variant="primary"
            disabled={isPending || isFull}
            title={isFull ? t('fullHint') : undefined}
            onClick={() => change('selected')}
          >
            {tStatus('selected')}
          </Button>
          <Button size="sm" onClick={() => onOpen(applicant, 'reject')}>
            {tStatus('rejected')}
          </Button>
        </>
      )}
      {applicant.status === 'selected' && (
        <Link href="/studio/creators" className={buttonStyles({ size: 'sm' })}>
          {t('toManagement')}
        </Link>
      )}
      {canReopen && (
        <Button size="sm" disabled={isPending} onClick={() => change('reviewing', 'rejected')}>
          {t('reopen')}
        </Button>
      )}
    </div>
  );

  if (variant === 'row') {
    return (
      <div className="flex items-center gap-3 rounded-card border border-neutral-200 bg-neutral-0 p-4">
        <button
          type="button"
          onClick={() => onOpen(applicant)}
          className="flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Avatar name={creator.name} />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-neutral-900">
              {creator.name}
              {applicant.reapplied && <Badge>{t('reapplied')}</Badge>}
            </span>
            <span className="truncate text-sm text-neutral-600">
              {meta} · {applicant.samples.length > 0 ? t('sampleSubmitted') : t('sampleMissing')}
            </span>
          </span>
        </button>
        <Badge tone={applicant.status === 'selected' ? 'success' : 'neutral'}>
          {tStatus(applicant.status)}
        </Badge>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-card border border-neutral-200 bg-neutral-0 p-4',
        isPending && 'opacity-70',
      )}
    >
      <button
        type="button"
        onClick={() => onOpen(applicant)}
        className="flex flex-col gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <span className="flex items-center gap-3">
          <Avatar name={creator.name} />
          <span className="flex-1 truncate text-sm font-semibold text-neutral-900">
            {creator.name}
          </span>
          {applicant.reapplied && <Badge>{t('reapplied')}</Badge>}
        </span>
        <span className="text-sm text-neutral-600">{meta}</span>
        {applicant.status === 'selected' && applicant.selectedOn && (
          <span className="text-sm text-neutral-600">
            {t('selectedOn', { date: formatDay(applicant.selectedOn) })}
          </span>
        )}
        {applicant.status === 'rejected' && (
          <span className="text-sm text-neutral-600">
            {failed.length > 0
              ? t('failed', { items: failed.map((item) => t(`failedItem.${item}`)).join(', ') })
              : t('rejectedPlain')}
          </span>
        )}
        {applicant.status !== 'rejected' && (
          <span className="flex flex-wrap gap-1.5">
            <Tag className={failed.length > 0 ? 'text-warning' : undefined}>
              {failed.length > 0
                ? t('failed', { items: failed.map((item) => t(`failedItem.${item}`)).join(', ') })
                : t('requirementsMet')}
            </Tag>
          </span>
        )}
        {applicant.status !== 'rejected' &&
          (applicant.samples.length > 0 && !readOnly ? (
            <span className="flex h-16 items-center justify-center gap-1.5 rounded-control border border-dashed border-neutral-300 bg-neutral-50 text-sm text-neutral-600">
              <Play aria-hidden size={16} strokeWidth={1.5} />
              {t('samplePlay')}
            </span>
          ) : (
            <Tag>{applicant.samples.length > 0 ? t('sampleSubmitted') : t('sampleMissing')}</Tag>
          ))}
      </button>
      {actions}
    </div>
  );
}
