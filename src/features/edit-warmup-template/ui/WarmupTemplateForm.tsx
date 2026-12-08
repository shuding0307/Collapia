'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { buildDefaultWarmupSteps, WarmupStepsEditor, type WarmupStepDraft } from '@/entities/job';
import { Button, Notice } from '@/shared/ui';

import { saveWarmupTemplate } from '../api/saveWarmupTemplate.action';

interface Props {
  orgId: string;
  /** owner · admin 만 고친다 */
  canEdit: boolean;
  /** 저장한 템플릿. 저장한 적이 없으면 null (기본 항목 4개로 시작) */
  initial: WarmupStepDraft[] | null;
}

// 브랜드 설정 "기본 웜업 템플릿": 캔버스 UGC 공고 등록(07)에서 불러올 단계 목록. 07 과 같은 편집기를 쓴다 (spec/creator-management).
export function WarmupTemplateForm({ orgId, canEdit, initial }: Props) {
  const t = useTranslations('brandSettings.warmup');
  const tDefault = useTranslations('jobCreate.warmup.templateText');
  const [steps, setSteps] = useState<WarmupStepDraft[]>(
    () =>
      initial ??
      buildDefaultWarmupSteps({
        dailyUseTitle: tDefault('dailyUse.title'),
        dailyUseDescription: tDefault('dailyUse.description'),
        likeTitle: tDefault('like.title'),
        likeDescription: tDefault('like.description'),
        followTitle: tDefault('follow.title'),
        followDescription: tDefault('follow.description'),
        repostTitle: tDefault('repost.title'),
        repostDescription: tDefault('repost.description'),
      }),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [isPending, startTransition] = useTransition();

  if (!canEdit) {
    return (
      <div className="flex flex-col gap-3">
        <Notice>{t('readOnly')}</Notice>
        <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm text-neutral-900">
          {steps.map((step) => (
            <li key={step.id}>{step.title}</li>
          ))}
        </ol>
      </div>
    );
  }

  function save() {
    startTransition(async () => {
      const result = await saveWarmupTemplate(orgId, steps);
      if (result.ok) {
        setErrors({});
        setMessage(t('saved'));
      } else {
        setErrors(result.fieldErrors ?? {});
        setMessage(result.fieldErrors ? (result.fieldErrors.steps ?? '') : result.message);
      }
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {initial === null && <Notice>{t('usingDefault')}</Notice>}
      <WarmupStepsEditor
        steps={steps}
        errors={errors}
        onChange={(next) => {
          setSteps(next);
          setMessage('');
        }}
      />
      <div className="flex items-center gap-3">
        <Button variant="primary" disabled={isPending} onClick={save}>
          {isPending ? t('saving') : t('save')}
        </Button>
        {message && (
          <p role="status" className="text-sm text-neutral-600">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}
