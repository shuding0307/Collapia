'use client';

import { useTranslations } from 'next-intl';

import { OTHER_COUNTRY, COUNTRY_TEXT_MAX } from '../config/other-country';
import { Input } from './Input';
import { Select } from './Select';

interface Props {
  id: string;
  /** 국가 코드. 목록에 없어 직접 적는 경우는 OTHER_COUNTRY */
  country: string;
  /** 직접 적은 국가명 (country 가 OTHER_COUNTRY 일 때) */
  countryText: string;
  options: readonly { value: string; label: string }[];
  disabled?: boolean;
  onChange: (next: { country: string; countryText: string }) => void;
}

// 국가 선택: 목록 맨 아래의 "직접 입력"을 고르면 국가명을 적는 칸이 나온다.
export function CountrySelect({ id, country, countryText, options, disabled, onChange }: Props) {
  const t = useTranslations('common.country');
  const isOther = country === OTHER_COUNTRY;

  return (
    <div className="flex flex-col gap-2">
      <Select
        id={id}
        value={country}
        disabled={disabled}
        onChange={(event) => onChange({ country: event.target.value, countryText })}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
        <option value={OTHER_COUNTRY}>{t('other')}</option>
      </Select>
      {isOther && (
        <Input
          id={`${id}-text`}
          value={countryText}
          maxLength={COUNTRY_TEXT_MAX}
          disabled={disabled}
          placeholder={t('textPlaceholder')}
          aria-label={t('textLabel')}
          onChange={(event) => onChange({ country, countryText: event.target.value })}
        />
      )}
    </div>
  );
}
