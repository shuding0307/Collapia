'use client';

import { useTranslations } from 'next-intl';

import { Field, Input } from '@/shared/ui';

interface Props {
  id: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}

// 인증 앱의 6자리 숫자 입력 (모바일에서 숫자 키패드, 자동 완성 지원)
export function MfaCodeField({ id, value, error, onChange }: Props) {
  const t = useTranslations('mfa.code');
  return (
    <Field label={t('label')} htmlFor={id} error={error} hint={t('hint')}>
      <Input
        id={id}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={7}
        value={value}
        placeholder="000000"
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );
}
