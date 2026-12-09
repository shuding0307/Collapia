'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { Button, Notice } from '@/shared/ui';

import { verifyMfaCode } from '../api/mfa.action';
import { MfaCodeField } from './MfaCodeField';

interface Props {
  next?: string;
}

// 로그인 뒤 MFA 확인: 인증 앱의 6자리 숫자. 맞으면 서버가 돌아갈 곳으로 이동시킨다.
export function MfaChallengeForm({ next }: Props) {
  const t = useTranslations('mfa.challenge');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isPending, startTransition] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await verifyMfaCode(code, next);
      if (result && !result.ok) {
        setError(result.fieldErrors?.code ?? '');
        setMessage(result.fieldErrors ? '' : result.message);
      }
    });
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex flex-col gap-5 rounded-card border border-neutral-200 bg-neutral-0 p-6"
    >
      {message && <Notice tone="warning">{message}</Notice>}
      <MfaCodeField
        id="mfa-challenge-code"
        value={code}
        error={error}
        onChange={(value) => {
          setCode(value);
          setError('');
        }}
      />
      <Button type="submit" variant="primary" disabled={isPending}>
        {isPending ? t('submitting') : t('submit')}
      </Button>
    </form>
  );
}
