'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

import {
  CREATOR_CATEGORIES,
  PROFILE_COUNTRY_OPTIONS,
  type FaceVisibility,
} from '@/entities/creator';
import {
  Button,
  Chip,
  Field,
  FieldGroup,
  Input,
  LanguageSelect,
  Notice,
  Select,
} from '@/shared/ui';

import { completeCreatorOnboarding } from '../api/completeOnboarding.action';
import { useOnboardingSubmit } from '../model/useOnboardingSubmit';
import { ONBOARDING_LIMITS } from '../model/types';

interface Props {
  defaultCountry: string;
  defaultLanguage: string;
}

const FACE_OPTIONS: FaceVisibility[] = ['yes', 'no', 'any'];

function toggle(list: string[], item: string) {
  return list.includes(item) ? list.filter((value) => value !== item) : [...list, item];
}

// 01-2 크리에이터 기본 정보. 프로필 주소는 묻지 않고 임의로 만든다.
export function CreatorInfoForm({ defaultCountry, defaultLanguage }: Props) {
  const t = useTranslations('onboarding.creator');
  const tCategory = useTranslations('editProfile.categories');
  const tFace = useTranslations('editProfile.basic.faceOptions');
  const locale = useLocale();
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });
  const [displayName, setDisplayName] = useState('');
  const [country, setCountry] = useState(defaultCountry);
  const [languages, setLanguages] = useState<string[]>([defaultLanguage]);
  const [face, setFace] = useState<FaceVisibility | ''>('');
  const [categories, setCategories] = useState<string[]>([]);
  const form = useOnboardingSubmit();

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        form.submit(() =>
          completeCreatorOnboarding({ displayName, country, languages, face, categories }),
        );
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
      <FieldGroup legend={t('languages')} hint={t('languagesHint')} isRequired>
        <LanguageSelect
          value={languages}
          hasError={Boolean(form.errors.languages)}
          onChange={(next) => {
            setLanguages(next);
            form.clearError('languages');
          }}
        />
        {form.errors.languages && (
          <p role="alert" className="text-xs text-danger">
            {form.errors.languages}
          </p>
        )}
      </FieldGroup>
      <FieldGroup legend={t('face')} hint={t('faceHint')} isRequired>
        <div className="flex flex-wrap gap-2">
          {FACE_OPTIONS.map((value) => (
            <Chip
              key={value}
              type="radio"
              name="creator-face"
              label={tFace(value)}
              checked={face === value}
              onChange={() => {
                setFace(value);
                form.clearError('face');
              }}
            />
          ))}
        </div>
        {form.errors.face && (
          <p role="alert" className="text-xs text-danger">
            {form.errors.face}
          </p>
        )}
      </FieldGroup>
      <FieldGroup legend={t('categories')} hint={t('categoriesHint')}>
        <div className="flex flex-wrap gap-2">
          {CREATOR_CATEGORIES.map((value) => (
            <Chip
              key={value}
              label={tCategory(value)}
              checked={categories.includes(value)}
              onChange={() => {
                setCategories(toggle(categories, value));
                form.clearError('categories');
              }}
            />
          ))}
        </div>
        {form.errors.categories && (
          <p role="alert" className="text-xs text-danger">
            {form.errors.categories}
          </p>
        )}
      </FieldGroup>
      <Button type="submit" variant="primary" disabled={form.isPending}>
        {form.isPending ? t('submitting') : t('submit')}
      </Button>
    </form>
  );
}
