'use client';

import { ExternalLink } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

import {
  AgreementTermsView,
  approvedCount,
  canStartActivity,
  canWriteReview,
  type Collaboration,
  type CollaborationStep,
  type StepStatus,
} from '@/entities/collaboration';
import {
  EndCollaborationButton,
  StartActivityButton,
  StepReviewActions,
} from '@/features/manage-collaboration';
import { TeamNotes } from '@/features/manage-team-notes';
import { AgreementChangeSection } from '@/features/change-agreement-terms';
import { AGREEMENT_CHANGE_ENABLED } from '@/shared/config/features';
import { ReportButton } from '@/features/report-content';
import { StartChatButton } from '@/features/start-chat-with-creator';
import { WriteReviewButton } from '@/features/write-review';
import { REVIEWS_ENABLED } from '@/shared/config/features';
import { Link, useLanguageLabel } from '@/shared/i18n';
import { cn } from '@/shared/lib';
import { Avatar, Badge, Button, buttonStyles, Dialog } from '@/shared/ui';

import { StageBadge } from './StageBadge';

interface Props {
  collaboration: Collaboration;
  onStepChanged: (stepId: string, status: StepStatus, reason?: string) => void;
  onStarted: () => void;
  onEnded: () => void;
  onReviewed: () => void;
  onNoteAdded: (note: Collaboration['notes'][number]) => void;
  onNoteDeleted: (noteId: string) => void;
  onAgreementChange: (next: Collaboration['agreement']) => void;
}

const STAGE_SEGMENTS: Record<Collaboration['stage'], number> = {
  agreement: 1,
  warmup: 2,
  review: 3,
  active: 4,
  ended: 4,
};

