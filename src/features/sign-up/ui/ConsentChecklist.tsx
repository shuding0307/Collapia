'use client';

import { useTranslations } from 'next-intl';

import { Link } from '@/shared/i18n';
import { Checkbox } from '@/shared/ui';

import type { SignupConsents } from '../model/validate';

interface Props {
  value: SignupConsents;
  onChange: (next: SignupConsents) => void;
  errors: Record<string, string>;
}

interface Row {
  key: keyof SignupConsents;
  kind: 'required' | 'optional';
  href?: string;
  hint?: boolean;
}

const ROWS: Row[] = [
  { key: 'age14', kind: 'required' },
  { key: 'terms', kind: 'required', href: '/terms' },
  { key: 'privacy', kind: 'required', href: '/privacy' },
  { key: 'overseasTransfer', kind: 'required', href: '/privacy#overseas' },
  { key: 'jobInfoEmail', kind: 'optional', hint: true },
  { key: 'marketingUse', kind: 'optional', href: '/privacy#marketing' },
];

// 약관 동의: 전체 동의(선택 포함), 필수 4개, 선택 2개. 광고·이벤트 이메일은 MVP 에서 받지 않는다.
export function ConsentChecklist({ value, onChange, errors }: Props) {
  const t = useTranslations('signup.consents');
  const isAll = ROWS.every((row) => value[row.key]);

  function setAll(checked: boolean) {
    onChange(
      Object.fromEntries(ROWS.map((row) => [row.key, checked])) as unknown as SignupConsents,
    );
  }

  return (
    <fieldset className="flex flex-col gap-3 rounded-card border border-neutral-200 p-4">
      <legend className="px-1 text-sm font-medium text-neutral-900">{t('legend')}</legend>
      <Checkbox
        label={<span className="font-semibold">{t('all')}</span>}
        checked={isAll}
        onChange={(event) => setAll(event.target.checked)}
      />
      <div className="h-px bg-neutral-200" />
      {ROWS.map((row, index) => (
        <div key={row.key} className="flex flex-col gap-1">
          {index === 4 && <div className="mb-2 h-px bg-neutral-200" />}
          <div className="flex items-start justify-between gap-3">
            <Checkbox
              label={`[${t(row.kind)}] ${t(`items.${row.key}.label`)}`}
              description={row.hint ? t('items.jobInfoEmail.hint') : undefined}
              checked={value[row.key]}
              aria-invalid={errors[`consents.${row.key}`] ? true : undefined}
              onChange={(event) => onChange({ ...value, [row.key]: event.target.checked })}
            />
            {row.href && (
              <Link
                href={row.href}
                target="_blank"
                className="shrink-0 text-sm text-neutral-600 underline underline-offset-2 hover:text-neutral-900"
              >
                {t('view')}
              </Link>
            )}
          </div>
          {errors[`consents.${row.key}`] && (
            <p role="alert" className="pl-6 text-xs text-danger">
              {errors[`consents.${row.key}`]}
            </p>
          )}
        </div>
      ))}
    </fieldset>
  );
}
