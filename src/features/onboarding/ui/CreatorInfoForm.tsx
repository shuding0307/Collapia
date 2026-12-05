'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

import { PROFILE_COUNTRY_OPTIONS } from '@/entities/creator';
import { Button, Field, Input, Notice, Select } from '@/shared/ui';

import { completeCreatorOnboarding } from '../api/completeOnboarding.action';
import { useOnboardingSubmit } from '../model/useOnboardingSubmit';
import { ONBOARDING_LIMITS } from '../model/types';

interface Props {
  defaultCountry: string;
}

// 01-2 크리에이터 기본 정보. 프로필 주소는 묻지 않고 활동명으로 만든다.
export function CreatorInfoForm({ defaultCountry }: Props) {
  const t = useTranslations('onboarding.creator');
  const locale = useLocale();
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });
  const [displayName, setDisplayName] = useState('');
  const [country, setCountry] = useState(defaultCountry);
  const form = useOnboardingSubmit();

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        form.submit(() => completeCreatorOnboarding({ displayName, country }));
      }}
      className="flex flex-col gap-5 rounded-card border border-neutral-200 bg-neutral-0 p-6"
    >
      {form.message && <Notice tone="warning">{form.message}</Notice>}
      <Field
        label={t('displayName')}
        htmlFor="creator-display-name"
        error={form.errors.displayName}
        hint={t('displayNameHint')}
        isRequired
      >
        <Input
          id="creator-display-name"
          value={displayName}
          maxLength={ONBOARDING_LIMITS.displayName}
          autoComplete="nickname"
          onChange={(event) => {
            setDisplayName(event.target.value);
            form.clearError('displayName');
          }}
        />
      </Field>
      <Field label={t('country')} htmlFor="creator-country" error={form.errors.country} isRequired>
        <Select
          id="creator-country"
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
      <Button type="submit" variant="primary" disabled={form.isPending}>
        {form.isPending ? t('submitting') : t('submit')}
      </Button>
    </form>
  );
}
