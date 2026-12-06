'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

import {
  CREATOR_CATEGORIES,
  PROFILE_COUNTRY_OPTIONS,
  PROFILE_LANGUAGE_OPTIONS,
  type CreatorProfile,
  type FaceVisibility,
} from '@/entities/creator';
import { useRouter } from '@/shared/i18n';
import { toMajorUnits, type CurrencyCode } from '@/shared/lib';
import { Avatar, Chip, Field, FieldGroup, Input, Select, Textarea } from '@/shared/ui';

import { saveBasicInfo } from '../api/updateCreatorProfile.action';
import { useSectionSave } from '../model/useSectionSave';
import { LIMITS } from '../model/validate';

import { ProfileSection } from './ProfileSection';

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
  const languageNames = new Intl.DisplayNames(locale, { type: 'language' });
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });

  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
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
  const form = useSectionSave(
    () =>
      saveBasicInfo({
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
      }),
    () => router.refresh(),
  );
  const errors = form.fieldErrors;

  return (
    <ProfileSection
      id="profile-basic"
      title={t('title')}
      save={{
        onSave: form.save,
        isPending: form.isPending,
        status: form.status,
        message: form.message,
      }}
    >
      <div className="flex items-center gap-4">
        {photoUrl ? (
          <span
            role="img"
            aria-label={t('photoPreview')}
            className="size-20 shrink-0 rounded-full bg-neutral-100 bg-cover bg-center"
            style={{ backgroundImage: `url(${photoUrl})` }}
          />
        ) : (
          <Avatar name={displayName || profile.displayName} size="xl" />
        )}
        <div className="flex flex-col gap-1.5">
          {/* 업로드는 4단계 업로드 파이프라인에서 붙인다. 지금은 고른 사진을 이 화면에서만 미리 본다. */}
          <label className="inline-flex h-9 w-fit cursor-pointer items-center rounded-control border border-neutral-200 bg-neutral-0 px-3 text-sm font-medium text-neutral-900 transition-colors hover:border-neutral-300 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent">
            {t('photoChange')}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) setPhotoUrl(URL.createObjectURL(file));
                form.reset();
              }}
            />
          </label>
          <p className="text-xs text-neutral-500">{t('photoHint')}</p>
        </div>
      </div>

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
          <div className="flex flex-wrap gap-2">
            {PROFILE_LANGUAGE_OPTIONS.map((code) => (
              <Chip
                key={code}
                label={languageNames.of(code)}
                checked={languages.includes(code)}
                onChange={() => setLanguages(toggle(languages, code))}
              />
            ))}
          </div>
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
