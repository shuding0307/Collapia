'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState, useTransition } from 'react';

import { CollaborationTermsNotice } from '@/entities/org';
import { Link, useRouter } from '@/shared/i18n';
import { buttonStyles, Checkbox, ErrorDialog, Notice, StepIndicator } from '@/shared/ui';

import { publishJob, saveJobDraft, updateOpenJob } from '../api/jobDraft.action';
import {
  EMPTY_JOB_DRAFT,
  UNVERIFIED_POST_LIMIT,
  type JobContentLang,
  type JobDraft,
  type PostingOrg,
} from '../model/draft';
import { missingFieldKeys } from '../model/fieldNames';
import { isStepOneField, validateJobDraft } from '../model/validate';

import { BasicSection } from './BasicSection';
import { ConditionsSection } from './ConditionsSection';
import { JobPreview } from './JobPreview';
import { ProductionSection } from './ProductionSection';
import { QuestionsSection } from './QuestionsSection';
import { RecruitSection } from './RecruitSection';
import { WarmupSection } from './WarmupSection';

type Step = 1 | 2;

interface Props {
  orgs: PostingOrg[];
  managerName: string | null;
  /**
   * 불러온 공고 내용. 임시저장을 이어서 작성하면 jobId 가 있고, 다른 공고 내용을 새 글로 가져오면(isCopy) jobId 가 null 이다.
   * 게시한 공고 수정(editJobId)에서는 그 공고 내용이다.
   */
  initial?: { jobId: string | null; draft: JobDraft };
  /** 처음 보여줄 단계 (주소의 step=2, 임시저장을 이어서 작성하거나 수정할 때만) */
  initialStep?: Step;
  /** 게시한 공고를 고치는 화면이면 그 공고 id (지원자가 생기기 전까지만 가능) */
  editJobId?: string;
  /** "이 내용으로 새 공고 쓰기"로 가져온 내용이면 안내를 보여준다 */
  isCopy?: boolean;
}

type Status =
  | { kind: 'idle' }
  | { kind: 'draftSaved' }
  | { kind: 'published' }
  | { kind: 'updated' }
  | { kind: 'error'; message: string };

function seoulToday() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
}

