'use client';

import { useTranslations } from 'next-intl';

import { Button, Checkbox, Field, Input, Select, Textarea } from '@/shared/ui';

import { emptyWarmupStep, WARMUP_LIMITS, type WarmupStepDraft } from '../model/warmup';
import { JOB_PLATFORMS } from '../model/types';

function move<T>(list: T[], from: number, to: number) {
  const next = [...list];
  const [item] = next.splice(from, 1);
  if (item !== undefined) next.splice(to, 0, item);
  return next;
}

interface Props {
  steps: WarmupStepDraft[];
  onChange: (steps: WarmupStepDraft[]) => void;
  /** "{index}.title" · "{index}.description" 칸의 오류 문구 */
  errors: Record<string, string>;
}

// 웜업 단계 편집: 단계마다 제목·플랫폼(선택)·설명·필요한 제출물, 순서 바꾸기·삭제·추가 (최대 10개).
// 공고 등록(07)의 웜업 섹션과 브랜드 설정의 기본 웜업 템플릿이 같이 쓴다 (spec/creator-management).
export function WarmupStepsEditor({ steps, onChange, errors }: Props) {
  const t = useTranslations('jobCreate.warmup');
  const tJob = useTranslations('job');

  function patch(id: string, change: Partial<WarmupStepDraft>) {
    onChange(steps.map((step) => (step.id === id ? { ...step, ...change } : step)));
  }

  return (
    <>
      {steps.map((step, index) => (
        <div
          key={step.id}
          className="flex flex-col gap-3 rounded-card border border-neutral-200 p-4"
        >
          <div className="grid gap-3 md:grid-cols-[1fr_10rem]">
            <Field
              label={t('stepTitle', { n: index + 1 })}
              htmlFor={`warmup-title-${step.id}`}
              error={errors[`${index}.title`]}
            >
              <Input
                id={`warmup-title-${step.id}`}
                value={step.title}
                maxLength={WARMUP_LIMITS.title}
                onChange={(event) => patch(step.id, { title: event.target.value })}
              />
            </Field>
            <Field label={t('platform')} htmlFor={`warmup-platform-${step.id}`}>
              <Select
                id={`warmup-platform-${step.id}`}
                value={step.platform}
                onChange={(event) =>
                  patch(step.id, { platform: event.target.value as WarmupStepDraft['platform'] })
                }
              >
                <option value="">{t('anyPlatform')}</option>
                {JOB_PLATFORMS.map((platform) => (
                  <option key={platform} value={platform}>
                    {tJob(`platform.${platform}`)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field
            label={t('description')}
            htmlFor={`warmup-desc-${step.id}`}
            error={errors[`${index}.description`]}
            hint={t('descriptionCount', {
              count: step.description.length,
              max: WARMUP_LIMITS.description,
            })}
          >
            <Textarea
              id={`warmup-desc-${step.id}`}
              rows={2}
              value={step.description}
              maxLength={WARMUP_LIMITS.description}
              onChange={(event) => patch(step.id, { description: event.target.value })}
            />
          </Field>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="text-sm font-medium text-neutral-900">{t('required')}</span>
            <Checkbox
              label={t('requireAccountLink')}
              checked={step.requireAccountLink}
              onChange={() => patch(step.id, { requireAccountLink: !step.requireAccountLink })}
            />
            <Checkbox
              label={t('requirePhoto')}
              checked={step.requirePhoto}
              onChange={() => patch(step.id, { requirePhoto: !step.requirePhoto })}
            />
            <Checkbox
              label={t('requireNote')}
              checked={step.requireNote}
              onChange={() => patch(step.id, { requireNote: !step.requireNote })}
            />
            <div className="ml-auto flex gap-1">
              <Button
                variant="ghost"
                size="sm"
                disabled={index === 0}
                onClick={() => onChange(move(steps, index, index - 1))}
              >
                {t('moveUp')}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={index === steps.length - 1}
                onClick={() => onChange(move(steps, index, index + 1))}
              >
                {t('moveDown')}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onChange(steps.filter((item) => item.id !== step.id))}
              >
                {t('remove')}
              </Button>
            </div>
          </div>
        </div>
      ))}

      <Button
        size="sm"
        className="self-start"
        disabled={steps.length >= WARMUP_LIMITS.stepsMax}
        onClick={() => onChange([...steps, emptyWarmupStep()])}
      >
        {t('add')}
      </Button>
    </>
  );
}
