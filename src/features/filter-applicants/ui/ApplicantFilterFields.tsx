'use client';

import { useLocale, useTranslations } from 'next-intl';

import {
  APPLICANT_LANGUAGE_OPTIONS,
  FACE_FILTERS,
  SAMPLE_FILTERS,
  type ApplicantFilters,
} from '@/entities/applicant';
import { Chip, FieldGroup, Select } from '@/shared/ui';

interface Props {
  value: ApplicantFilters;
  onChange: (next: ApplicantFilters) => void;
  idPrefix: string;
}

// 필터 입력 묶음: 얼굴 노출, 언어, 샘플 제출 여부. PC 상단 줄과 모바일 시트가 같이 쓴다.
export function ApplicantFilterFields({ value, onChange, idPrefix }: Props) {
  const t = useTranslations('applicants.filter');
  const locale = useLocale();
  const languageNames = new Intl.DisplayNames(locale, { type: 'language' });

  return (
    <div className="flex flex-col gap-4 md:flex-row md:flex-wrap md:items-end md:gap-6">
      <FieldGroup legend={t('face')}>
        <div className="flex flex-wrap gap-2">
          {FACE_FILTERS.map((face) => (
            <Chip
              key={face}
              label={t(`faceOptions.${face}`)}
              checked={value.face === face}
              onChange={() => onChange({ ...value, face: value.face === face ? null : face })}
            />
          ))}
        </div>
      </FieldGroup>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${idPrefix}-lang`} className="text-sm font-medium text-neutral-900">
          {t('language')}
        </label>
        <Select
          id={`${idPrefix}-lang`}
          value={value.language ?? ''}
          className="md:w-40"
          onChange={(event) => onChange({ ...value, language: event.target.value || null })}
        >
          <option value="">{t('all')}</option>
          {APPLICANT_LANGUAGE_OPTIONS.map((code) => (
            <option key={code} value={code}>
              {languageNames.of(code)}
            </option>
          ))}
        </Select>
      </div>
      <FieldGroup legend={t('sample')}>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_FILTERS.map((sample) => (
            <Chip
              key={sample}
              label={t(`sampleOptions.${sample}`)}
              checked={value.sample === sample}
              onChange={() =>
                onChange({ ...value, sample: value.sample === sample ? null : sample })
              }
            />
          ))}
        </div>
      </FieldGroup>
    </div>
  );
}
