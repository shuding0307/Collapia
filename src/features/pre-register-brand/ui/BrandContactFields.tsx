'use client';

import { useTranslations } from 'next-intl';

import { Field, Input } from '@/shared/ui';

import { BRAND_LIMITS, type BrandPreRegisterDraft, type UpdateBrandDraft } from '../model/schema';

interface Props {
  draft: BrandPreRegisterDraft;
  errors: Record<string, string>;
  onChange: UpdateBrandDraft;
}

// 회사 · 담당자 · 연락 정보 (회사명 · 담당자 이름 · 업무용 이메일 · 웹사이트).
export function BrandContactFields({ draft, errors, onChange }: Props) {
  const t = useTranslations('preRegister');
  const tFields = useTranslations('preRegister.brand.fields');

  return (
    <>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field
          label={tFields('companyName')}
          htmlFor="pre-brand-company"
          error={errors.companyName}
          isRequired
        >
          <Input
            id="pre-brand-company"
            autoComplete="organization"
            maxLength={BRAND_LIMITS.companyName}
            value={draft.companyName}
            onChange={(event) => onChange('companyName', event.target.value)}
          />
        </Field>
        <Field
          label={tFields('contactName')}
          htmlFor="pre-brand-contact"
          error={errors.contactName}
          isRequired
        >
          <Input
            id="pre-brand-contact"
            autoComplete="name"
            maxLength={BRAND_LIMITS.contactName}
            value={draft.contactName}
            onChange={(event) => onChange('contactName', event.target.value)}
          />
        </Field>
      </div>
      <Field label={tFields('email')} htmlFor="pre-brand-email" error={errors.email} isRequired>
        <Input
          id="pre-brand-email"
          type="email"
          inputMode="email"
          autoComplete="work email"
          placeholder={tFields('emailPlaceholder')}
          value={draft.email}
          onChange={(event) => onChange('email', event.target.value)}
        />
      </Field>
      <Field
        label={`${tFields('website')} (${t('optional')})`}
        htmlFor="pre-brand-website"
        error={errors.website}
      >
        <Input
          id="pre-brand-website"
          inputMode="url"
          autoComplete="url"
          maxLength={BRAND_LIMITS.website}
          placeholder={tFields('websitePlaceholder')}
          value={draft.website}
          onChange={(event) => onChange('website', event.target.value)}
        />
      </Field>
    </>
  );
}
