'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { uploadJobAttachment } from '@/shared/api/uploads/jobAttachment.client';
import { Button, Chip, Field, FieldGroup, Input, Select, Textarea } from '@/shared/ui';

import { isContentRequired, JOB_LIMITS, type AttachmentDraft } from '../model/draft';

import { ContentLangTabs } from './ContentLangTabs';
import { FormSection } from './FormSection';
import type { ContentLangProps, SectionProps } from './section-types';

// custom = 직접 입력 (2026-12-15)
const USAGE_RIGHTS = [
  'organic',
  'ads_30d',
  'ads_90d',
  'ads_180d',
  'ads_365d',
  'unlimited',
  'custom',
] as const;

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
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  // 고른 파일을 그 브랜드 폴더에 올리고, 올라간 것만 목록에 더한다 (남은 자리까지). 하나라도 실패하면 이유를 보여준다.
  async function addFiles(files: File[]) {
    setUploadError('');
    if (files.length === 0) return;
    if (!draft.orgId) {
      setUploadError(t('attachmentNeedOrg'));
      return;
    }
    const room = JOB_LIMITS.attachmentsMax - draft.attachments.length;
    setIsUploading(true);
    const added: AttachmentDraft[] = [];
    let failure = '';
    for (const file of files.slice(0, Math.max(room, 0))) {
      const result = await uploadJobAttachment(file, draft.orgId);
      if ('path' in result) added.push({ path: result.path, name: file.name.slice(0, 200) });
      else failure = t(`attachmentErrors.${'error' in result ? result.error : 'FAILED'}`);
    }
    setIsUploading(false);
    if (files.length > room)
      failure = failure || t('attachmentTooMany', { max: JOB_LIMITS.attachmentsMax });
    setUploadError(failure);
    if (added.length > 0) onChange({ attachments: [...draft.attachments, ...added] });
  }

  return (
    <FormSection id="job-production" number={4} title={t('title')}>
      <div className="grid gap-5 md:grid-cols-2">
        <FieldGroup legend={t('shipping')}>
          <div className="flex flex-wrap gap-2">
            <Chip
              type="radio"
              name="job-shipping"
              label={t('shippingYes')}
              checked={draft.productShipping}
              onChange={() => onChange({ productShipping: true })}
            />
            <Chip
              type="radio"
              name="job-shipping"
              label={t('shippingNo')}
              checked={!draft.productShipping}
              onChange={() => onChange({ productShipping: false })}
            />
          </div>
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
          {draft.sampleRequired === true && (
            <p className="text-xs text-neutral-600">{t('sampleGuideNotice')}</p>
          )}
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
        <div className="flex flex-col gap-2">
          <label
            aria-disabled={isUploading || draft.attachments.length >= JOB_LIMITS.attachmentsMax}
            className="inline-flex h-9 w-fit cursor-pointer items-center rounded-control border border-neutral-200 bg-neutral-0 px-3 text-sm font-medium text-neutral-900 transition-colors hover:border-neutral-300 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
          >
            {isUploading ? t('attachmentUploading') : t('addAttachment')}
            <input
              type="file"
              multiple
              accept="application/pdf,image/png,image/jpeg,image/webp"
              disabled={isUploading || draft.attachments.length >= JOB_LIMITS.attachmentsMax}
              className="sr-only"
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []);
                event.target.value = '';
                void addFiles(files);
              }}
            />
          </label>
          {draft.attachments.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {draft.attachments.map((item, index) => (
                <li
                  key={item.path}
                  className="inline-flex items-center gap-1 rounded-control border border-neutral-200 py-1 pr-1 pl-3 text-sm text-neutral-700"
                >
                  {item.name}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2"
                    aria-label={t('removeAttachment', { name: item.name })}
                    onClick={() =>
                      onChange({
                        attachments: draft.attachments.filter((_, i) => i !== index),
                      })
                    }
                  >
                    ×
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {uploadError && (
            <p role="alert" className="text-xs text-danger">
              {uploadError}
            </p>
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
