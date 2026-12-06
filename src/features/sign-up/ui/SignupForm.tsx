'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { PASSWORD_MIN_LENGTH } from '@/shared/lib';
import { Button, buttonStyles, Field, Input, Notice, TextDivider } from '@/shared/ui';

import { signUpWithEmail, startKakaoSignup } from '../api/signUp.action';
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

  function handleKakao() {
    startTransition(async () => {
      const result = await startKakaoSignup(consents);
      // 성공하면 서버가 카카오로 이동시킨다. 여기까지 오면 실패다.
      if (result && !result.ok) {
        setErrors(result.fieldErrors ?? {});
        setMessage(result.fieldErrors ? t('kakaoNeedsConsent') : result.message);
      }
    });
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await signUpWithEmail({ email, password, passwordConfirm, consents });
      // 성공하면 서버가 온보딩으로 이동시킨다. 여기까지 오면 실패다.
      if (result && !result.ok) {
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
      <button
        type="button"
        disabled={isPending}
        onClick={handleKakao}
        className={buttonStyles({ isFullWidth: true })}
      >
        {t('kakao')}
      </button>
      <TextDivider>{t('orEmail')}</TextDivider>
      <Field label={t('email')} htmlFor="signup-email" error={errors.email}>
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
      <Field label={t('password')} htmlFor="signup-password" error={errors.password}>
        <Input
          id="signup-password"
          type="password"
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
      >
        <Input
          id="signup-password-confirm"
          type="password"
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
      <Button type="submit" variant="primary" disabled={isPending}>
        {isPending ? t('submitting') : t('submit')}
      </Button>
    </form>
  );
}
