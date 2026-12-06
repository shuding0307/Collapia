'use client';

import { ExternalLink } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useTransition } from 'react';

import { ApplicationStatusBadge } from '@/entities/application';
import {
  isApplicantStatus,
  isRejectionUndoable,
  type Applicant,
  type ApplicantStatus,
  type SentFeedback,
  type TeamNote,
} from '@/entities/applicant';
import {
  canChangeStatus,
  changeApplicationStatus,
  StatusChangeForm,
} from '@/features/change-application-status';
import { TeamNotes } from '@/features/manage-team-notes';
import { FeedbackForm } from '@/features/send-application-feedback';
import { Link } from '@/shared/i18n';
import { getDriveFileId } from '@/shared/lib';
import { Avatar, Badge, Button, buttonStyles } from '@/shared/ui';

interface Props {
  applicant: Applicant;
  /** 상태 바꾸기 폼을 처음부터 "불합격"으로 열지 */
  rejectIntent: boolean;
  /** 선정 인원이 다 찼으면 선정을 막는다 */
  isFull: boolean;
  readOnly: boolean;
  /** 브랜드 신원정보가 등록돼 있는지 · 선정 전 관문 (신원정보가 없으면 입력 창이 먼저 뜬다) */
  identityRegistered: boolean;
  requestSelect: (proceed: () => void) => void;
  onStatusChanged: (applicant: Applicant, status: ApplicantStatus) => void;
  onFeedbackSent: (applicant: Applicant, feedback: SentFeedback) => void;
  onNoteAdded: (applicant: Applicant, note: TeamNote) => void;
  onNoteDeleted: (applicant: Applicant, noteId: string) => void;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-t border-neutral-200 pt-5 first:border-t-0 first:pt-0">
      <h3 className="text-sm font-semibold text-neutral-900">{title}</h3>
      {children}
    </section>
  );
}

// 지원서 상세 패널: 프로필 요약, 필수 조건, 비공개 샘플(드라이브 플레이어), 포트폴리오, 추가 질문 답변, 상태 바꾸기, 의견 보내기, 팀 메모 (spec/applications.md 13).
export function ApplicantDetail({
  applicant,
  rejectIntent,
  isFull,
  readOnly,
  identityRegistered,
  requestSelect,
  onStatusChanged,
  onFeedbackSent,
  onNoteAdded,
  onNoteDeleted,
}: Props) {
  const t = useTranslations('applicants.detail');
  const tFace = useTranslations('creator.face');
  const tReject = useTranslations('chat.status.reason');
  const locale = useLocale();
  const [isPending, startTransition] = useTransition();
  const languageNames = new Intl.DisplayNames(locale, { type: 'language' });
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });
  const { creator } = applicant;
  const failed = applicant.requirements.failed;
  const canFeedback = applicant.status === 'applied' || applicant.status === 'reviewing';
  const canReopen =
    applicant.status === 'rejected' &&
    applicant.rejection !== null &&
    isRejectionUndoable(applicant.rejection.at);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <Avatar name={creator.name} size="lg" />
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-base font-semibold text-neutral-900">{creator.name}</p>
          <p className="text-sm text-neutral-600">
            {regionNames.of(creator.country) ?? creator.country} ·{' '}
            {creator.languages.map((code) => languageNames.of(code) ?? code).join(', ')} ·{' '}
            {tFace(creator.faceVisibility)}
          </p>
        </div>
        <ApplicationStatusBadge status={applicant.status} />
      </div>
      <Link
        href={`/creators/${creator.handle}`}
        className={buttonStyles({ size: 'sm', className: 'self-start' })}
      >
        {t('viewProfile')}
      </Link>

      <Section title={t('requirements.title')}>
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
      </Section>

      {!readOnly && (
        <Section title={t('samples.title')}>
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
        </Section>
      )}

      {applicant.portfolio.length > 0 && (
        <Section title={t('portfolio')}>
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
        </Section>
      )}

      {applicant.answers.length > 0 && (
        <Section title={t('answers')}>
          <dl className="flex flex-col gap-3">
            {applicant.answers.map((item) => (
              <div key={item.question} className="flex flex-col gap-0.5">
                <dt className="text-xs text-neutral-500">{item.question}</dt>
                <dd className="text-sm text-neutral-900">{item.answer}</dd>
              </div>
            ))}
          </dl>
        </Section>
      )}

      <Section title={t('status.title')}>
        {applicant.status === 'rejected' && applicant.rejection && (
          <p className="text-sm text-neutral-600">
            {tReject(applicant.rejection.code as 'other')}
            {applicant.rejection.note ? ` · ${applicant.rejection.note}` : ''}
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
            excluded={isFull ? ['selected'] : []}
            identityRegistered={identityRegistered}
            requestSelect={requestSelect}
            onCancel={() => {}}
            onChanged={(next) => {
              if (isApplicantStatus(next)) onStatusChanged(applicant, next);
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
                    identityRegistered,
                  );
                  if (result.ok) onStatusChanged(applicant, 'reviewing');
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
          isFull &&
          applicant.status !== 'selected' &&
          applicant.status !== 'rejected' && (
            <p className="text-xs text-neutral-500">{t('status.full')}</p>
          )}
      </Section>

      {!readOnly && (
        <>
          <Section title={t('feedback')}>
            <FeedbackForm
              applicationId={applicant.id}
              feedbacks={applicant.feedbacks}
              canSend={canFeedback}
              onSent={(feedback) => onFeedbackSent(applicant, feedback)}
            />
          </Section>

          <Section title={t('notes')}>
            <TeamNotes
              applicationId={applicant.id}
              notes={applicant.notes}
              onAdded={(note) => onNoteAdded(applicant, note)}
              onDeleted={(noteId) => onNoteDeleted(applicant, noteId)}
            />
          </Section>
        </>
      )}
    </div>
  );
}
