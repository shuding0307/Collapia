'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { Button, Field, Input, Notice, useTurnstile } from '@/shared/ui';

import { logInWithEmail } from '../api/logIn.action';

interface Props {
  next?: string;
}

// 로그인: 이메일 + 비밀번호. 입력을 서버 액션이 다시 검증하고, 통과하면 돌아갈 곳으로 간다.
export function LoginForm({ next }: Props) {
  const t = useTranslations('login.form');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [isPending, startTransition] = useTransition();
  const turnstile = useTurnstile();
  const tCaptcha = useTranslations('captcha');

  function clearError(field: string) {
    setErrors((current) => {
      const rest = { ...current };
      delete rest[field];
      return rest;
    });
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (turnstile.isEnabled && !turnstile.token) {
      setMessage(tCaptcha('required'));
      return;
    }
    startTransition(async () => {
      const result = await logInWithEmail({ email, password }, next, turnstile.token);
      // 성공하면 서버가 이동시킨다. 여기까지 오면 실패다.
      if (result && !result.ok) {
        turnstile.reset();
        setErrors(result.fieldErrors ?? {});
        setMessage(result.fieldErrors ? '' : result.message);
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
      <Field label={t('email')} htmlFor="login-email" error={errors.email}>
        <Input
          id="login-email"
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
      <Field label={t('password')} htmlFor="login-password" error={errors.password}>
        <Input
          id="login-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            clearError('password');
          }}
        />
      </Field>
      {turnstile.widget}
      <Button type="submit" variant="primary" disabled={isPending}>
        {isPending ? t('submitting') : t('submit')}
      </Button>
    </form>
  );
}
