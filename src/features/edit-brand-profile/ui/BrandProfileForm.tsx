'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { PROFILE_COUNTRY_OPTIONS } from '@/entities/creator';
import { INDUSTRY_KEYS } from '@/entities/org';
import { uploadOrgLogo } from '@/shared/api/uploads/orgLogo.client';
import {
  AvatarUploader,
  Button,
  CountrySelect,
  Field,
  Input,
  Notice,
  Select,
  Textarea,
} from '@/shared/ui';

import { saveBrandProfile, saveOrgLogo } from '../api/saveBrandProfile.action';
import { BRAND_PROFILE_LIMITS, type BrandProfileInput } from '../model/validate';

interface Props {
  orgId: string;
  initial: BrandProfileInput;
  /** owner · admin 만 고칠 수 있다 */
  canEdit: boolean;
  /** 인증된 브랜드는 이름을 바꿀 수 없다 */
  isNameLocked: boolean;
  /** 지금 로고 주소 */
  logoUrl: string | null;
}

// 브랜드 기본 정보: 이름, 소개, 웹사이트, 업종, 국가. 로고는 올리자마자 저장한다 (공고 카드·상세·브랜드 페이지에 쓰인다). 커버 사진은 아직 없다.
export function BrandProfileForm({ orgId, initial, canEdit, isNameLocked, logoUrl }: Props) {
  const t = useTranslations('brandSettings.profile');
  const tIndustry = useTranslations('onboarding.industries');
  const locale = useLocale();
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });
  const [values, setValues] = useState(initial);
  // 마지막으로 저장한(또는 처음 불러온) 값. 바뀐 게 없으면 저장 버튼을 끈다
  const [savedValues, setSavedValues] = useState(initial);
  const isDirty = JSON.stringify(values) !== JSON.stringify(savedValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [isSaved, setIsSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  function change<K extends keyof BrandProfileInput>(key: K, value: BrandProfileInput[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      const rest = { ...current };
      delete rest[key];
      return rest;
    });
    setIsSaved(false);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const snapshot = values;
    startTransition(async () => {
      const result = await saveBrandProfile(orgId, snapshot);
      if (result.ok) {
        setSavedValues(snapshot);
        setErrors({});
        setMessage('');
        setIsSaved(true);
      } else {
        setErrors(result.fieldErrors ?? {});
        setMessage(result.fieldErrors ? '' : result.message);
      }
    });
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5">
      {!canEdit && <Notice>{t('readOnly')}</Notice>}
      {message && <Notice tone="warning">{message}</Notice>}
      {canEdit && (
        <AvatarUploader
          name={values.name}
          avatarUrl={logoUrl}
          shape="square"
          upload={(file) => uploadOrgLogo(file, orgId)}
          onSave={(path) => saveOrgLogo(orgId, path)}
        />
      )}
      <Field
        label={t('name')}
        htmlFor="brand-name"
        error={errors.name}
        hint={isNameLocked ? t('nameLocked') : undefined}
        isRequired
      >
        <Input
          id="brand-name"
          value={values.name}
          maxLength={BRAND_PROFILE_LIMITS.name}
          disabled={!canEdit || isNameLocked}
          onChange={(event) => change('name', event.target.value)}
        />
      </Field>
      <Field
        label={t('description')}
        htmlFor="brand-description"
        error={errors.description}
        hint={t('descriptionHint', {
          count: values.description.length,
          max: BRAND_PROFILE_LIMITS.description,
        })}
      >
        <Textarea
          id="brand-description"
          rows={4}
          value={values.description}
          maxLength={BRAND_PROFILE_LIMITS.description}
          disabled={!canEdit}
          onChange={(event) => change('description', event.target.value)}
        />
      </Field>
      <Field label={t('website')} htmlFor="brand-website" error={errors.website} isRequired>
        <Input
          id="brand-website"
          type="url"
          inputMode="url"
          value={values.website}
          placeholder="https://"
          disabled={!canEdit}
          onChange={(event) => change('website', event.target.value)}
        />
      </Field>
      <div className="grid gap-5 md:grid-cols-2">
        <Field label={t('industry')} htmlFor="brand-industry" error={errors.industry} isRequired>
          <Select
            id="brand-industry"
            value={values.industry}
            disabled={!canEdit}
            onChange={(event) => change('industry', event.target.value)}
          >
            <option value="">{t('industryPlaceholder')}</option>
            {INDUSTRY_KEYS.map((key) => (
              <option key={key} value={key}>
                {tIndustry(key)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t('country')} htmlFor="brand-country" error={errors.country} isRequired>
          <CountrySelect
            id="brand-country"
            country={values.country}
            countryText={values.countryText}
            disabled={!canEdit}
            options={PROFILE_COUNTRY_OPTIONS.map((code) => ({
              value: code,
              label: regionNames.of(code) ?? code,
            }))}
            onChange={(next) => {
              change('country', next.country);
              change('countryText', next.countryText);
            }}
          />
        </Field>
      </div>
      {canEdit && (
        <div className="flex items-center gap-3">
          <Button type="submit" variant="primary" disabled={isPending || !isDirty}>
            {isPending ? t('saving') : t('save')}
          </Button>
          {isSaved && (
            <span role="status" className="text-sm text-success">
              {t('saved')}
            </span>
          )}
        </div>
      )}
    </form>
  );
}
