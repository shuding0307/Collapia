'use client';

import { useTranslations } from 'next-intl';

import { Button, Chip, Field, FieldGroup, Input, Select, Textarea } from '@/shared/ui';

import { isContentRequired, JOB_LIMITS } from '../model/draft';

import { ContentLangTabs } from './ContentLangTabs';
import { FormSection } from './FormSection';
import type { ContentLangProps, SectionProps } from './section-types';

// custom = 직접 입력 (2026-12-15)
const USAGE_RIGHTS = ['organic', 'ads_30d', 'ads_90d', 'unlimited', 'custom'] as const;

// 4. 제작 · 권리: 제품 배송, 샘플 영상 필수, 사용 권한, 브리프, 레퍼런스 영상 링크, 첨부 파일.
export function ProductionSection({
  draft,
  errors,
  onChange,
  contentLang,
  onContentLangChange,
}: SectionProps & ContentLangProps) {
  const t = useTranslations('jobCreate.production');
  const isKo = contentLang === 'ko';
  const brief = isKo ? draft.briefKo : draft.brief;

  return (
    <FormSection id="job-production" number={4} title={t('title')}>
      <div className="grid gap-5 md:grid-cols-2">
        <FieldGroup legend={t('shipping')} isRequired>
          <div className="flex flex-wrap gap-2">
            <Chip
              type="radio"
              name="job-shipping"
              label={t('shippingYes')}
              checked={draft.productShipping === true}
              onChange={() => onChange({ productShipping: true })}
            />
            <Chip
              type="radio"
              name="job-shipping"
              label={t('shippingNo')}
              checked={draft.productShipping === false}
              onChange={() => onChange({ productShipping: false })}
            />
          </div>
          {errors.productShipping && (
            <p role="alert" data-field-error className="text-xs text-danger">
              {errors.productShipping}
            </p>
          )}
        </FieldGroup>
        <FieldGroup legend={t('sample')} isRequired>
          <div className="flex flex-wrap gap-2">
            <Chip
              type="radio"
              name="job-sample"
              label={t('sampleYes')}
              checked={draft.sampleRequired === true}
              onChange={() => onChange({ sampleRequired: true })}
            />
            <Chip
              type="radio"
              name="job-sample"
              label={t('sampleNo')}
              checked={draft.sampleRequired === false}
              onChange={() => onChange({ sampleRequired: false })}
            />
          </div>
          {errors.sampleRequired && (
            <p role="alert" data-field-error className="text-xs text-danger">
              {errors.sampleRequired}
            </p>
          )}
        </FieldGroup>
      </div>

      <div className="flex flex-col gap-2">
        <Field label={t('usageRights')} htmlFor="job-usage" isRequired>
          <Select
            id="job-usage"
            value={draft.usageRights}
            onChange={(event) =>
              onChange({ usageRights: event.target.value as (typeof USAGE_RIGHTS)[number] })
            }
          >
            {USAGE_RIGHTS.map((value) => (
              <option key={value} value={value}>
                {t(`usageOptions.${value}`)}
              </option>
            ))}
          </Select>
        </Field>
        {draft.usageRights === 'custom' && (
          <Field
            label={t('usageCustom')}
            htmlFor="job-usage-text"
            error={errors.usageRightsText}
            isRequired
          >
            <Input
              id="job-usage-text"
              value={draft.usageRightsText}
              maxLength={JOB_LIMITS.usageRightsText}
              placeholder={t('usageCustomPlaceholder')}
              onChange={(event) => onChange({ usageRightsText: event.target.value })}
            />
          </Field>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <ContentLangTabs
          value={contentLang}
          onChange={onContentLangChange}
          draft={draft}
          errors={errors}
        />
        <Field
          key={contentLang}
          label={isKo ? t('briefKo') : t('brief')}
          htmlFor="job-brief"
          error={isKo ? errors.briefKo : errors.brief}
          isRequired={isContentRequired(draft, contentLang)}
          hint={t('briefCount', { count: brief.length, max: JOB_LIMITS.brief })}
        >
          <Textarea
            id="job-brief"
            lang={contentLang}
            rows={8}
            value={brief}
            maxLength={JOB_LIMITS.brief}
            placeholder={isKo ? t('briefPlaceholderKo') : t('briefPlaceholder')}
            onChange={(event) =>
              onChange(isKo ? { briefKo: event.target.value } : { brief: event.target.value })
            }
          />
        </Field>
      </div>

      <FieldGroup
        legend={t('references')}
        hint={t('referencesHint', { max: JOB_LIMITS.referenceUrlsMax })}
      >
        <div className="flex flex-col gap-2">
          {draft.referenceUrls.map((url, index) => (
            <div key={index} className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <Input
                  type="url"
                  inputMode="url"
                  aria-label={t('referenceItem', { n: index + 1 })}
                  value={url}
                  placeholder="https://www.tiktok.com/@…/video/…"
                  aria-invalid={errors[`referenceUrls.${index}`] ? true : undefined}
                  onChange={(event) =>
                    onChange({
                      referenceUrls: draft.referenceUrls.map((item, i) =>
                        i === index ? event.target.value : item,
                      ),
                    })
                  }
                />
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={t('removeReference', { n: index + 1 })}
                  onClick={() =>
                    onChange({ referenceUrls: draft.referenceUrls.filter((_, i) => i !== index) })
                  }
                >
                  {t('remove')}
                </Button>
              </div>
              {errors[`referenceUrls.${index}`] && (
                <p role="alert" data-field-error className="text-xs text-danger">
                  {errors[`referenceUrls.${index}`]}
                </p>
              )}
            </div>
          ))}
          {draft.referenceUrls.length < JOB_LIMITS.referenceUrlsMax && (
            <Button
              size="sm"
              className="self-start"
              onClick={() => onChange({ referenceUrls: [...draft.referenceUrls, ''] })}
            >
              {t('addReference')}
            </Button>
          )}
        </div>
      </FieldGroup>

      <FieldGroup
        legend={t('attachments')}
        hint={t('attachmentsHint', { max: JOB_LIMITS.attachmentsMax })}
      >
        {/* 업로드는 4단계 업로드 파이프라인에서 붙인다. 지금은 고른 파일 이름만 목록에 둔다. */}
        <div className="flex flex-col gap-2">
          <label className="inline-flex h-9 w-fit cursor-pointer items-center rounded-control border border-neutral-200 bg-neutral-0 px-3 text-sm font-medium text-neutral-900 transition-colors hover:border-neutral-300 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent">
            {t('addAttachment')}
            <input
              type="file"
              multiple
              accept="application/pdf,image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={(event) => {
                const names = Array.from(event.target.files ?? []).map((file) => file.name);
                onChange({
                  attachmentNames: [...draft.attachmentNames, ...names].slice(
                    0,
                    JOB_LIMITS.attachmentsMax,
                  ),
                });
                event.target.value = '';
              }}
            />
          </label>
          {draft.attachmentNames.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {draft.attachmentNames.map((name, index) => (
                <li
                  key={`${name}-${index}`}
                  className="inline-flex items-center gap-1 rounded-control border border-neutral-200 py-1 pr-1 pl-3 text-sm text-neutral-700"
                >
                  {name}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2"
                    aria-label={t('removeAttachment', { name })}
                    onClick={() =>
                      onChange({
                        attachmentNames: draft.attachmentNames.filter((_, i) => i !== index),
                      })
                    }
                  >
                    ×
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {errors.attachments && (
            <p role="alert" data-field-error className="text-xs text-danger">
              {errors.attachments}
            </p>
          )}
        </div>
      </FieldGroup>
    </FormSection>
  );
}
