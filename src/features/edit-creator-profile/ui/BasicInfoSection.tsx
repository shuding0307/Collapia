'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

import {
  CREATOR_CATEGORIES,
  PROFILE_COUNTRY_OPTIONS,
  type CreatorProfile,
  type FaceVisibility,
} from '@/entities/creator';
import { CREATOR_RATE_ENABLED } from '@/shared/config/features';
import { useRouter } from '@/shared/i18n';
import { toMajorUnits, type CurrencyCode, useSectionSave } from '@/shared/lib';
import {
  AvatarUploader,
  Chip,
  Field,
  FieldGroup,
  Input,
  LanguageSelect,
  ProfileSection,
  Select,
  Textarea,
} from '@/shared/ui';

import { saveAvatar, saveBasicInfo } from '../api/updateCreatorProfile.action';
import { LIMITS } from '../model/validate';

interface Props {
  profile: CreatorProfile;
}

const FACE_OPTIONS: FaceVisibility[] = ['yes', 'no', 'any'];
const CURRENCIES: CurrencyCode[] = ['USD', 'KRW', 'EUR'];

function toggle(list: string[], item: string) {
  return list.includes(item) ? list.filter((value) => value !== item) : [...list, item];
}

// 기본 정보: 사진, 활동명, 한 줄 소개, 국가, 언어, 얼굴 노출, 희망 단가, 카테고리, 프로필 주소 (spec/profiles.md 02).
export function BasicInfoSection({ profile }: Props) {
  const t = useTranslations('editProfile.basic');
  const tCategory = useTranslations('editProfile.categories');
  const locale = useLocale();
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [headline, setHeadline] = useState(profile.headline);
  const [bio, setBio] = useState(profile.bio);
  const [country, setCountry] = useState(profile.country);
  const [languages, setLanguages] = useState<string[]>(profile.languages);
  const [face, setFace] = useState<FaceVisibility>(profile.faceVisibility);
  const [rateAmount, setRateAmount] = useState(
    profile.rate ? String(toMajorUnits(profile.rate.amount, profile.rate.currency)) : '',
  );
  const [currency, setCurrency] = useState<CurrencyCode>(profile.rate?.currency ?? 'USD');
  const [categories, setCategories] = useState<string[]>(profile.categories);
  const [handle, setHandle] = useState(profile.handle);

  const router = useRouter();
  // 활동명·프로필 주소가 헤더(프로필 메뉴)에도 쓰여서 저장하면 새로 읽는다.
  const input = {
    displayName,
    headline,
    bio,
    country,
    languages,
    faceVisibility: face,
    rateAmount,
    currency,
    categories,
    handle,
  };
  const form = useSectionSave(
    () => saveBasicInfo(input),
    () => router.refresh(),
    input,
  );
  const errors = form.fieldErrors;

  return (
    <ProfileSection
      id="profile-basic"
      title={t('title')}
      save={{
        onSave: form.save,
        isPending: form.isPending,
        isDirty: form.isDirty,
        status: form.status,
        message: form.message,
      }}
    >
      <AvatarUploader
        name={displayName || profile.displayName}
        avatarUrl={profile.avatarUrl}
        onSave={saveAvatar}
      />

      <div className="grid gap-4 md:grid-cols-2">
        <Field
          label={t('displayName')}
          htmlFor="basic-display-name"
          error={errors.displayName}
          isRequired
        >
          <Input
            id="basic-display-name"
            value={displayName}
            maxLength={LIMITS.displayName}
            onChange={(event) => {
              setDisplayName(event.target.value);
              form.reset();
            }}
          />
        </Field>
        <Field
          label={t('headline')}
          htmlFor="basic-headline"
          error={errors.headline}
          hint={t('headlineHint', { max: LIMITS.headline })}
        >
          <Input
            id="basic-headline"
            value={headline}
            maxLength={LIMITS.headline}
            onChange={(event) => {
              setHeadline(event.target.value);
              form.reset();
            }}
          />
        </Field>
        <Field
          label={t('bio')}
          htmlFor="basic-bio"
          error={errors.bio}
          hint={t('bioCount', { count: bio.length, max: LIMITS.bio })}
          className="md:col-span-2"
        >
          <Textarea
            id="basic-bio"
            rows={4}
            value={bio}
            maxLength={LIMITS.bio}
            placeholder={t('bioPlaceholder')}
            onChange={(event) => {
              setBio(event.target.value);
              form.reset();
            }}
          />
        </Field>

        <Field label={t('country')} htmlFor="basic-country" error={errors.country} isRequired>
          <Select
            id="basic-country"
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

        <FieldGroup legend={t('languages')}>
          <LanguageSelect
            value={languages}
            hasError={Boolean(errors.languages)}
            onChange={setLanguages}
          />
          {errors.languages && (
            <p role="alert" className="text-xs text-danger">
              {errors.languages}
            </p>
          )}
        </FieldGroup>

        <FieldGroup legend={t('face')}>
          <div className="flex flex-wrap gap-2">
            {FACE_OPTIONS.map((value) => (
              <Chip
                key={value}
                type="radio"
                name="basic-face"
                label={t(`faceOptions.${value}`)}
                checked={face === value}
                onChange={() => setFace(value)}
              />
            ))}
          </div>
        </FieldGroup>

        {CREATOR_RATE_ENABLED && (
          <Field
            label={t('rate')}
            htmlFor="basic-rate"
            error={errors.rateAmount}
            hint={t('rateHint')}
          >
            <div className="grid grid-cols-[1fr_6rem] gap-2">
              <Input
                id="basic-rate"
                type="number"
                inputMode="decimal"
                min={0}
                value={rateAmount}
                className="tabular-nums"
                onChange={(event) => {
                  setRateAmount(event.target.value);
                  form.reset();
                }}
              />
              <Select
                aria-label={t('currency')}
                value={currency}
                onChange={(event) => setCurrency(event.target.value as CurrencyCode)}
              >
                {CURRENCIES.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </Select>
            </div>
          </Field>
        )}
      </div>

      <FieldGroup legend={t('categories')}>
        <div className="flex flex-wrap gap-2">
          {CREATOR_CATEGORIES.map((value) => (
            <Chip
              key={value}
              label={tCategory(value)}
              checked={categories.includes(value)}
              onChange={() => setCategories(toggle(categories, value))}
            />
          ))}
        </div>
        {errors.categories && (
          <p role="alert" className="text-xs text-danger">
            {errors.categories}
          </p>
        )}
      </FieldGroup>

      <Field
        label={t('handle')}
        htmlFor="basic-handle"
        error={errors.handle}
        hint={t('handleHint', {
          min: LIMITS.handleMin,
          max: LIMITS.handleMax,
          days: LIMITS.handleLockDays,
        })}
      >
        <div className="flex items-center gap-2">
          <span className="text-sm text-neutral-500">/creators/</span>
          <Input
            id="basic-handle"
            value={handle}
            maxLength={LIMITS.handleMax}
            autoCapitalize="none"
            spellCheck={false}
            className="max-w-xs"
            onChange={(event) => {
              setHandle(event.target.value.toLowerCase());
              form.reset();
            }}
          />
        </div>
      </Field>
    </ProfileSection>
  );
}
