'use client';

import { useTranslations } from 'next-intl';

import {
  BASE_LANGUAGES,
  LANGUAGE_LIMITS,
  SUGGESTED_LANGUAGES,
  languageKey,
} from '../config/languages';
import { useLanguageLabel } from '../i18n';

import { Chip } from './Chip';
import { CreatableCombobox } from './CreatableCombobox';
import { RemovableChip } from './RemovableChip';

// 목록 언어 코드에만 쓴다 (직접 입력한 글자를 넣으면 오류가 난다).
const ALIAS_LOCALES = ['ko', 'en'].map(
  (locale) => new Intl.DisplayNames(locale, { type: 'language' }),
);

interface Props {
  /** 고른 언어 (코드 또는 직접 입력한 글자) */
  value: string[];
  onChange: (next: string[]) => void;
  hasError?: boolean;
}

// 사용 언어 입력: 영어·한국어는 칩으로 켜고 끄고, 그 밖의 언어는 입력창에서 후보를 고르거나 직접 적어 추가한다.
// 추가한 언어는 칩 줄에 x 로 뺄 수 있는 칩으로 붙는다. 값 형식은 shared/config/languages.
export function LanguageSelect({ value, onChange, hasError = false }: Props) {
  const t = useTranslations('languageInput');
  const labelOf = useLanguageLabel();
  const isFull = value.length >= LANGUAGE_LIMITS.maxItems;
  const chosen = new Set(value.map(languageKey));
  const extras = value.filter((item) => !(BASE_LANGUAGES as readonly string[]).includes(item));
  const options = SUGGESTED_LANGUAGES.filter((code) => !chosen.has(code)).map((code) => ({
    value: code,
    label: labelOf(code),
  }));

  function add(item: string) {
    const key = languageKey(item);
    if (!key || chosen.has(key) || isFull) return;
    onChange([...value, item]);
  }

  // 직접 적은 글자가 목록 언어의 코드나 이름(화면 언어와 한국어·영어 이름 모두)과 같으면 코드로 저장한다
  // (예: "일본어" · "Japanese" → ja).
  function addTyped(text: string) {
    const key = languageKey(text);
    const known = [...BASE_LANGUAGES, ...SUGGESTED_LANGUAGES].find((code) =>
      [code, labelOf(code), ...ALIAS_LOCALES.map((names) => names.of(code) ?? '')].some(
        (name) => languageKey(name) === key,
      ),
    );
    add(known ?? text.trim());
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {BASE_LANGUAGES.map((code) => {
          const isChecked = value.includes(code);
          return (
            <Chip
              key={code}
              label={labelOf(code)}
              checked={isChecked}
              disabled={!isChecked && isFull}
              onChange={() =>
                onChange(isChecked ? value.filter((item) => item !== code) : [...value, code])
              }
            />
          );
        })}
        {extras.map((item) => (
          <RemovableChip
            key={item}
            label={labelOf(item)}
            removeLabel={t('remove', { language: labelOf(item) })}
            onRemove={() => onChange(value.filter((other) => other !== item))}
          />
        ))}
      </div>
      <CreatableCombobox
        options={options}
        onSelect={add}
        onCreate={addTyped}
        label={t('otherLabel')}
        placeholder={t('placeholder')}
        createLabel={(text) => t('addCustom', { value: text })}
        maxLength={LANGUAGE_LIMITS.maxLength}
        isDisabled={isFull}
        hasError={hasError}
        className="max-w-xs"
      />
      {isFull && (
        <p className="text-xs text-neutral-500">
          {t('limitReached', { max: LANGUAGE_LIMITS.maxItems })}
        </p>
      )}
    </div>
  );
}
