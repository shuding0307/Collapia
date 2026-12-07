'use client';

import { useLocale, useTranslations } from 'next-intl';

import {
  CREATOR_CATEGORIES,
  FACE_FILTERS,
  PROFILE_COUNTRY_OPTIONS,
  SOCIAL_PLATFORMS,
  type CreatorSearchFilters,
} from '@/entities/creator';
import { LANGUAGE_CODES } from '@/shared/config/languages';
import { useLanguageLabel } from '@/shared/i18n';
import { Chip, FieldGroup, Select } from '@/shared/ui';

interface Props {
  value: CreatorSearchFilters;
  onChange: (next: CreatorSearchFilters) => void;
  /** 같은 화면에 필터가 둘(PC 사이드바 · 모바일 시트) 있어 input id 가 겹치지 않게 한다 */
  idPrefix: string;
}

function toggle<T>(list: T[], item: T) {
  return list.includes(item) ? list.filter((value) => value !== item) : [...list, item];
}

// PC 사이드바와 모바일 시트가 같이 쓰는 필터 입력 묶음: 카테고리, 플랫폼, 거주 국가, 언어, 얼굴 노출. 값은 부모가 들고 있다.
export function CreatorFilterFields({ value, onChange, idPrefix }: Props) {
  const t = useTranslations('creatorSearch.filter');
  const tCategory = useTranslations('editProfile.categories');
  const tPlatform = useTranslations('job.platform');
  const locale = useLocale();
  const languageLabel = useLanguageLabel();
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });

  return (
    <div className="flex flex-col gap-6">
      <FieldGroup legend={t('sections.category')}>
        <div className="flex flex-wrap gap-2">
          {CREATOR_CATEGORIES.map((category) => (
            <Chip
              key={category}
              label={tCategory(category)}
              checked={value.categories.includes(category)}
              onChange={() =>
                onChange({ ...value, categories: toggle(value.categories, category) })
              }
            />
          ))}
        </div>
      </FieldGroup>

      <FieldGroup legend={t('sections.platform')}>
        <div className="flex flex-wrap gap-2">
          {SOCIAL_PLATFORMS.map((platform) => (
            <Chip
              key={platform}
              label={tPlatform(platform)}
              checked={value.platforms.includes(platform)}
              onChange={() => onChange({ ...value, platforms: toggle(value.platforms, platform) })}
            />
          ))}
        </div>
      </FieldGroup>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${idPrefix}-country`} className="text-sm font-medium text-neutral-900">
          {t('sections.country')}
        </label>
        <Select
          id={`${idPrefix}-country`}
          value={value.country ?? ''}
          onChange={(event) => onChange({ ...value, country: event.target.value || null })}
        >
          <option value="">{t('all')}</option>
          {PROFILE_COUNTRY_OPTIONS.map((code) => (
            <option key={code} value={code}>
              {regionNames.of(code)}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${idPrefix}-language`} className="text-sm font-medium text-neutral-900">
          {t('sections.language')}
        </label>
        <Select
          id={`${idPrefix}-language`}
          value={value.language ?? ''}
          onChange={(event) => onChange({ ...value, language: event.target.value || null })}
        >
          <option value="">{t('all')}</option>
          {LANGUAGE_CODES.map((code) => (
            <option key={code} value={code}>
              {languageLabel(code)}
            </option>
          ))}
        </Select>
      </div>

      <FieldGroup legend={t('sections.face')}>
        <div className="flex flex-wrap gap-2">
          {FACE_FILTERS.map((face) => (
            <Chip
              key={face}
              label={t(`face.${face}`)}
              checked={value.face === face}
              onChange={() => onChange({ ...value, face: value.face === face ? null : face })}
            />
          ))}
        </div>
      </FieldGroup>
    </div>
  );
}
