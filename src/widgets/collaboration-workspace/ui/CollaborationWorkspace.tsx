'use client';

import { BadgeCheck, ExternalLink } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

import {
  approvedCount,
  canWriteReview,
  collaborationToday,
  deriveStage,
  type Collaboration,
  type CollaborationStage,
  type CollaborationStep,
} from '@/entities/collaboration';
import { toSocialHandle } from '@/entities/creator';
import { AgreementChangeSection } from '@/features/change-agreement-terms';
import { AGREEMENT_CHANGE_ENABLED } from '@/shared/config/features';
import { ReportButton } from '@/features/report-content';
import { AgreementCard } from '@/features/respond-to-agreement';
import {
  ActivityAccountsForm,
  StepSubmitForm,
  type WarmupSubmission,
} from '@/features/submit-warmup-step';
import { WriteReviewButton } from '@/features/write-review';
import { REVIEWS_ENABLED } from '@/shared/config/features';
import { Link } from '@/shared/i18n';
import { cn } from '@/shared/lib';
import { Avatar, Badge, buttonStyles, Card, Notice } from '@/shared/ui';

interface Props {
  initial: Collaboration;
}

function formatDay(date: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    month: 'numeric',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));
}

// 활동 계정 등록 중 계정 링크만 받는 단계 (공고 플랫폼마다 자동으로 생기는 것)
function isGroupedAccountStep(step: CollaborationStep) {
  return step.kind === 'account' && step.requires.length === 1 && step.requires[0] === 'link';
}

