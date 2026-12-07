'use client';

import { useTranslations } from 'next-intl';
import { useActionState, useState } from 'react';

import { Link } from '@/shared/i18n';
import { buttonStyles, Notice } from '@/shared/ui';

import { applyToJob } from '../api/applyToJob.action';
import { ApplyFormContext } from '../model/ApplyFormContext';
import { EMPTY_APPLICATION_INPUT } from '../model/application-input';

interface Props {
  jobId: string;
  /** "취소" 가 돌아갈 공고 상세 주소 */
  backHref: string;
  /** 모바일 1단계 (프로필 · 포트폴리오 · 샘플). PC 는 둘을 이어서 보여준다. */
  stepOne: React.ReactNode;
  /** 모바일 2단계 (질문 · 남길 말) */
  stepTwo: React.ReactNode;
}

type Step = 1 | 2;

const STEP_ONE_FIELDS = ['sampleUrl', 'portfolio'];

// 지원서 폼. PC 는 한 화면, 모바일은 2단계 (spec/mobile.md M4). 입력 칸은 서버 액션이 다시 검증한다.
export function ApplyForm({ jobId, backHref, stepOne, stepTwo }: Props) {
  const t = useTranslations('apply');
  const [state, formAction, isPending] = useActionState(applyToJob, null);
  const [step, setStep] = useState<Step>(1);
  const [handledState, setHandledState] = useState(state);

  // 제출이 실패하면 오류가 있는 단계로 되돌린다 (렌더 중 상태 조정).
  if (state !== handledState) {
    setHandledState(state);
    if (state?.fieldErrors) {
      setStep(
        Object.keys(state.fieldErrors).some((field) => STEP_ONE_FIELDS.includes(field)) ? 1 : 2,
      );
    }
  }

  const fieldErrors = state?.fieldErrors ?? {};
  // 실패한 입력값으로 칸을 다시 만들어 서버 액션 뒤의 폼 초기화를 피한다.
  const formKey = state
    ? `${state.error}:${Object.keys(fieldErrors).join(',')}:${state.values.sampleUrl}`
    : 'initial';
  const submitLabel = isPending ? t('actions.submitting') : t('actions.submit');
  const isMobileStepOne = (target: EventTarget | null) =>
    step === 1 &&
    target instanceof HTMLInputElement &&
    window.matchMedia('(max-width: 767px)').matches;

  return (
    <form
      action={formAction}
      noValidate
      onKeyDown={(event) => {
        // 모바일 1단계에서 Enter 로 미완성 지원서가 제출되지 않게 다음 단계로 넘긴다.
        if (event.key === 'Enter' && isMobileStepOne(event.target)) {
          event.preventDefault();
          setStep(2);
        }
      }}
      className="flex flex-col gap-4 md:gap-6"
    >
      <input type="hidden" name="jobId" value={jobId} />
      <p className="text-sm text-neutral-500 tabular-nums md:hidden">
        {t('stepLabel', { current: step, total: 2 })}
      </p>

      {state && <Notice tone="warning">{state.message}</Notice>}

      <ApplyFormContext value={{ initial: state?.values ?? EMPTY_APPLICATION_INPUT, fieldErrors }}>
        <div key={`one-${formKey}`} className={step === 1 ? 'contents' : 'hidden md:contents'}>
          {stepOne}
        </div>
        <div key={`two-${formKey}`} className={step === 2 ? 'contents' : 'hidden md:contents'}>
          {stepTwo}
        </div>
      </ApplyFormContext>

      <Notice>{t('partyNotice')}</Notice>

      <div className="hidden justify-end gap-2 md:flex">
        <Link href={backHref} className={buttonStyles()}>
          {t('actions.cancel')}
        </Link>
        <button type="submit" disabled={isPending} className={buttonStyles({ variant: 'primary' })}>
          {submitLabel}
        </button>
      </div>

      <Notice>{t('notice')}</Notice>

      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-neutral-200 bg-neutral-0 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
        {step === 1 ? (
          <button
            type="button"
            onClick={() => setStep(2)}
            className={buttonStyles({ variant: 'primary', className: 'flex-1' })}
          >
            {t('actions.next')}
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setStep(1)}
              className={buttonStyles({ className: 'flex-1' })}
            >
              {t('actions.previous')}
            </button>
            <button
              type="submit"
              disabled={isPending}
              className={buttonStyles({ variant: 'primary', className: 'flex-[2]' })}
            >
              {submitLabel}
            </button>
          </>
        )}
      </div>
    </form>
  );
}
