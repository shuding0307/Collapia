'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

import {
  FACE_REQUIREMENTS,
  JOB_COUNTRY_OPTIONS,
  JOB_PLATFORMS,
  JOB_TYPES,
  PAY_TYPES,
  type JobFilters,
} from '@/entities/job';
import { LANGUAGE_CODES } from '@/shared/config/languages';
import { useLanguageLabel } from '@/shared/i18n';
import { Checkbox, Chip, FieldGroup, Input, Select } from '@/shared/ui';

interface Props {
  value: JobFilters;
  onChange: (next: JobFilters) => void;
  /** 같은 화면에 필터가 둘(PC 사이드바 · 모바일 시트) 있어 input id 가 겹치지 않게 한다 */
  idPrefix: string;
}

function toggle<T>(list: T[], item: T) {
  return list.includes(item) ? list.filter((value) => value !== item) : [...list, item];
}

// 달러 환산 금액 범위. 입력을 마칠 때(포커스 이동·Enter) 한 번만 적용한다.
function PayRange({ value, onChange, idPrefix }: Props) {
  const t = useTranslations('jobList.filter');
  const [min, setMin] = useState(value.minPay?.toString() ?? '');
  const [max, setMax] = useState(value.maxPay?.toString() ?? '');

  function commit() {
    const toNumber = (text: string) => (text.trim() === '' ? null : Math.max(0, Number(text)));
    const minPay = toNumber(min);
    const maxPay = toNumber(max);
    if (minPay === value.minPay && maxPay === value.maxPay) return;
    onChange({ ...value, minPay, maxPay });
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="grid grid-cols-2 gap-2">
        {(
          [
            ['min', min, setMin],
            ['max', max, setMax],
          ] as const
        ).map(([key, text, setText]) => (
          <Input
            key={key}
            id={`${idPrefix}-${key}`}
            type="number"
            inputMode="numeric"
            min={0}
            value={text}
            placeholder={t(key)}
            aria-label={t(key)}
            className="h-10 tabular-nums"
            onChange={(event) => setText(event.target.value)}
            onBlur={commit}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                commit();
              }
            }}
          />
        ))}
      </div>
      <p className="text-xs text-neutral-500">{t('payHint')}</p>
    </div>
  );
}

// PC 사이드바와 모바일 시트가 같이 쓰는 필터 입력 묶음. 값은 부모가 들고 있다.
export function JobFilterFields({ value, onChange, idPrefix }: Props) {
  const t = useTranslations('jobList.filter');
  const tJob = useTranslations('job');
  const locale = useLocale();
  const languageLabel = useLanguageLabel();
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });

  return (
    <div className="flex flex-col gap-6">
      <FieldGroup legend={t('sections.type')}>
        {JOB_TYPES.map((type) => (
          <Checkbox
            key={type}
            label={tJob(`type.${type}`)}
            checked={value.types.includes(type)}
            onChange={() => onChange({ ...value, types: toggle(value.types, type) })}
          />
        ))}
      </FieldGroup>

      <FieldGroup legend={t('sections.platform')}>
        <div className="flex flex-wrap gap-2">
          {JOB_PLATFORMS.map((platform) => (
            <Chip
              key={platform}
              label={tJob(`platform.${platform}`)}
              checked={value.platforms.includes(platform)}
              onChange={() => onChange({ ...value, platforms: toggle(value.platforms, platform) })}
            />
          ))}
        </div>
      </FieldGroup>

      <FieldGroup legend={t('sections.face')}>
        <div className="flex flex-wrap gap-2">
          {FACE_REQUIREMENTS.map((face) => (
            <Chip
              key={face}
              label={tJob(`face.${face}`)}
              checked={value.face === face}
              onChange={() => onChange({ ...value, face: value.face === face ? null : face })}
            />
          ))}
        </div>
      </FieldGroup>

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
          {JOB_COUNTRY_OPTIONS.map((code) => (
            <option key={code} value={code}>
              {regionNames.of(code)}
            </option>
          ))}
        </Select>
      </div>

      <FieldGroup legend={t('sections.pay')}>
        <div className="flex flex-wrap gap-2">
          {PAY_TYPES.map((payType) => (
            <Chip
              key={payType}
              label={tJob(`payType.${payType}`)}
              checked={value.payType === payType}
              onChange={() =>
                onChange({ ...value, payType: value.payType === payType ? null : payType })
              }
            />
          ))}
        </div>
        <PayRange
          key={`${value.minPay}-${value.maxPay}`}
          value={value}
          onChange={onChange}
          idPrefix={idPrefix}
        />
      </FieldGroup>

      <FieldGroup legend={t('sections.other')}>
        <Checkbox
          label={t('shipping')}
          checked={value.hasShipping}
          onChange={() => onChange({ ...value, hasShipping: !value.hasShipping })}
        />
        <Checkbox
          label={t('sampleOptional')}
          checked={value.sampleOptional}
          onChange={() => onChange({ ...value, sampleOptional: !value.sampleOptional })}
        />
        <Checkbox
          label={t('verifiedOnly')}
          checked={value.verifiedOnly}
          onChange={() => onChange({ ...value, verifiedOnly: !value.verifiedOnly })}
        />
        <Checkbox
          label={t('rollingOnly')}
          checked={value.rollingOnly}
          onChange={() => onChange({ ...value, rollingOnly: !value.rollingOnly })}
        />
      </FieldGroup>
    </div>
  );
}