// 15 협업 상세 · 웜업 진행 (크리에이터용): 진행 바, 처음에는 조건 확인(동의 / 거절), 장기는 활동 계정 등록 + 웜업 단계 제출, 오른쪽에 진행 안내·채팅·브랜드 페이지·후기.
// 제출·동의하면 이 화면의 단계가 바로 바뀐다 (목업: 새로고침하면 처음으로).
export function CollaborationWorkspace({ initial }: Props) {
  const t = useTranslations('myCollabs.detail');
  const tStage = useTranslations('myCollabs.detail.progress');
  const tStep = useTranslations('collabs.step.status');
  const tRequires = useTranslations('collabs.step.requires');
  const tForm = useTranslations('collabs.form');
  const locale = useLocale();
  const [collaboration, setCollaboration] = useState(initial);
  const { org } = collaboration;
  const isLong = collaboration.form === 'long';
  const isPendingAgreement = collaboration.agreement.status === 'pending';
  const isClosedByAgreement =
    collaboration.agreement.status === 'declined' || collaboration.agreement.status === 'expired';

  // 활동 계정 등록 단계(계정 링크만 받는 것)는 한 카드에 플랫폼별 칸으로 모아 낸다 (2026-12-18). 나머지는 단계마다 카드.
  const accountSteps = collaboration.steps.filter(isGroupedAccountStep);
  const otherSteps = collaboration.steps.filter((step) => !isGroupedAccountStep(step));

  const segments = isLong
    ? (['agreement', 'warmup', 'review', 'active'] as const)
    : (['agreement', 'active', 'ended'] as const);
  const order: CollaborationStage[] = isLong
    ? ['agreement', 'warmup', 'review', 'active']
    : ['agreement', 'active', 'ended'];
  const reached = Math.max(1, order.indexOf(collaboration.stage) + 1 || order.length);
  const revisionCount = collaboration.steps.filter((step) => step.status === 'revision').length;

  function handleAccepted(stage: CollaborationStage) {
    setCollaboration((current) => ({
      ...current,
      stage,
      agreement: {
        ...current.agreement,
        status: 'accepted',
        respondedOn: collaborationToday(current.id),
      },
    }));
  }

  function handleDeclined() {
    setCollaboration((current) => ({
      ...current,
      stage: 'ended',
      endedOn: collaborationToday(current.id),
      endedReason: 'agreement_declined',
      agreement: {
        ...current.agreement,
        status: 'declined',
        respondedOn: collaborationToday(current.id),
      },
    }));
  }

  function handleSubmitted(step: CollaborationStep, input: WarmupSubmission, submittedOn: string) {
    setCollaboration((current) => {
      const steps = current.steps.map((item) =>
        item.id === step.id
          ? {
              ...item,
              status: 'submitted' as const,
              revisionReason: null,
              submission: {
                link: input.link.trim() || null,
                photoCount: input.photos.length,
                note: input.note.trim() || null,
                submittedOn,
              },
            }
          : item,
      );
      const next = { ...current, steps };
      const accountLink =
        step.kind === 'account' ? input.link.trim() || current.accountLink : current.accountLink;
      return { ...next, accountLink, stage: deriveStage(next) };
    });
  }

  const summary = isPendingAgreement
    ? t('summary.agreement')
    : isLong
      ? t('summary.long', {
          stage: tStage(collaboration.stage),
          approved: approvedCount(collaboration),
          total: collaboration.steps.length,
          revisions: revisionCount,
        })
      : t('summary.single', { stage: tStage(collaboration.stage) });

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-w-0 flex-col gap-6">
        <Card as="section" className="flex flex-col gap-5 p-5 md:p-6">
          <div className="flex items-start gap-4">
            <Avatar name={org.name} shape="square" size="lg" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="flex flex-wrap items-center gap-x-2 text-sm text-neutral-600">
                {org.name}
                {org.isVerified && (
                  <span className="inline-flex items-center gap-1 text-neutral-900">
                    <BadgeCheck aria-hidden size={14} strokeWidth={1.5} />
                    {t('verified')}
                  </span>
                )}
                {collaboration.managerName && (
                  <span>· {t('manager', { name: collaboration.managerName })}</span>
                )}
              </p>
              <h1 className="text-xl font-semibold text-neutral-900">{collaboration.jobTitle}</h1>
            </div>
            <Badge>{t('formBadge', { form: tForm(collaboration.form) })}</Badge>
          </div>
          <ol
            className="grid gap-2"
            style={{ gridTemplateColumns: `repeat(${segments.length}, minmax(0, 1fr))` }}
          >
            {segments.map((segment, index) => (
              <li key={segment} className="flex flex-col gap-1.5">
                <span
                  aria-hidden
                  className={cn(
                    'h-1 rounded-full',
                    index < reached ? 'bg-neutral-900' : 'bg-neutral-200',
                  )}
                />
                <span
                  className={cn(
                    'text-xs',
                    index < reached ? 'font-medium text-neutral-900' : 'text-neutral-500',
                  )}
                >
                  {tStage(segment)}
                </span>
              </li>
            ))}
          </ol>
          <p className="text-sm text-neutral-600">{summary}</p>
        </Card>

        {isPendingAgreement && (
          <AgreementCard
            collaborationId={collaboration.id}
            agreement={collaboration.agreement}
            onAccepted={handleAccepted}
            onDeclined={handleDeclined}
          />
        )}

        {AGREEMENT_CHANGE_ENABLED && !isPendingAgreement && !isClosedByAgreement && (
          <AgreementChangeSection
            collaborationId={collaboration.id}
            stage={collaboration.stage}
            agreement={collaboration.agreement}
            side="creator"
            onAgreementChange={(agreement) =>
              setCollaboration((current) => ({ ...current, agreement }))
            }
          />
        )}

        {isClosedByAgreement && (
          <Notice tone="warning">
            {collaboration.endedReason
              ? t(`endedReason.${collaboration.endedReason}`)
              : t('endedReason.agreement_declined')}
          </Notice>
        )}

        {!isPendingAgreement && !isClosedByAgreement && isLong && (
          <section className="flex flex-col gap-4" aria-labelledby="steps-title">
            <h2 id="steps-title" className="text-lg font-semibold text-neutral-900">
              {t('steps')}
            </h2>
            {collaboration.stage === 'review' && <Notice>{t('waitingReview')}</Notice>}
            {collaboration.stage === 'active' && (
              <Notice>
                {t('activeStarted', {
                  date: collaboration.startedOn ? formatDay(collaboration.startedOn, locale) : '',
                })}
              </Notice>
            )}
            <ul className="flex flex-col gap-4">
              {accountSteps.length > 0 && (
                <li className="flex flex-col gap-3 rounded-card border border-neutral-200 bg-neutral-0 p-5">
                  <h3 className="text-base font-semibold text-neutral-900">{t('accountsTitle')}</h3>
                  <p className="text-sm text-neutral-600">{t('accountsHint')}</p>
                  <ActivityAccountsForm
                    collaborationId={collaboration.id}
                    steps={accountSteps}
                    agreementStatus="accepted"
                    statusLabel={(status) => tStep(status)}
                    onSubmitted={handleSubmitted}
                  />
                </li>
              )}
              {otherSteps.map((step) => {
                const canSubmit = step.status === 'todo' || step.status === 'revision';
                return (
                  <li
                    key={step.id}
                    className={cn(
                      'flex flex-col gap-3 rounded-card border bg-neutral-0 p-5',
                      step.status === 'revision' ? 'border-neutral-900' : 'border-neutral-200',
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-base font-semibold text-neutral-900">{step.title}</h3>
                      <Badge
                        tone={
                          step.status === 'approved'
                            ? 'success'
                            : step.status === 'revision'
                              ? 'warning'
                              : 'neutral'
                        }
                      >
                        {tStep(step.status)}
                      </Badge>
                    </div>
                    <p className="text-sm text-neutral-600">
                      {t('companyNote')} {step.description}
                    </p>
                    <p className="text-xs text-neutral-500">
                      {t('requires')}: {step.requires.map((item) => tRequires(item)).join(' · ')}
                    </p>
                    {step.status === 'revision' && step.revisionReason && (
                      <p className="rounded-control border-l-4 border-neutral-900 bg-neutral-100 px-3 py-2 text-sm text-neutral-900">
                        <span className="font-semibold">{t('revisionTitle')}</span>{' '}
                        {step.revisionReason}
                      </p>
                    )}
                    {!canSubmit && step.submission?.link && (
                      <a
                        href={step.submission.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-fit items-center gap-1 text-sm text-neutral-900 underline underline-offset-2"
                      >
                        {toSocialHandle(step.submission.link)}
                        <ExternalLink aria-hidden size={14} strokeWidth={1.5} />
                      </a>
                    )}
                    {canSubmit && (
                      <StepSubmitForm
                        collaborationId={collaboration.id}
                        step={step}
                        isResubmit={step.status === 'revision'}
                        agreementStatus="accepted"
                        onSubmitted={(input, submittedOn) =>
                          handleSubmitted(step, input, submittedOn)
                        }
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {!isPendingAgreement && !isClosedByAgreement && !isLong && (
          <Notice>{t('singleNote')}</Notice>
        )}
      </div>

      <aside className="flex flex-col gap-3">
        <Card className="flex flex-col gap-2 p-5">
          <h2 className="text-base font-semibold text-neutral-900">{t('guide.title')}</h2>
          <p className="text-sm leading-relaxed text-neutral-600">
            {t(`guide.${collaboration.stage}`)}
          </p>
        </Card>
        {collaboration.conversationId ? (
          <Link
            href={`/messages/${collaboration.conversationId}`}
            className={buttonStyles({ variant: 'primary', isFullWidth: true })}
          >
            {t('openChat')}
          </Link>
        ) : (
          <p className="rounded-control border border-dashed border-neutral-300 px-4 py-3 text-sm text-neutral-600">
            {t('chatWaiting')}
          </p>
        )}
        <Link href={`/brands/${org.slug}`} className={buttonStyles({ isFullWidth: true })}>
          {t('brandPage')}
        </Link>
        {!REVIEWS_ENABLED ? null : collaboration.reviewed ? (
          <p className="text-sm text-neutral-600">{t('reviewed')}</p>
        ) : canWriteReview(collaboration) ? (
          <WriteReviewButton
            collaborationId={collaboration.id}
            side="creator"
            targetName={org.name}
            className="w-full"
            onSubmitted={() => setCollaboration((current) => ({ ...current, reviewed: true }))}
          />
        ) : (
          <button
            type="button"
            disabled
            className={buttonStyles({ isFullWidth: true, className: 'text-neutral-400' })}
          >
            {t('review')}
          </button>
        )}
        {REVIEWS_ENABLED && <p className="text-xs text-neutral-500">{t('reviewHint')}</p>}
        <ReportButton
          target={{ type: 'collaboration', id: collaboration.id }}
          className={buttonStyles({ variant: 'ghost', isFullWidth: true })}
        >
          {t('report')}
        </ReportButton>
      </aside>
    </div>
  );
}
