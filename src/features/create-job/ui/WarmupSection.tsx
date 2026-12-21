'use client';

import { useTranslations } from 'next-intl';
import { useTransition } from 'react';

import { buildDefaultWarmupSteps, WarmupStepsEditor, type WarmupStepDraft } from '@/entities/job';
import { JOB_TEMPLATE_LOAD_ENABLED } from '@/shared/config/features';
import { Button, InfoDisclosure } from '@/shared/ui';

import { loadWarmupTemplate } from '../api/loadWarmupTemplate.action';
import { JOB_LIMITS } from '../model/draft';

import { FormSection } from './FormSection';
import type { SectionProps } from './section-types';

// 6. 선정 후 활동 계정 · 웜업 (캔버스 UGC 일 때만, ADR-0018). 활동 계정 등록은 공고 플랫폼마다 자동으로 들어가고 지울 수 없다.
// 설명은 제목 옆 아이콘에 마우스를 올리면 보인다 (2026-12-15, 수현). 웜업 단계는 필요할 때만 넣는 선택 항목.
// "브랜드 기본 템플릿 불러오기"는 브랜드 설정에 저장한 템플릿을, 저장한 적이 없으면 기본 항목 4개를 뒤에 붙인다.
export function WarmupSection({ draft, errors, onChange }: SectionProps) {
  const t = useTranslations('jobCreate.warmup');
  const tDefault = useTranslations('jobCreate.warmup.templateText');
  const tJob = useTranslations('job');
  const [isLoading, startLoading] = useTransition();
  const steps = draft.warmupSteps;
  const platformNames = draft.platforms.map((platform) => tJob(`platform.${platform}`));

  // 폼 전체 오류 키("warmupSteps.{index}.title")를 편집기 키("{index}.title")로
  const stepErrors = Object.fromEntries(
    Object.entries(errors).flatMap(([key, message]) =>
      key.startsWith('warmupSteps.') ? [[key.slice('warmupSteps.'.length), message]] : [],
    ),
  );

  function loadTemplate() {
    startLoading(async () => {
      const saved = await loadWarmupTemplate(draft.orgId);
      const template: WarmupStepDraft[] =
        saved ??
        buildDefaultWarmupSteps({
          dailyUseTitle: tDefault('dailyUse.title'),
          dailyUseDescription: tDefault('dailyUse.description'),
          likeTitle: tDefault('like.title'),
          likeDescription: tDefault('like.description'),
          followTitle: tDefault('follow.title'),
          followDescription: tDefault('follow.description'),
          repostTitle: tDefault('repost.title'),
          repostDescription: tDefault('repost.description'),
        });
      onChange({ warmupSteps: [...steps, ...template].slice(0, JOB_LIMITS.warmupStepsMax) });
    });
  }

  return (
    <FormSection
      id="job-warmup"
      number={6}
      title={t('title')}
      aside={t('aside', { max: JOB_LIMITS.warmupStepsMax })}
      info={
        <InfoDisclosure trigger="hover" iconOnly label={t('infoLabel')} title={t('infoTitle')}>
          <p>
            {platformNames.length > 0
              ? t('infoAccount', { platforms: platformNames.join(', ') })
              : t('infoAccountNoPlatform')}
          </p>
          <p className="mt-2">{t('infoWarmup')}</p>
        </InfoDisclosure>
      }
      action={
        JOB_TEMPLATE_LOAD_ENABLED ? (
          <Button
            size="sm"
            disabled={isLoading || steps.length >= JOB_LIMITS.warmupStepsMax}
            onClick={loadTemplate}
          >
            {t('loadTemplate')}
          </Button>
        ) : undefined
      }
    >
      {errors.warmupSteps && (
        <p role="alert" data-field-error className="text-sm text-danger">
          {errors.warmupSteps}
        </p>
      )}

      <WarmupStepsEditor
        steps={steps}
        errors={stepErrors}
        onChange={(warmupSteps) => onChange({ warmupSteps })}
      />
    </FormSection>
  );
}
