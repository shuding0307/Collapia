'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { CollaborationTermsNotice } from '@/entities/org';
import { Link } from '@/shared/i18n';
import { buttonStyles, Checkbox, Notice } from '@/shared/ui';

import { publishJob, saveJobDraft, updateOpenJob } from '../api/jobDraft.action';
import {
  EMPTY_JOB_DRAFT,
  UNVERIFIED_POST_LIMIT,
  type JobDraft,
  type PostingOrg,
} from '../model/draft';

import { BasicSection } from './BasicSection';
import { ConditionsSection } from './ConditionsSection';
import { JobPreview } from './JobPreview';
import { ProductionSection } from './ProductionSection';
import { QuestionsSection } from './QuestionsSection';
import { RecruitSection } from './RecruitSection';
import type { FormLocks } from './section-types';
import { WarmupSection } from './WarmupSection';

interface Props {
  orgs: PostingOrg[];
  managerName: string | null;
  /** 임시저장을 이어서 작성하거나 게시 중 공고를 고칠 때 불러온 공고 */
  initial?: { jobId: string; draft: JobDraft };
  /** 게시 중 공고 수정이면 있다. 저장 버튼 하나("변경 저장")만 있고 협업 조건 책임 체크는 다시 받지 않는다 */
  locks?: FormLocks;
}

type Status =
  | { kind: 'idle' }
  | { kind: 'draftSaved' }
  | { kind: 'published' }
  | { kind: 'updated' }
  | { kind: 'error'; message: string };

