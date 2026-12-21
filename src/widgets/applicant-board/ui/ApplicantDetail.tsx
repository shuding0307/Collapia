'use client';

import { ExternalLink } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useTransition } from 'react';

import { ApplicationStatusBadge } from '@/entities/application';
import { CreatorPanelHeader } from '@/entities/creator';
import {
  isApplicantStatus,
  type Applicant,
  type ApplicantStatus,
  type SentFeedback,
  type TeamNote,
} from '@/entities/applicant';
import {
  canChangeStatus,
  changeApplicationStatus,
  StatusChangeForm,
  type StatusChange,
} from '@/features/change-application-status';
import { TeamNotes } from '@/features/manage-team-notes';
import { FeedbackForm } from '@/features/send-application-feedback';
import { Link } from '@/shared/i18n';
import { getDriveFileId } from '@/shared/lib';
import { Badge, Button, buttonStyles, PanelSection } from '@/shared/ui';

import { ApplicantAnswers } from './ApplicantAnswers';
import type { SelectBlock } from './selectBlock';

interface Props {
  applicant: Applicant;
  /** 상태 바꾸기 폼을 처음부터 "불합격"으로 열지 */
  rejectIntent: boolean;
  /** 선정 인원이 다 찼으면 선정을 막는다 */
  selectBlock: SelectBlock;
  readOnly: boolean;
  onStatusChanged: (applicant: Applicant, status: ApplicantStatus, change: StatusChange) => void;
  onFeedbackSent: (applicant: Applicant, feedback: SentFeedback) => void;
  onNoteAdded: (applicant: Applicant, note: TeamNote) => void;
  onNoteDeleted: (applicant: Applicant, noteId: string) => void;
}

