'use client';

import { useLocale, useTranslations } from 'next-intl';

import { FACE_REQUIREMENTS, JOB_COUNTRY_OPTIONS, JOB_PLATFORMS } from '@/entities/job';
import { Button, Chip, FieldGroup, Input, LanguageSelect } from '@/shared/ui';

import { JOB_LIMITS } from '../model/draft';

import { FormSection } from './FormSection';
import type { SectionProps } from './section-types';

function toggle<T>(list: T[], item: T) {
  return list.includes(item) ? list.filter((value) => value !== item) : [...list, item];
}

// 3. 크리에이터 조건: 플랫폼(여러 개) + 옆의 "+ 기타" 로 직접 입력(최대 3개, 추가하면 필수), 얼굴 노출, 언어(여러 개), 국가(여러 개, 비우면 무관).
export function ConditionsSection({ draft, errors, onChange }: SectionProps) {
  const t = useTranslations('jobCreate.conditions');
  const tJob = useTranslations('job');
  const locale = useLocale();
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });

  return (
    <FormSection id="job-conditions" number={3} title={t('title')}>
      {/* 플랫폼 칩 옆에 "+ 기타" 버튼. 누르면 칸이 생기고, 생긴 칸은 비워 두면 게시할 수 없다 (2026-12-15) */}
      <FieldGroup legend={t('platforms')}>
        <div className="flex flex-wrap items-center gap-2">
          {JOB_PLATFORMS.map((platform) => (
            <Chip
              key={platform}
              label={tJob(`platform.${platform}`)}
              checked={draft.platforms.includes(platform)}
              onChange={() => onChange({ platforms: toggle(draft.platforms, platform) })}
            />
          ))}
          {draft.otherPlatforms.map((value, index) => (
            <div key={index} className="flex items-center gap-1">
              <Input
                aria-label={t('otherPlatformItem', { n: index + 1 })}
                aria-invalid={errors[`otherPlatforms.${index}`] ? true : undefined}
                value={value}
                maxLength={JOB_LIMITS.otherPlatformLength}
                placeholder={t('otherPlatformPlaceholder')}
                className="h-9 w-36"
                autoFocus={value === '' && index === draft.otherPlatforms.length - 1}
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
              onClick={() => onChange({ otherPlatforms: [...draft.otherPlatforms, ''] })}
            >
              {t('addOtherPlatform')}
            </Button>
          )}
        </div>
        {(errors.platforms ||
          draft.otherPlatforms.some((_, index) => errors[`otherPlatforms.${index}`]) ||
          errors.otherPlatforms) && (
          <p role="alert" className="text-xs text-danger">
            {errors.platforms ??
              errors.otherPlatforms ??
              draft.otherPlatforms
                .map((_, index) => errors[`otherPlatforms.${index}`])
                .find(Boolean)}
          </p>
        )}
      </FieldGroup>

      <div className="grid gap-5 md:grid-cols-3">
        <FieldGroup
          legend={
            <>
              {t('face')} <span className="text-danger">*</span>
            </>
          }
        >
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
          {errors.faceRequirement && (
            <p role="alert" className="text-xs text-danger">
              {errors.faceRequirement}
            </p>
          )}
        </FieldGroup>

        <FieldGroup legend={t('languages')}>
          <LanguageSelect
            value={draft.languages}
            hasError={Boolean(errors.languages)}
            onChange={(languages) => onChange({ languages })}
          />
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
