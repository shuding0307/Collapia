'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

import { PROFILE_COUNTRY_OPTIONS } from '@/entities/creator';
import { CollaborationTermsNotice, INDUSTRY_KEYS } from '@/entities/org';
import { Button, Checkbox, CountrySelect, Field, Input, Notice, Select } from '@/shared/ui';

import { completeCompanyOnboarding } from '../api/completeOnboarding.action';
import { ONBOARDING_LIMITS, type CompanyAfter } from '../model/types';
import { useOnboardingSubmit } from '../model/useOnboardingSubmit';

interface Props {
  defaultCountry: string;
}

// 01-3 회사 정보. 끝나면 인증 신청으로 가거나, 인증은 나중에 하고 바로 시작할 수 있다.
export function CompanyInfoForm({ defaultCountry }: Props) {
  const t = useTranslations('onboarding.company');
  const tIndustry = useTranslations('onboarding.industries');
  const locale = useLocale();
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });
  const [brandName, setBrandName] = useState('');
  const [website, setWebsite] = useState('');
  const [industry, setIndustry] = useState('');
  const [country, setCountry] = useState(defaultCountry);
  const [countryText, setCountryText] = useState('');
  const [termsAck, setTermsAck] = useState(false);
  const [representativeAck, setRepresentativeAck] = useState(false);
  const tTerms = useTranslations('brandTerms.ack');
  const form = useOnboardingSubmit();

  function send(after: CompanyAfter) {
    form.submit(() =>
      completeCompanyOnboarding(
        { brandName, website, industry, country, countryText, termsAck, representativeAck },
        after,
      ),
    );
  }

  function text(field: string, setter: (value: string) => void) {
    return (event: React.ChangeEvent<HTMLInputElement>) => {
      setter(event.target.value);
      form.clearError(field);
    };
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        send('verify');
      }}
      className="flex flex-col gap-5 rounded-card border border-neutral-200 bg-neutral-0 p-6"
    >
      {form.message && <Notice tone="warning">{form.message}</Notice>}
      <Field
        label={t('brandName')}
        htmlFor="company-brand-name"
        error={form.errors.brandName}
        hint={t('brandNameHint')}
        isRequired
      >
        <Input
          id="company-brand-name"
          value={brandName}
          maxLength={ONBOARDING_LIMITS.brandName}
          autoComplete="organization"
          onChange={text('brandName', setBrandName)}
        />
      </Field>
      <Field
        label={t('website')}
        htmlFor="company-website"
        error={form.errors.website}
        hint={t('websiteHint')}
        isRequired
      >
        <Input
          id="company-website"
          type="url"
          inputMode="url"
          value={website}
          placeholder="https://"
          onChange={text('website', setWebsite)}
        />
      </Field>
      <div className="grid gap-5 md:grid-cols-2">
        <Field
          label={t('industry')}
          htmlFor="company-industry"
          error={form.errors.industry}
          isRequired
        >
          <Select
            id="company-industry"
            value={industry}
            onChange={(event) => {
              setIndustry(event.target.value);
              form.clearError('industry');
            }}
          >
            <option value="">{t('industryPlaceholder')}</option>
            {INDUSTRY_KEYS.map((key) => (
              <option key={key} value={key}>
                {tIndustry(key)}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label={t('country')}
          htmlFor="company-country"
          error={form.errors.country}
          isRequired
        >
          <CountrySelect
            id="company-country"
            country={country}
            countryText={countryText}
            options={PROFILE_COUNTRY_OPTIONS.map((code) => ({
              value: code,
              label: regionNames.of(code) ?? code,
            }))}
            onChange={(next) => {
              setCountry(next.country);
              setCountryText(next.countryText);
              form.clearError('country');
            }}
          />
        </Field>
      </div>
      <div className="flex flex-col gap-3">
        <Checkbox
          label={t('representativeAck')}
          checked={representativeAck}
          aria-invalid={form.errors.representativeAck ? true : undefined}
          onChange={(event) => {
            setRepresentativeAck(event.target.checked);
            form.clearError('representativeAck');
          }}
        />
        {form.errors.representativeAck && (
          <p role="alert" className="text-xs text-danger">
            {form.errors.representativeAck}
          </p>
        )}
        <CollaborationTermsNotice />
        <Checkbox
          label={tTerms('onboarding')}
          checked={termsAck}
          aria-invalid={form.errors.termsAck ? true : undefined}
          onChange={(event) => {
            setTermsAck(event.target.checked);
            form.clearError('termsAck');
          }}
        />
        {form.errors.termsAck && (
          <p role="alert" className="text-xs text-danger">
            {form.errors.termsAck}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-2 pt-1">
        <Button type="submit" variant="primary" disabled={form.isPending}>
          {form.isPending ? t('submitting') : t('toVerify')}
        </Button>
        <Button type="button" disabled={form.isPending} onClick={() => send('start')}>
          {t('skipVerify')}
        </Button>
        <p className="text-center text-xs text-neutral-500">{t('skipHint')}</p>
      </div>
    </form>
  );
}