// 지원서 상세 패널: 프로필 요약, 필수 조건, 비공개 샘플(드라이브 플레이어), 포트폴리오, 추가 질문 답변, 상태 바꾸기, 의견 보내기, 팀 메모 (spec/applications.md 13).
export function ApplicantDetail({
  applicant,
  rejectIntent,
  selectBlock,
  readOnly,
  onStatusChanged,
  onFeedbackSent,
  onNoteAdded,
  onNoteDeleted,
}: Props) {
  const t = useTranslations('applicants.detail');
  const tFace = useTranslations('creator.face');
  const tReject = useTranslations('chat.status.reason');
  const [isPending, startTransition] = useTransition();
  const { creator } = applicant;
  const failed = applicant.requirements.failed;
  const canFeedback = applicant.status === 'applied' || applicant.status === 'reviewing';
  const canReopen = applicant.status === 'rejected' && applicant.rejection?.canReopen === true;

  return (
    <div className="flex flex-col gap-5">
      <CreatorPanelHeader
        creator={creator}
        meta={tFace(creator.faceVisibility)}
        trailing={<ApplicationStatusBadge status={applicant.status} />}
      />
      <Link
        href={`/creators/${creator.handle}`}
        className={buttonStyles({ size: 'sm', className: 'self-start' })}
      >
        {t('viewProfile')}
      </Link>

      <PanelSection title={t('requirements.title')}>
        {failed.length === 0 ? (
          <Badge tone="success" className="w-fit">
            {t('requirements.met')}
          </Badge>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {failed.map((item) => (
              <li key={item}>
                <Badge tone="warning">{t(`requirements.failed.${item}`)}</Badge>
              </li>
            ))}
          </ul>
        )}
      </PanelSection>

      {!readOnly && (
        <PanelSection title={t('samples.title')}>
          {applicant.samples.length === 0 ? (
            <p className="text-sm text-neutral-600">{t('samples.none')}</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {applicant.samples.map((sample) => {
                const fileId = getDriveFileId(sample.url);
                return (
                  <li key={sample.url} className="flex flex-col gap-2">
                    {sample.afterFeedback && (
                      <Badge tone="accent" className="w-fit">
                        {t('samples.afterFeedback')}
                      </Badge>
                    )}
                    {fileId && (
                      <iframe
                        title={t('samples.player')}
                        src={`https://drive.google.com/file/d/${fileId}/preview`}
                        loading="lazy"
                        allow="autoplay"
                        className="aspect-video w-full rounded-control border border-neutral-200"
                      />
                    )}
                    <a
                      href={sample.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm text-neutral-600 underline underline-offset-2 hover:text-neutral-900"
                    >
                      {t('samples.open')}
                      <ExternalLink aria-hidden size={14} strokeWidth={1.5} />
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="text-xs text-neutral-500">{t('samples.note')}</p>
        </PanelSection>
      )}

      {applicant.portfolio.length > 0 && (
        <PanelSection title={t('portfolio')}>
          <ul className="flex flex-col gap-1.5">
            {applicant.portfolio.map((item) => (
              <li key={item.id}>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-neutral-900 underline underline-offset-2"
                >
                  {item.title}
                  <ExternalLink aria-hidden size={14} strokeWidth={1.5} />
                </a>
              </li>
            ))}
          </ul>
        </PanelSection>
      )}

      {applicant.answers.length > 0 && (
        <PanelSection title={t('answers')}>
          <ApplicantAnswers
            key={applicant.id}
            applicationId={applicant.id}
            answers={applicant.answers}
          />
        </PanelSection>
      )}

      <PanelSection title={t('status.title')}>
        {applicant.status === 'rejected' &&
          (applicant.rejection?.code || applicant.rejection?.note) && (
            <p className="text-sm text-neutral-600">
              {[
                applicant.rejection.code ? tReject(applicant.rejection.code as 'other') : null,
                applicant.rejection.note,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
        {readOnly && <p className="text-sm text-neutral-600">{t('readOnly')}</p>}
        {!readOnly && canChangeStatus(applicant.status) && applicant.status !== 'rejected' && (
          <StatusChangeForm
            key={`${applicant.id}-${applicant.status}-${rejectIntent}`}
            applicationId={applicant.id}
            creatorName={creator.name}
            current={applicant.status}
            initialNext={rejectIntent ? 'rejected' : undefined}
            excluded={selectBlock ? ['selected'] : []}
            onCancel={() => {}}
            onChanged={(next, change) => {
              if (isApplicantStatus(next)) onStatusChanged(applicant, next, change);
            }}
          />
        )}
        {!readOnly &&
          applicant.status === 'rejected' &&
          (canReopen ? (
            <Button
              size="sm"
              disabled={isPending}
              className="self-start"
              onClick={() =>
                startTransition(async () => {
                  const result = await changeApplicationStatus(
                    applicant.id,
                    'rejected',
                    'reviewing',
                    null,
                  );
                  if (result.ok) onStatusChanged(applicant, 'reviewing', result.data);
                })
              }
            >
              {t('status.reopen')}
            </Button>
          ) : (
            <p className="text-xs text-neutral-500">{t('status.cannotReopen')}</p>
          ))}
        {applicant.status === 'selected' && (
          <p className="text-sm text-neutral-600">{t('status.selectedNotice')}</p>
        )}
        {applicant.status === 'selected' && (
          <Link
            href="/studio/creators"
            className={buttonStyles({ size: 'sm', className: 'self-start' })}
          >
            {t('status.toManagement')}
          </Link>
        )}
        {!readOnly &&
          selectBlock &&
          applicant.status !== 'selected' &&
          applicant.status !== 'rejected' && (
            <p className="text-xs text-neutral-500">
              {t(selectBlock === 'closed' ? 'status.closed' : 'status.full')}
            </p>
          )}
      </PanelSection>

      {!readOnly && (
        <>
          <PanelSection title={t('feedback')}>
            <FeedbackForm
              applicationId={applicant.id}
              feedbacks={applicant.feedbacks}
              canSend={canFeedback}
              onSent={(feedback) => onFeedbackSent(applicant, feedback)}
            />
          </PanelSection>

          <PanelSection title={t('notes')}>
            <TeamNotes
              applicationId={applicant.id}
              notes={applicant.notes}
              onAdded={(note) => onNoteAdded(applicant, note)}
              onDeleted={(noteId) => onNoteDeleted(applicant, noteId)}
            />
          </PanelSection>
        </>
      )}
    </div>
  );
}
