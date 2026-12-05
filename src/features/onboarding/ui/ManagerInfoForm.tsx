'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

import { PROFILE_COUNTRY_OPTIONS, PROFILE_LANGUAGE_OPTIONS } from '@/entities/creator';
import { Button, Chip, Field, FieldGroup, Input, Notice, Select } from '@/shared/ui';

import { completeManagerOnboarding } from '../api/completeOnboarding.action';
import { ONBOARDING_LIMITS, type ManagerInfoInput } from '../model/types';
import { useOnboardingSubmit } from '../model/useOnboardingSubmit';

interface Props {
  defaultCountry: string;
  defaultLanguage: string;
}

const TYPES: ManagerInfoInput['type'][] = ['individual', 'agency'];

// 01-3 매니저 정보. 인증 단계 없이 시작하고, 대행할 브랜드는 다음 화면에서 연결한다.
export function ManagerInfoForm({ defaultCountry, defaultLanguage }: Props) {
  const t = useTranslations('onboarding.manager');
  const locale = useLocale();
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });
  const languageNames = new Intl.DisplayNames(locale, { type: 'language' });
  const [name, setName] = useState('');
  const [type, setType] = useState<ManagerInfoInput['type']>('individual');
  const [agencyName, setAgencyName] = useState('');
  const [country, setCountry] = useState(defaultCountry);
  const [languages, setLanguages] = useState<string[]>([defaultLanguage]);
  const [brandQuery, setBrandQuery] = useState('');
  const form = useOnboardingSubmit();

  function toggleLanguage(code: string) {
    setLanguages((current) =>
      current.includes(code) ? current.filter((item) => item !== code) : [...current, code],
    );
    form.clearError('languages');
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        form.submit(() =>
          completeManagerOnboarding({ name, type, agencyName, country, languages, brandQuery }),
        );
      }}
      className="flex flex-col gap-5 rounded-card border border-neutral-200 bg-neutral-0 p-6"
    >
      {form.message && <Notice tone="warning">{form.message}</Notice>}
      <Field label={t('name')} htmlFor="manager-name" error={form.errors.name} isRequired>
        <Input
          id="manager-name"
          value={name}
          maxLength={ONBOARDING_LIMITS.personName}
          autoComplete="name"
          onChange={(event) => {
            setName(event.target.value);
            form.clearError('name');
          }}
        />
      </Field>
      <FieldGroup legend={t('type')}>
        <div className="flex flex-wrap gap-2">
          {TYPES.map((value) => (
            <Chip
              key={value}
              type="radio"
              name="manager-type"
              label={t(`types.${value}`)}
              checked={type === value}
              onChange={() => setType(value)}
            />
          ))}
        </div>
      </FieldGroup>
      <Field
        label={t('agencyName')}
        htmlFor="manager-agency"
        error={form.errors.agencyName}
        hint={t('agencyNameHint')}
      >
        <Input
          id="manager-agency"
          value={agencyName}
          maxLength={ONBOARDING_LIMITS.agencyName}
          autoComplete="organization"
          onChange={(event) => {
            setAgencyName(event.target.value);
            form.clearError('agencyName');
          }}
        />
      </Field>
      <Field label={t('country')} htmlFor="manager-country" error={form.errors.country} isRequired>
        <Select
          id="manager-country"
          value={country}
          onChange={(event) => setCountry(event.target.value)}
        >
          {PROFILE_COUNTRY_OPTIONS.map((code) => (
            <option key={code} value={code}>
              {regionNames.of(code)}
            </option>
          ))}
        </Select>
      </Field>
      <FieldGroup legend={t('languages')} hint={t('languagesHint')}>
        <div className="flex flex-wrap gap-2">
          {PROFILE_LANGUAGE_OPTIONS.map((code) => (
            <Chip
              key={code}
              label={languageNames.of(code)}
              checked={languages.includes(code)}
              onChange={() => toggleLanguage(code)}
            />
          ))}
        </div>
        {form.errors.languages && (
          <p role="alert" className="text-xs text-danger">
            {form.errors.languages}
          </p>
        )}
      </FieldGroup>
      <Field
        label={t('brandQuery')}
        htmlFor="manager-brand"
        error={form.errors.brandQuery}
        hint={t('brandQueryHint')}
      >
        <Input
          id="manager-brand"
          value={brandQuery}
          maxLength={ONBOARDING_LIMITS.brandQuery}
          onChange={(event) => {
            setBrandQuery(event.target.value);
            form.clearError('brandQuery');
          }}
        />
      </Field>
      <Button type="submit" variant="primary" disabled={form.isPending}>
        {form.isPending ? t('submitting') : t('submit')}
      </Button>
    </form>
  );
}
