'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { Button, Field, Input, Notice, useTurnstile } from '@/shared/ui';

import { requestPasswordReset } from '../api/resetPassword.action';
import { RESET_LINK_HOURS } from '../model/validate';

// 비밀번호 찾기: 가입한 이메일을 적으면 재설정 링크를 메일로 보낸다.
export function ForgotPasswordForm() {
  const t = useTranslations('resetPassword.forgot');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [isPending, startTransition] = useTransition();
  const turnstile = useTurnstile();
  const tCaptcha = useTranslations('captcha');

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (turnstile.isEnabled && !turnstile.token) {
      setError(tCaptcha('required'));
      return;
    }
    startTransition(async () => {
      const result = await requestPasswordReset(email, turnstile.token);
      turnstile.reset();
      if (result.ok) {
        setSentTo(email.trim());
        setError('');
      } else {
        setError(result.fieldErrors?.email ?? result.message);
      }
    });
  }

  if (sentTo) {
    return (
      <div className="flex flex-col gap-4 rounded-card border border-neutral-200 bg-neutral-0 p-6">
        <Notice title={t('sentTitle')}>
          {t('sentBody', { email: sentTo, hours: RESET_LINK_HOURS })}
        </Notice>
        <button
          type="button"
          onClick={() => setSentTo('')}
          className="w-fit text-sm text-neutral-900 underline underline-offset-4"
        >
          {t('resend')}
        </button>
      </div>
    );
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex flex-col gap-5 rounded-card border border-neutral-200 bg-neutral-0 p-6"
    >
      <Field label={t('email')} htmlFor="forgot-email" error={error}>
        <Input
          id="forgot-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          placeholder="name@example.com"
          onChange={(event) => {
            setEmail(event.target.value);
            setError('');
          }}
        />
      </Field>
      {turnstile.widget}
      <Button type="submit" variant="primary" disabled={isPending}>
        {isPending ? t('sending') : t('submit')}
      </Button>
    </form>
  );
}
