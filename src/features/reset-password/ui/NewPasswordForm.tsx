'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { PASSWORD_MIN_LENGTH } from '@/shared/lib';
import { Button, Field, Input, Notice } from '@/shared/ui';

import { updatePassword } from '../api/resetPassword.action';

// 새 비밀번호 정하기 (재설정 메일의 링크로 들어온 화면).
export function NewPasswordForm() {
  const t = useTranslations('resetPassword.reset');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [isPending, startTransition] = useTransition();

  function clear(field: string) {
    setErrors((current) => {
      const rest = { ...current };
      delete rest[field];
      return rest;
    });
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await updatePassword(password, confirm);
      // 성공하면 서버가 로그인 화면으로 이동시킨다. 여기까지 오면 실패다.
      if (result && !result.ok) {
        setErrors(result.fieldErrors ?? {});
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
      <Field label={t('password')} htmlFor="reset-password" error={errors.password}>
        <Input
          id="reset-password"
          type="password"
          autoComplete="new-password"
          value={password}
          placeholder={t('passwordPlaceholder', { min: PASSWORD_MIN_LENGTH })}
          onChange={(event) => {
            setPassword(event.target.value);
            clear('password');
          }}
        />
      </Field>
      <Field
        label={t('passwordConfirm')}
        htmlFor="reset-password-confirm"
        error={errors.passwordConfirm}
      >
        <Input
          id="reset-password-confirm"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(event) => {
            setConfirm(event.target.value);
            clear('passwordConfirm');
          }}
        />
      </Field>
      <p className="text-xs text-neutral-500">{t('hint')}</p>
      <Button type="submit" variant="primary" disabled={isPending}>
        {isPending ? t('saving') : t('submit')}
      </Button>
    </form>
  );
}
