'use client';

import { useTranslations } from 'next-intl';

import { JOB_PLATFORMS } from '@/entities/job';
import { Button, Checkbox, Field, Input, Notice, Select, Textarea } from '@/shared/ui';

import { JOB_LIMITS, type WarmupStepDraft } from '../model/draft';
import { buildDefaultWarmupSteps } from '../model/presets';

import { FormSection } from './FormSection';
import type { SectionProps } from './section-types';

function move<T>(list: T[], from: number, to: number) {
  const next = [...list];
  const [item] = next.splice(from, 1);
  if (item !== undefined) next.splice(to, 0, item);
  return next;
}

// 6. 선정 후 활동 계정 · 웜업 (캔버스 UGC 일 때만, ADR-0018). 활동 계정 등록은 공고 플랫폼마다 자동으로 들어가고 지울 수 없다.
export function WarmupSection({ draft, errors, onChange }: SectionProps) {
  const t = useTranslations('jobCreate.warmup');
  const tTemplate = useTranslations('jobCreate.warmup.templateText');
  const tJob = useTranslations('job');
  const steps = draft.warmupSteps;
  const platformNames = draft.platforms.map((platform) => tJob(`platform.${platform}`));

  function patch(id: string, change: Partial<WarmupStepDraft>) {
    onChange({
      warmupSteps: steps.map((step) => (step.id === id ? { ...step, ...change } : step)),
    });
  }

  return (
    <FormSection
      id="job-warmup"
      number={6}
      title={t('title')}
      aside={t('aside', { max: JOB_LIMITS.warmupStepsMax })}
      action={
        <Button
          size="sm"
          disabled={steps.length >= JOB_LIMITS.warmupStepsMax}
          onClick={() =>
            onChange({
              warmupSteps: [
                ...steps,
                ...buildDefaultWarmupSteps({
                  profileTitle: tTemplate('profile.title'),
                  profileDescription: tTemplate('profile.description'),
                  watchTitle: tTemplate('watch.title'),
                  watchDescription: tTemplate('watch.description'),
                  firstTitle: tTemplate('first.title'),
                  firstDescription: tTemplate('first.description'),
                }),
              ].slice(0, JOB_LIMITS.warmupStepsMax),
            })
          }
        >
          {t('loadTemplate')}
        </Button>
      }
    >
      <Notice>
        {t('autoAccount')}
        {platformNames.length > 0 && (
          <span className="font-medium text-neutral-900"> ({platformNames.join(', ')})</span>
        )}
      </Notice>
      <p className="text-sm text-neutral-600">{t('optional')}</p>

      {errors.warmupSteps && (
        <p role="alert" className="text-sm text-danger">
          {errors.warmupSteps}
        </p>
      )}

      {steps.map((step, index) => {
        const key = `warmupSteps.${index}`;
        return (
          <div
            key={step.id}
            className="flex flex-col gap-3 rounded-card border border-neutral-200 p-4"
          >
            <div className="grid gap-3 md:grid-cols-[1fr_10rem]">
              <Field
                label={t('stepTitle', { n: index + 1 })}
                htmlFor={`warmup-title-${step.id}`}
                error={errors[`${key}.title`]}
              >
                <Input
                  id={`warmup-title-${step.id}`}
                  value={step.title}
                  maxLength={JOB_LIMITS.warmupTitle}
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
              error={errors[`${key}.description`]}
              hint={t('descriptionCount', {
                count: step.description.length,
                max: JOB_LIMITS.warmupDescription,
              })}
            >
              <Textarea
                id={`warmup-desc-${step.id}`}
                rows={2}
                value={step.description}
                maxLength={JOB_LIMITS.warmupDescription}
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
                  onClick={() => onChange({ warmupSteps: move(steps, index, index - 1) })}
                >
                  {t('moveUp')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={index === steps.length - 1}
                  onClick={() => onChange({ warmupSteps: move(steps, index, index + 1) })}
                >
                  {t('moveDown')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    onChange({ warmupSteps: steps.filter((item) => item.id !== step.id) })
                  }
                >
                  {t('remove')}
                </Button>
              </div>
            </div>
          </div>
        );
      })}

      <Button
        size="sm"
        className="self-start"
        disabled={steps.length >= JOB_LIMITS.warmupStepsMax}
        onClick={() =>
          onChange({
            warmupSteps: [
              ...steps,
              {
                id: `new-${crypto.randomUUID()}`,
                title: '',
                description: '',
                platform: '',
                requireAccountLink: false,
                requirePhoto: false,
                requireNote: false,
              },
            ],
          })
        }
      >
        {t('add')}
      </Button>
    </FormSection>
  );
}