function StepCard({
  step,
  collaborationId,
  onStepChanged,
}: {
  step: CollaborationStep;
  collaborationId: string;
  onStepChanged: Props['onStepChanged'];
}) {
  const t = useTranslations('collabs.detail');
  const tStatus = useTranslations('collabs.step.status');
  const tRequires = useTranslations('collabs.step.requires');
  const locale = useLocale();
  const formatDay = (date: string) =>
    new Intl.DateTimeFormat(locale, { month: 'numeric', day: 'numeric', timeZone: 'UTC' }).format(
      new Date(`${date}T00:00:00Z`),
    );

  return (
    <li
      className={cn(
        'flex flex-col gap-3 rounded-card border p-4',
        step.status === 'submitted' ? 'border-neutral-900' : 'border-neutral-200',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-semibold text-neutral-900">{step.title}</p>
        <Badge
          tone={
            step.status === 'approved'
              ? 'success'
              : step.status === 'revision'
                ? 'warning'
                : 'neutral'
          }
        >
          {tStatus(step.status)}
        </Badge>
      </div>
      <p className="text-sm text-neutral-600">{step.description}</p>
      <p className="text-xs text-neutral-500">
        {t('requires')}: {step.requires.map((item) => tRequires(item)).join(' · ')}
        {step.submission
          ? ` · ${t('submittedOn', { date: formatDay(step.submission.submittedOn) })}`
          : ''}
      </p>
      {step.submission && (
        <div className="flex flex-col gap-2 rounded-control bg-neutral-50 p-3">
          {step.submission.link && (
            <a
              href={step.submission.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm text-neutral-900 underline underline-offset-2"
            >
              {step.submission.link.replace(/^https?:\/\/(www\.)?/, '')}
              <ExternalLink aria-hidden size={14} strokeWidth={1.5} />
            </a>
          )}
          {step.submission.photoCount > 0 && (
            <ul
              className="flex gap-2"
              aria-label={t('photos', { count: step.submission.photoCount })}
            >
              {Array.from({ length: step.submission.photoCount }, (_, index) => {
                const url = step.submission?.photoUrls?.[index];
                return url ? (
                  <li key={index}>
                    <a href={url} target="_blank" rel="noopener noreferrer">
                      {/* 비공개 버킷의 10분짜리 서명 URL 이라 이미지 최적화를 거치지 않는다 */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={t('photoAlt', { index: index + 1 })}
                        className="size-14 rounded-md border border-neutral-200 object-cover"
                      />
                    </a>
                  </li>
                ) : (
                  <li
                    key={index}
                    className="flex size-14 items-center justify-center rounded-md border border-dashed border-neutral-300 text-xs text-neutral-500"
                  >
                    {t('photo')}
                  </li>
                );
              })}
            </ul>
          )}
          {step.submission.note && (
            <p className="text-sm text-neutral-900">{step.submission.note}</p>
          )}
        </div>
      )}
      {step.status === 'revision' && step.revisionReason && (
        <p className="text-sm text-warning">
          {t('revisionReason', { reason: step.revisionReason })}
        </p>
      )}
      {step.status === 'submitted' && (
        <StepReviewActions
          collaborationId={collaborationId}
          stepId={step.id}
          onApproved={() => onStepChanged(step.id, 'approved')}
          onRevisionRequested={(reason) => onStepChanged(step.id, 'revision', reason)}
        />
      )}
    </li>
  );
}

// 협업 상세 패널: 기본 정보, 진행 바, 장기는 체크리스트(활동 계정 등록 + 웜업 단계)와 승인/보완 요청, 활동 시작, 채팅·후기·협업 종료, 팀 메모.
export function CollaborationDetail({
  collaboration,
  onStepChanged,
  onStarted,
  onEnded,
  onReviewed,
  onNoteAdded,
  onNoteDeleted,
  onAgreementChange,
}: Props) {
  const t = useTranslations('collabs.detail');
  const tForm = useTranslations('collabs.form');
  const locale = useLocale();
  const languageLabel = useLanguageLabel();
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });
  const isLong = collaboration.form === 'long';
  const segments = isLong
    ? (['agreement', 'warmup', 'review', 'active'] as const)
    : (['agreement', 'active', 'ended'] as const);
  const reached = isLong
    ? STAGE_SEGMENTS[collaboration.stage]
    : collaboration.stage === 'agreement'
      ? 1
      : collaboration.stage === 'ended'
        ? 3
        : 2;
  const isPendingAgreement = collaboration.agreement.status === 'pending';
  const formatDay = (date: string) =>
    new Intl.DateTimeFormat(locale, { month: 'numeric', day: 'numeric', timeZone: 'UTC' }).format(
      new Date(`${date}T00:00:00Z`),
    );
  const { creator } = collaboration;
  const [isTermsOpen, setIsTermsOpen] = useState(false);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <Avatar name={creator.name} size="lg" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-base font-semibold text-neutral-900">{creator.name}</p>
          <p className="text-sm text-neutral-600">
            {regionNames.of(creator.country) ?? creator.country} ·{' '}
            {creator.languages.map((code) => languageLabel(code)).join(', ')} ·{' '}
            <Link href={`/creators/${creator.handle}`} className="underline underline-offset-2">
              {t('profile')}
            </Link>
          </p>
        </div>
        <StageBadge stage={collaboration.stage} />
      </div>

      <p className="text-sm text-neutral-600">
        {collaboration.jobTitle} ·{' '}
        <span className="font-semibold text-neutral-900">{tForm(collaboration.form)}</span> ·{' '}
        {t('selectedOn', { date: formatDay(collaboration.selectedOn) })}
      </p>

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
              {t(`progress.${segment}`)}
            </span>
          </li>
        ))}
      </ol>

      <section className="flex flex-col gap-3 rounded-card border border-neutral-200 p-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-neutral-900">{t('agreement.title')}</h3>
          <Badge tone={collaboration.agreement.status === 'accepted' ? 'success' : 'neutral'}>
            {t(`agreement.status.${collaboration.agreement.status}`)}
          </Badge>
        </div>
        <p className="text-sm text-neutral-600">
          {collaboration.agreement.status === 'pending' && collaboration.agreement.expiresOn
            ? t('agreement.waiting', { date: formatDay(collaboration.agreement.expiresOn) })
            : collaboration.agreement.respondedOn
              ? t('agreement.respondedOn', { date: formatDay(collaboration.agreement.respondedOn) })
              : null}
          {collaboration.endedReason ? ` ${t(`endedReason.${collaboration.endedReason}`)}` : ''}
        </p>
        <Dialog
          isOpen={isTermsOpen}
          onClose={() => setIsTermsOpen(false)}
          title={t('agreement.dialogTitle')}
          closeLabel={t('close')}
        >
          <AgreementTermsView agreement={collaboration.agreement} />
        </Dialog>
        <Button size="sm" className="self-start" onClick={() => setIsTermsOpen(true)}>
          {t('agreement.view')}
        </Button>
      </section>

      {AGREEMENT_CHANGE_ENABLED && (
        <AgreementChangeSection
          collaborationId={collaboration.id}
          stage={collaboration.stage}
          agreement={collaboration.agreement}
          side="brand"
          onAgreementChange={onAgreementChange}
        />
      )}

      {isLong && !isPendingAgreement && (
        <section className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-neutral-900">
            {t('checklist')}{' '}
            <span className="font-normal text-neutral-500 tabular-nums">
              {t('approvedCount', {
                approved: approvedCount(collaboration),
                total: collaboration.steps.length,
              })}
            </span>
          </h3>
          <ul className="flex flex-col gap-3">
            {collaboration.steps.map((step) => (
              <StepCard
                key={step.id}
                step={step}
                collaborationId={collaboration.id}
                onStepChanged={onStepChanged}
              />
            ))}
          </ul>
          <StartActivityButton
            collaborationId={collaboration.id}
            enabled={canStartActivity(collaboration)}
            stepStatuses={collaboration.steps.map((step) => step.status)}
            onDone={onStarted}
          />
          <p className="text-xs text-neutral-500">{t('startHint')}</p>
        </section>
      )}

      <div className="flex flex-wrap gap-2">
        <StartChatButton
          collaborationId={collaboration.id}
          creatorName={creator.name}
          conversationId={collaboration.conversationId}
        />
        {!REVIEWS_ENABLED ? null : collaboration.reviewed ? (
          <p className="flex items-center text-sm text-neutral-600">{t('reviewed')}</p>
        ) : canWriteReview(collaboration) ? (
          <WriteReviewButton
            collaborationId={collaboration.id}
            side="brand"
            targetName={creator.name}
            onSubmitted={onReviewed}
          />
        ) : (
          <button
            type="button"
            disabled
            className={buttonStyles({ className: 'text-neutral-400' })}
          >
            {t('reviewDisabled')}
          </button>
        )}
        <ReportButton
          target={{ type: 'collaboration', id: collaboration.id }}
          className={buttonStyles({ variant: 'ghost' })}
        >
          {t('report')}
        </ReportButton>
        <EndCollaborationButton
          collaborationId={collaboration.id}
          enabled={collaboration.stage === 'active'}
          stage={collaboration.stage}
          onDone={onEnded}
        />
      </div>

      <section className="flex flex-col gap-3 border-t border-neutral-200 pt-5">
        <h3 className="text-sm font-semibold text-neutral-900">{t('notes')}</h3>
        <TeamNotes
          applicationId={collaboration.applicationId}
          notes={collaboration.notes}
          onAdded={onNoteAdded}
          onDeleted={onNoteDeleted}
        />
      </section>
    </div>
  );
}
