'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

import { PROFILE_COUNTRY_OPTIONS } from '@/entities/creator';
import { MANAGER_SPECIALTIES, type ManagerProfile, type ManagerType } from '@/entities/manager';
import { useRouter } from '@/shared/i18n';
import { useSectionSave } from '@/shared/lib';
import {
  AvatarUploader,
  Chip,
  Field,
  FieldGroup,
  Input,
  LanguageSelect,
  ProfileSection,
} from '@/shared/ui';

import { saveManagerAvatar, saveManagerProfile } from '../api/updateManagerProfile.action';
import { MANAGER_LIMITS } from '../model/validate';

interface Props {
  manager: ManagerProfile;
}

const TYPES: ManagerType[] = ['individual', 'agency'];

function toggle(list: string[], item: string) {
  return list.includes(item) ? list.filter((value) => value !== item) : [...list, item];
}

// 매니저·에이전시 프로필 편집 (spec/profiles.md 04): 사진, 이름, 소속 에이전시, 유형, 활동 국가·언어, 전문 분야. 한 번에 저장한다.
export function ManagerProfileEditor({ manager }: Props) {
  const t = useTranslations('editManagerProfile');
  const tSpecialty = useTranslations('manager.specialty');
  const locale = useLocale();
  const router = useRouter();
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });

  const [displayName, setDisplayName] = useState(manager.name);
  const [agencyName, setAgencyName] = useState(manager.agencyName ?? '');
  const [type, setType] = useState<ManagerType>(manager.type);
  const [countries, setCountries] = useState<string[]>(manager.countries);
  const [languages, setLanguages] = useState<string[]>(manager.languages);
  const [specialties, setSpecialties] = useState<string[]>(manager.specialties);

  // 이름이 헤더(프로필 메뉴)에도 쓰여서 저장하면 새로 읽는다.
  const input = { displayName, agencyName, type, countries, languages, specialties };
  const form = useSectionSave(
    () => saveManagerProfile(input),
    () => router.refresh(),
    input,
  );
  const errors = form.fieldErrors;

  return (
    <ProfileSection
      id="manager-basic"
      title={t('title')}
      description={t('description')}
      save={{
        onSave: form.save,
        isPending: form.isPending,
        isDirty: form.isDirty,
        status: form.status,
        message: form.message,
      }}
    >
      <AvatarUploader
        name={displayName || manager.name}
        avatarUrl={manager.avatarUrl ?? null}
        onSave={saveManagerAvatar}
      />

      <div className="grid gap-4 md:grid-cols-2">
        <Field
          label={t('displayName')}
          htmlFor="manager-name"
          error={errors.displayName}
          isRequired
        >
          <Input
            id="manager-name"
            value={displayName}
            maxLength={MANAGER_LIMITS.displayName}
            onChange={(event) => {
              setDisplayName(event.target.value);
              form.reset();
            }}
          />
        </Field>
        <Field
          label={t('agencyName')}
          htmlFor="manager-agency"
          error={errors.agencyName}
          hint={t('agencyHint')}
        >
          <Input
            id="manager-agency"
            value={agencyName}
            maxLength={MANAGER_LIMITS.agencyName}
            onChange={(event) => {
              setAgencyName(event.target.value);
              form.reset();
            }}
          />
        </Field>
      </div>

      <FieldGroup legend={t('type')}>
        <div className="flex flex-wrap gap-2">
          {TYPES.map((value) => (
            <Chip
              key={value}
              type="radio"
              name="manager-type"
              label={t(`types.${value}`)}
              checked={type === value}
              onChange={() => {
                setType(value);
                form.reset();
              }}
            />
          ))}
        </div>
      </FieldGroup>

      <FieldGroup legend={t('countries')}>
        <div className="flex flex-wrap gap-2">
          {PROFILE_COUNTRY_OPTIONS.map((code) => (
            <Chip
              key={code}
              label={regionNames.of(code) ?? code}
              checked={countries.includes(code)}
              onChange={() => {
                setCountries(toggle(countries, code));
                form.reset();
              }}
            />
          ))}
        </div>
        {errors.countries && (
          <p role="alert" className="text-xs text-danger">
            {errors.countries}
          </p>
        )}
      </FieldGroup>

      <FieldGroup legend={t('languages')}>
        <LanguageSelect
          value={languages}
          hasError={Boolean(errors.languages)}
          onChange={(next) => {
            setLanguages(next);
            form.reset();
          }}
        />
        {errors.languages && (
          <p role="alert" className="text-xs text-danger">
            {errors.languages}
          </p>
        )}
      </FieldGroup>

      <FieldGroup legend={t('specialties')}>
        <div className="flex flex-wrap gap-2">
          {MANAGER_SPECIALTIES.map((value) => (
            <Chip
              key={value}
              label={tSpecialty(value)}
              checked={specialties.includes(value)}
              onChange={() => {
                setSpecialties(toggle(specialties, value));
                form.reset();
              }}
            />
          ))}
        </div>
        {errors.specialties && (
          <p role="alert" className="text-xs text-danger">
            {errors.specialties}
          </p>
        )}
      </FieldGroup>
    </ProfileSection>
  );
}
