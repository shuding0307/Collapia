'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { Link } from '@/shared/i18n';
import { Button, Notice } from '@/shared/ui';

import { resendSignupEmail } from '../api/signUp.action';

interface Props {
  email: string;
}

// 가입 뒤 "메일을 확인해 주세요" 안내: 메일의 링크를 누르면 인증되고 역할 선택으로 간다. 메일이 안 오면 다시 보낼 수 있다.
export function VerifyEmailPanel({ email }: Props) {
  const t = useTranslations('signup.verify');
  const [message, setMessage] = useState<{ tone: 'info' | 'warning'; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  function resend() {
    startTransition(async () => {
      const result = await resendSignupEmail(email);
      setMessage(
        result.ok ? { tone: 'info', text: t('resent') } : { tone: 'warning', text: result.message },
      );
    });
  }

  return (
    <div className="flex flex-col gap-4 rounded-card border border-neutral-200 bg-neutral-0 p-6">
      <Notice title={t('sentTitle')}>{t('sentBody', { email })}</Notice>
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      <div className="flex flex-wrap items-center gap-3">
        <Button disabled={isPending} onClick={resend}>
          {isPending ? t('resending') : t('resend')}
        </Button>
        <Link href="/signup" className="text-sm text-neutral-900 underline underline-offset-4">
          {t('wrongEmail')}
        </Link>
      </div>
    </div>
  );
}
