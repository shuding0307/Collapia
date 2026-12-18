'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { PASSWORD_MIN_LENGTH } from '@/shared/lib';
import { Button, Field, Input, Notice, PasswordInput, useTurnstile } from '@/shared/ui';

import { signUpWithEmail } from '../api/signUp.action';
import { type SignupConsents } from '../model/validate';

import { ConsentChecklist } from './ConsentChecklist';

const NO_CONSENTS: SignupConsents = {
  age14: false,
  terms: false,
  privacy: false,
  overseasTransfer: false,
  marketingUse: false,
  jobInfoEmail: false,
};

// 01 이메일 가입. 입력을 서버 액션이 다시 검증하고, 통과하면 온보딩(역할 선택)으로 간다.
export function SignupForm() {
  const t = useTranslations('signup.form');
  const tConsents = useTranslations('signup.consents');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [consents, setConsents] = useState<SignupConsents>(NO_CONSENTS);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [isPending, startTransition] = useTransition();
  const turnstile = useTurnstile();
  const tCaptcha = useTranslations('captcha');

  function clearError(...fields: string[]) {
    setErrors((current) => {
      const rest = { ...current };
      for (const field of fields) delete rest[field];
      return rest;
    });
  }

  function changeConsents(next: SignupConsents) {
    setConsents(next);
    clearError(
      ...Object.keys(next)
        .filter((key) => next[key as keyof SignupConsents])
        .map((key) => `consents.${key}`),
    );
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (turnstile.isEnabled && !turnstile.token) {
      setMessage(tCaptcha('required'));
      return;
    }
    startTransition(async () => {
      const result = await signUpWithEmail(
        { email, password, passwordConfirm, consents },
        turnstile.token,
      );
      // 성공하면 서버가 온보딩으로 이동시킨다. 여기까지 오면 실패다.
      if (result && !result.ok) {
        turnstile.reset();
        setErrors(result.fieldErrors ?? {});
        setMessage(result.message);
      }
    });
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="flex flex-col gap-5 rounded-card border border-neutral-200 bg-neutral-0 p-6"
    >
      {message && <Notice tone="warning">{message}</Notice>}
      {/* 카카오로 시작하기 버튼은 잠시 숨김 (수현, 2026-12-06). 다시 켤 때 startKakaoSignup 으로 버튼을 되살린다. */}
      <Field label={t('email')} htmlFor="signup-email" error={errors.email} isRequired>
        <Input
          id="signup-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          placeholder="name@example.com"
          onChange={(event) => {
            setEmail(event.target.value);
            clearError('email');
          }}
        />
      </Field>
      <Field label={t('password')} htmlFor="signup-password" error={errors.password} isRequired>
        <PasswordInput
          id="signup-password"
          autoComplete="new-password"
          value={password}
          placeholder={t('passwordPlaceholder', { min: PASSWORD_MIN_LENGTH })}
          onChange={(event) => {
            setPassword(event.target.value);
            clearError('password');
          }}
        />
      </Field>
      <Field
        label={t('passwordConfirm')}
        htmlFor="signup-password-confirm"
        error={errors.passwordConfirm}
        isRequired
      >
        <PasswordInput
          id="signup-password-confirm"
          autoComplete="new-password"
          value={passwordConfirm}
          onChange={(event) => {
            setPasswordConfirm(event.target.value);
            clearError('passwordConfirm');
          }}
        />
      </Field>
      <Notice>{tConsents('partyNotice')}</Notice>
      <ConsentChecklist value={consents} onChange={changeConsents} errors={errors} />
      {turnstile.widget}
      <Button type="submit" variant="primary" disabled={isPending}>
        {isPending ? t('submitting') : t('submit')}
      </Button>
    </form>
  );
}