// 07 공고 등록. 두 단계로 나눈다 (2026-12-15, 수현):
//   1단계 = 1~4 (기본 정보 · 모집 · 조건 · 제작). "다음"을 누르면 임시저장하고 1~4 의 필수 항목을 확인한 뒤 2단계로.
//   2단계 = 5 지원서 질문 · 6 웜업(캔버스 UGC) · 협업 계약 책임 동의 · 게시.
// 단계는 주소의 step 으로도 남겨서(?draft=id&step=2) 새로고침 · 뒤로 가기에도 같은 단계가 열린다.
// 임시저장은 형식만, 게시는 모든 필수 항목과 미인증 동시 게시 한도를 서버가 다시 확인한다.
// 게시한 공고 수정(editJobId, 2026-12-19): 같은 폼으로 고친다. "다음"은 저장 없이 확인만 하고, 2단계 버튼은 "이전 · 수정 저장".
// 브랜드는 바꿀 수 없고 협업 계약 동의는 다시 받지 않는다. 지원이 생겼으면 서버가 거절한다.
export function JobCreateForm({
  orgs,
  managerName,
  initial,
  initialStep = 1,
  editJobId,
  isCopy = false,
}: Props) {
  const t = useTranslations('jobCreate');
  const tIssue = useTranslations('jobCreate.errors');
  const tTerms = useTranslations('brandTerms.ack');
  const [draft, setDraft] = useState<JobDraft>(
    initial?.draft ?? {
      ...EMPTY_JOB_DRAFT,
      orgId: orgs.length === 1 ? (orgs[0]?.id ?? '') : '',
    },
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  // 닫은 오류 상태. 같은 오류 객체는 다시 열지 않고, 새 오류가 생기면 다시 열린다
  const [closedError, setClosedError] = useState<Status | null>(null);
  // 한 번 저장하면 생기는 공고 id. 이어서 저장하면 같은 공고를 고친다 (새 공고를 또 만들지 않는다).
  const [jobId, setJobId] = useState<string | null>(initial?.jobId ?? null);
  const isEdit = Boolean(editJobId);
  const [step, setStep] = useState<Step>(initial ? initialStep : 1);
  const [isPending, startTransition] = useTransition();
  const locale = useLocale();
  const router = useRouter();
  // 제목·브리프 언어 탭 (English | 한국어, 하나 이상). 제목·브리프 칸의 탭이 함께 바뀐다.
  // 처음에는 화면 언어 탭. 이어서 작성하는 임시저장이 한 언어만 있으면 그 탭.
  const [contentLang, setContentLang] = useState<JobContentLang>(() => {
    const hasEn = Boolean(initial?.draft.title.trim() || initial?.draft.brief.trim());
    const hasKo = Boolean(initial?.draft.titleKo.trim() || initial?.draft.briefKo.trim());
    if (hasEn !== hasKo) return hasKo ? 'ko' : 'en';
    return locale === 'ko' ? 'ko' : 'en';
  });
  const org = orgs.find((item) => item.id === draft.orgId);

  // 오류가 나면 맨 위 안내가 아니라 처음 막힌 칸으로 스크롤한다 (화면이 길어서 어디가 비었는지 안 보인다)
  useEffect(() => {
    if (status.kind !== 'error') return;
    const frame = requestAnimationFrame(() => {
      const target = document.querySelector('[data-field-error]');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      else window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    return () => cancelAnimationFrame(frame);
  }, [status, errors]);

  // 브라우저 뒤로 · 앞으로 가기로 주소의 step 이 바뀌면 단계도 따라간다
  useEffect(() => {
    function onPopState() {
      const next = new URL(window.location.href).searchParams.get('step') === '2' ? 2 : 1;
      setStep(next);
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  function goTo(next: Step, savedJobId: string | null) {
    const url = new URL(window.location.href);
    if (savedJobId) url.searchParams.set('draft', savedJobId);
    if (next === 2) url.searchParams.set('step', '2');
    else url.searchParams.delete('step');
    window.history.pushState(null, '', url);
    setStep(next);
    setStatus({ kind: 'idle' });
    window.scrollTo({ top: 0 });
  }

  function change(patch: Partial<JobDraft>) {
    // 첨부 파일은 올린 브랜드 폴더에 있어서, 브랜드를 바꾸면 비운다
    setDraft((prev) => ({
      ...prev,
      ...patch,
      ...(patch.orgId !== undefined && patch.orgId !== prev.orgId ? { attachments: [] } : {}),
    }));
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

  // 지금 탭에는 오류가 없고 다른 언어 탭에만 있으면 그 탭을 연다
  function showLangTabWithError(fieldErrors: Record<string, string>) {
    const enError = Boolean(fieldErrors.title || fieldErrors.brief);
    const koError = Boolean(fieldErrors.titleKo || fieldErrors.briefKo);
    if (contentLang === 'en' && koError && !enError) setContentLang('ko');
    if (contentLang === 'ko' && enError && !koError) setContentLang('en');
  }

  function submit(mode: 'draft' | 'publish' | 'update') {
    startTransition(async () => {
      const result = await (mode === 'update' && editJobId
        ? updateOpenJob(draft, editJobId)
        : mode === 'publish'
          ? publishJob(draft, jobId)
          : saveJobDraft(draft, jobId));
      if (result.ok) {
        setJobId(result.data.jobId);
        setErrors({});
        setStatus({
          kind: mode === 'draft' ? 'draftSaved' : mode === 'update' ? 'updated' : 'published',
        });
        // 게시하거나 고치면 그 공고 페이지로 간다 (미리보기 역할은 공고가 없어서 id 가 null 이라 안내만 남는다)
        if (mode !== 'draft' && result.data.jobId) router.push(`/jobs/${result.data.jobId}`);
      } else {
        // 서버가 임시저장은 해 두고 게시만 막혔을 때 공고 id 를 같이 알려 준다
        const { jobId: savedJobId, ...fieldErrors } = result.fieldErrors ?? {};
        if (savedJobId) setJobId(savedJobId);
        setErrors(fieldErrors);
        setStatus({ kind: 'error', message: result.message });
        showLangTabWithError(fieldErrors);
        // 게시하다 1단계 칸에서 막히면 1단계로 돌아가 보여준다
        if (step === 2 && Object.keys(fieldErrors).some(isStepOneField))
          goTo(1, isEdit ? null : (savedJobId ?? jobId));
      }
    });
  }

  // 1단계 → 2단계: 임시저장하고, 1~4 의 필수 항목을 게시 기준으로 확인한다.
  // 게시한 공고 수정에서는 저장하지 않고 확인만 한다 (고친 내용은 2단계의 "수정 저장"으로 한 번에 반영).
  function next() {
    if (isEdit) {
      const issues = validateJobDraft(
        { ...draft, termsAck: true },
        { mode: 'publish', today: seoulToday(), org: null },
      );
      const stepOne = Object.fromEntries(
        Object.entries(issues)
          .filter(([field]) => isStepOneField(field))
          .map(([field, issue]) => [field, tIssue(issue.code, issue.params)]),
      );
      if (Object.keys(stepOne).length > 0) {
        setErrors(stepOne);
        setStatus({ kind: 'error', message: t('status.stepOneMissing') });
        showLangTabWithError(stepOne);
        return;
      }
      setErrors({});
      goTo(2, null);
      return;
    }
    startTransition(async () => {
      const saved = await saveJobDraft(draft, jobId);
      if (!saved.ok) {
        const { jobId: savedJobId, ...fieldErrors } = saved.fieldErrors ?? {};
        if (savedJobId) setJobId(savedJobId);
        setErrors(fieldErrors);
        setStatus({ kind: 'error', message: saved.message });
        showLangTabWithError(fieldErrors);
        return;
      }
      setJobId(saved.data.jobId);
      const issues = validateJobDraft(draft, {
        mode: 'publish',
        today: seoulToday(),
        org: org ?? null,
      });
      const stepOne = Object.fromEntries(
        Object.entries(issues)
          .filter(([field]) => isStepOneField(field))
          .map(([field, issue]) => [field, tIssue(issue.code, issue.params)]),
      );
      if (Object.keys(stepOne).length > 0) {
        setErrors(stepOne);
        setStatus({ kind: 'error', message: t('status.stepOneMissing') });
        showLangTabWithError(stepOne);
        return;
      }
      setErrors({});
      goTo(2, saved.data.jobId);
    });
  }

  const missing = missingFieldKeys(errors);
  const sectionProps = { draft, errors, onChange: change };
  const langProps = { contentLang, onContentLangChange: setContentLang };
  const isCanvas = draft.jobType === 'canvas_ugc';

  const draftButton = (className?: string) => (
    <button
      type="button"
      disabled={isPending}
      onClick={() => submit('draft')}
      className={buttonStyles({ className })}
    >
      {t('actions.saveDraft')}
    </button>
  );
  const primaryButton = (className?: string) =>
    step === 1 ? (
      <button
        type="button"
        disabled={isPending}
        onClick={next}
        className={buttonStyles({ variant: 'primary', className })}
      >
        {isPending ? t('actions.saving') : t('actions.next')}
      </button>
    ) : (
      <button
        type="button"
        disabled={isPending || status.kind === 'published' || status.kind === 'updated'}
        onClick={() => submit(isEdit ? 'update' : 'publish')}
        className={buttonStyles({ variant: 'primary', className })}
      >
        {isPending ? t('actions.saving') : isEdit ? t('actions.saveEdit') : t('actions.publish')}
      </button>
    );
  const backButton = (className?: string) => (
    <button
      type="button"
      disabled={isPending}
      onClick={() => goTo(1, isEdit ? null : jobId)}
      className={buttonStyles({ variant: 'ghost', className })}
    >
      {t('actions.back')}
    </button>
  );

  return (
    <div className="flex flex-col gap-6">
      <StepIndicator
        label={t('steps.label')}
        steps={[t('steps.content'), t('steps.application')]}
        currentIndex={step - 1}
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <form
          noValidate
          onSubmit={(event) => event.preventDefault()}
          className="flex min-w-0 flex-col gap-4 md:gap-6"
        >
          {status.kind === 'error' && (
            <ErrorDialog
              isOpen={closedError !== status}
              onClose={() => setClosedError(status)}
              title={t('status.errorTitle')}
              message={[
                status.message,
                missing.length > 0
                  ? t('status.missingFields', {
                      fields: missing.map((key) => t(`fieldNames.${key}`)).join(', '),
                    })
                  : '',
              ]
                .filter(Boolean)
                .join('\n')}
              closeLabel={t('status.errorClose')}
            />
          )}
          {isEdit && status.kind === 'idle' && <Notice>{t('status.editNotice')}</Notice>}
          {isCopy && status.kind === 'idle' && <Notice>{t('status.copied')}</Notice>}
          {status.kind === 'draftSaved' && <Notice>{t('status.draftSaved')}</Notice>}
          {status.kind === 'updated' && <Notice>{t('status.updated')}</Notice>}
          {status.kind === 'published' && (
            <Notice title={t('status.publishedTitle')}>
              {t('status.publishedBody')}{' '}
              <Link href="/studio/jobs" className="text-neutral-900 underline underline-offset-2">
                {t('status.viewMyJobs')}
              </Link>
            </Notice>
          )}

          {step === 1 ? (
            <>
              <BasicSection
                {...sectionProps}
                {...langProps}
                orgs={orgs}
                managerName={managerName}
                isOrgLocked={isEdit}
              />
              <RecruitSection {...sectionProps} />
              <ConditionsSection {...sectionProps} />
              <ProductionSection {...sectionProps} {...langProps} />
            </>
          ) : (
            <>
              <QuestionsSection {...sectionProps} />
              {isCanvas && <WarmupSection {...sectionProps} />}

              {!isEdit && (
                <section aria-label={t('termsNotice.label')} className="flex flex-col gap-3">
                  <CollaborationTermsNotice variant="short" />
                  <Checkbox
                    label={tTerms('publish')}
                    checked={draft.termsAck}
                    aria-invalid={errors.termsAck ? true : undefined}
                    onChange={(event) => change({ termsAck: event.target.checked })}
                  />
                  {errors.termsAck && (
                    <p role="alert" data-field-error className="text-xs text-danger">
                      {errors.termsAck}
                    </p>
                  )}
                </section>
              )}
            </>
          )}

          {/* 안내 글은 버튼 바로 왼쪽에 한 줄로 (2026-12-15, 수현) */}
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-end">
            <p className="min-w-0 text-xs text-neutral-600 md:text-right">
              {isEdit ? (
                t('footer.edit')
              ) : step === 2 && org && !org.isVerified ? (
                <>
                  {t('footer.unverified', { name: org.name })} ·{' '}
                  {t('footer.postCount', {
                    count: org.openJobCount,
                    limit: UNVERIFIED_POST_LIMIT,
                  })}{' '}
                  ·{' '}
                  <Link href="/me/verify" className="text-neutral-900 underline underline-offset-2">
                    {t('footer.applyVerification')}
                  </Link>
                </>
              ) : step === 1 ? (
                t('footer.stepOne')
              ) : (
                t('footer.note')
              )}
            </p>
            <div className="hidden gap-2 md:flex">
              {step === 2 && backButton()}
              {!isEdit && draftButton()}
              {primaryButton()}
            </div>
          </div>

          <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-neutral-200 bg-neutral-0 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
            {step === 2 && backButton('flex-1')}
            {!isEdit && draftButton('flex-1')}
            {primaryButton(isEdit ? 'flex-1' : 'flex-[2]')}
          </div>
        </form>

        <div className="lg:sticky lg:top-24">
          <JobPreview draft={draft} org={org} managerName={managerName} contentLang={contentLang} />
        </div>
      </div>
    </div>
  );
}