// 07 공고 등록·수정. 임시저장은 형식만, 게시는 모든 필수 항목과 미인증 동시 게시 한도를 서버가 다시 확인한다.
// 게시 중 공고 수정(locks)은 게시와 같은 필수 항목을 확인하고, 브랜드·유형·통화와 지원자가 생긴 뒤의 기존 질문은 잠근다.
export function JobCreateForm({ orgs, managerName, initial, locks }: Props) {
  const t = useTranslations('jobCreate');
  const tTerms = useTranslations('brandTerms.ack');
  const [draft, setDraft] = useState<JobDraft>(
    initial?.draft ?? {
      ...EMPTY_JOB_DRAFT,
      orgId: orgs.length === 1 ? (orgs[0]?.id ?? '') : '',
    },
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  // 한 번 저장하면 생기는 공고 id. 이어서 저장하면 같은 공고를 고친다 (새 공고를 또 만들지 않는다).
  const [jobId, setJobId] = useState<string | null>(initial?.jobId ?? null);
  const [isPending, startTransition] = useTransition();
  const org = orgs.find((item) => item.id === draft.orgId);

  function change(patch: Partial<JobDraft>) {
    setDraft((prev) => ({ ...prev, ...patch }));
    // 고친 칸의 오류 문구는 바로 지운다 (다음 저장 때 다시 확인한다)
    const keys = Object.keys(patch);
    setErrors((prev) =>
      Object.fromEntries(
        Object.entries(prev).filter(
          ([field]) => !keys.some((key) => field === key || field.startsWith(`${key}.`)),
        ),
      ),
    );
    if (status.kind !== 'idle') setStatus({ kind: 'idle' });
  }

  function saveChanges() {
    if (!jobId) return;
    startTransition(async () => {
      const result = await updateOpenJob(draft, jobId);
      if (result.ok) {
        setErrors({});
        setStatus({ kind: 'updated' });
      } else {
        setErrors(result.fieldErrors ?? {});
        setStatus({ kind: 'error', message: result.message });
      }
    });
  }

  function submit(mode: 'draft' | 'publish') {
    startTransition(async () => {
      const result = await (mode === 'publish'
        ? publishJob(draft, jobId)
        : saveJobDraft(draft, jobId));
      if (result.ok) {
        setJobId(result.data.jobId);
        setErrors({});
        setStatus({ kind: mode === 'publish' ? 'published' : 'draftSaved' });
      } else {
        // 서버가 임시저장은 해 두고 게시만 막혔을 때 공고 id 를 같이 알려 준다
        const { jobId: savedJobId, ...fieldErrors } = result.fieldErrors ?? {};
        if (savedJobId) setJobId(savedJobId);
        setErrors(fieldErrors);
        setStatus({ kind: 'error', message: result.message });
      }
    });
  }

  const sectionProps = { draft, errors, onChange: change, locks };
  const isCanvas = draft.jobType === 'canvas_ugc';

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <form
        noValidate
        onSubmit={(event) => event.preventDefault()}
        className="flex min-w-0 flex-col gap-4 md:gap-6"
      >
        {status.kind === 'error' && <Notice tone="warning">{status.message}</Notice>}
        {status.kind === 'draftSaved' && <Notice>{t('status.draftSaved')}</Notice>}
        {status.kind === 'published' && (
          <Notice title={t('status.publishedTitle')}>
            {t('status.publishedBody')}{' '}
            <Link href="/studio/jobs" className="text-neutral-900 underline underline-offset-2">
              {t('status.viewMyJobs')}
            </Link>
          </Notice>
        )}
        {status.kind === 'updated' && jobId && (
          <Notice title={t('status.updatedTitle')}>
            <Link href={`/jobs/${jobId}`} className="text-neutral-900 underline underline-offset-2">
              {t('status.viewJob')}
            </Link>
          </Notice>
        )}

        <BasicSection {...sectionProps} orgs={orgs} managerName={managerName} />
        <RecruitSection {...sectionProps} />
        <ConditionsSection {...sectionProps} />
        <ProductionSection {...sectionProps} />
        <QuestionsSection {...sectionProps} />
        {isCanvas && <WarmupSection {...sectionProps} />}

        {!locks && (
          <section aria-label={t('termsNotice.label')} className="flex flex-col gap-3">
            <CollaborationTermsNotice variant="short" />
            <Checkbox
              label={tTerms('publish')}
              checked={draft.termsAck}
              aria-invalid={errors.termsAck ? true : undefined}
              onChange={(event) => change({ termsAck: event.target.checked })}
            />
            {errors.termsAck && (
              <p role="alert" className="text-xs text-danger">
                {errors.termsAck}
              </p>
            )}
          </section>
        )}

        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <p className="text-sm text-neutral-600">
            {locks ? (
              t('footer.editNote')
            ) : org && !org.isVerified ? (
              <>
                {t('footer.unverified', { name: org.name })} ·{' '}
                {t('footer.postCount', { count: org.openJobCount, limit: UNVERIFIED_POST_LIMIT })} ·{' '}
                <Link href="/me/verify" className="text-neutral-900 underline underline-offset-2">
                  {t('footer.applyVerification')}
                </Link>
              </>
            ) : (
              t('footer.note')
            )}
          </p>
          <div className="hidden gap-2 md:flex">
            {locks ? (
              <button
                type="button"
                disabled={isPending}
                onClick={saveChanges}
                className={buttonStyles({ variant: 'primary' })}
              >
                {isPending ? t('actions.saving') : t('actions.saveChanges')}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => submit('draft')}
                  className={buttonStyles()}
                >
                  {t('actions.saveDraft')}
                </button>
                <button
                  type="button"
                  disabled={isPending || status.kind === 'published'}
                  onClick={() => submit('publish')}
                  className={buttonStyles({ variant: 'primary' })}
                >
                  {isPending ? t('actions.saving') : t('actions.publish')}
                </button>
              </>
            )}
          </div>
        </div>

        <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-neutral-200 bg-neutral-0 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
          {locks ? (
            <button
              type="button"
              disabled={isPending}
              onClick={saveChanges}
              className={buttonStyles({ variant: 'primary', className: 'flex-1' })}
            >
              {isPending ? t('actions.saving') : t('actions.saveChanges')}
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={isPending}
                onClick={() => submit('draft')}
                className={buttonStyles({ className: 'flex-1' })}
              >
                {t('actions.saveDraft')}
              </button>
              <button
                type="button"
                disabled={isPending || status.kind === 'published'}
                onClick={() => submit('publish')}
                className={buttonStyles({ variant: 'primary', className: 'flex-[2]' })}
              >
                {isPending ? t('actions.saving') : t('actions.publish')}
              </button>
            </>
          )}
        </div>
      </form>

      <div className="lg:sticky lg:top-24">
        <JobPreview draft={draft} org={org} managerName={managerName} />
      </div>
    </div>
  );
}
