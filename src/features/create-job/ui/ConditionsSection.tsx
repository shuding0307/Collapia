'use client';

import { useLocale, useTranslations } from 'next-intl';

import {
  FACE_REQUIREMENTS,
  JOB_COUNTRY_OPTIONS,
  JOB_LANGUAGE_OPTIONS,
  JOB_PLATFORMS,
} from '@/entities/job';
import { Badge, Button, Chip, FieldGroup, Input } from '@/shared/ui';

import { JOB_LIMITS } from '../model/draft';

import { FormSection } from './FormSection';
import type { SectionProps } from './section-types';

function toggle<T>(list: T[], item: T) {
  return list.includes(item) ? list.filter((value) => value !== item) : [...list, item];
}

// 3. 크리에이터 조건: 플랫폼(여러 개) + 기타 플랫폼 직접 입력(최대 3개), 얼굴 노출, 언어(여러 개), 국가(여러 개, 비우면 무관).
export function ConditionsSection({ draft, errors, onChange }: SectionProps) {
  const t = useTranslations('jobCreate.conditions');
  const tJob = useTranslations('job');
  const locale = useLocale();
  const languageNames = new Intl.DisplayNames(locale, { type: 'language' });
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });

  return (
    <FormSection id="job-conditions" number={3} title={t('title')}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-card border border-neutral-200 bg-neutral-50 p-4">
        <span className="text-sm font-medium text-neutral-900">{t('adNotice')}</span>
        <Badge>{t('adNoticeAuto')}</Badge>
        <p className="w-full text-sm text-neutral-600">{t('adNoticeHint')}</p>
      </div>
      <FieldGroup legend={t('platforms')} hint={t('platformsHint')}>
        <div className="flex flex-wrap gap-2">
          {JOB_PLATFORMS.map((platform) => (
            <Chip
              key={platform}
              label={tJob(`platform.${platform}`)}
              checked={draft.platforms.includes(platform)}
              onChange={() => onChange({ platforms: toggle(draft.platforms, platform) })}
            />
          ))}
        </div>
        {errors.platforms && (
          <p role="alert" className="text-xs text-danger">
            {errors.platforms}
          </p>
        )}
      </FieldGroup>

      <FieldGroup
        legend={t('otherPlatforms')}
        hint={t('otherPlatformsHint', { max: JOB_LIMITS.otherPlatformsMax })}
      >
        <div className="flex flex-col gap-2">
          {draft.otherPlatforms.map((value, index) => (
            <div key={index} className="flex items-center gap-2">
              <Input
                aria-label={t('otherPlatformItem', { n: index + 1 })}
                value={value}
                maxLength={JOB_LIMITS.otherPlatformLength}
                className="max-w-xs"
                onChange={(event) =>
                  onChange({
                    otherPlatforms: draft.otherPlatforms.map((item, i) =>
                      i === index ? event.target.value : item,
                    ),
                  })
                }
              />
              <Button
                variant="ghost"
                size="sm"
                aria-label={t('removeOtherPlatform', { n: index + 1 })}
                onClick={() =>
                  onChange({ otherPlatforms: draft.otherPlatforms.filter((_, i) => i !== index) })
                }
              >
                {t('remove')}
              </Button>
            </div>
          ))}
          {draft.otherPlatforms.length < JOB_LIMITS.otherPlatformsMax && (
            <Button
              size="sm"
              className="self-start"
              onClick={() => onChange({ otherPlatforms: [...draft.otherPlatforms, ''] })}
            >
              {t('addOtherPlatform')}
            </Button>
          )}
        </div>
      </FieldGroup>

      <div className="grid gap-5 md:grid-cols-3">
        <FieldGroup legend={t('face')}>
          <div className="flex flex-wrap gap-2">
            {FACE_REQUIREMENTS.map((value) => (
              <Chip
                key={value}
                type="radio"
                name="job-face"
                label={t(`faceOptions.${value}`)}
                checked={draft.faceRequirement === value}
                onChange={() => onChange({ faceRequirement: value })}
              />
            ))}
          </div>
        </FieldGroup>

        <FieldGroup legend={t('languages')}>
          <div className="flex flex-wrap gap-2">
            {JOB_LANGUAGE_OPTIONS.map((code) => (
              <Chip
                key={code}
                label={languageNames.of(code)}
                checked={draft.languages.includes(code)}
                onChange={() => onChange({ languages: toggle(draft.languages, code) })}
              />
            ))}
          </div>
          {errors.languages && (
            <p role="alert" className="text-xs text-danger">
              {errors.languages}
            </p>
          )}
        </FieldGroup>

        <FieldGroup legend={t('countries')}>
          <div className="flex flex-wrap gap-2">
            <Chip
              type="radio"
              name="job-countries-any"
              label={t('anyCountry')}
              checked={draft.countries.length === 0}
              onChange={() => onChange({ countries: [] })}
            />
            {JOB_COUNTRY_OPTIONS.map((code) => (
              <Chip
                key={code}
                label={regionNames.of(code)}
                checked={draft.countries.includes(code)}
                onChange={() => onChange({ countries: toggle(draft.countries, code) })}
              />
            ))}
          </div>
        </FieldGroup>
      </div>
    </FormSection>
  );
}
