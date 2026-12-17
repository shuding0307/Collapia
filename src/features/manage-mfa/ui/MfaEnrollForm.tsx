'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { useRouter } from '@/shared/i18n';
import { Button, Notice } from '@/shared/ui';

import {
  confirmMfaEnroll,
  skipMfaSetup,
  startMfaEnroll,
  type MfaEnrollment,
} from '../api/mfa.action';
import { MfaCodeField } from './MfaCodeField';

interface Props {
  /** 등록을 마치면 이동할 곳 */
  next: string;
  /** 회사 대표는 나중에 할 수 있다. 관리자는 필수라 false */
  canSkip?: boolean;
}

// 인증 앱 등록: ① 시작 → QR 코드(또는 직접 입력 키) ② 앱에 뜬 6자리 숫자로 확인.
export function MfaEnrollForm({ next, canSkip = false }: Props) {
  const t = useTranslations('mfa.setup');
  const router = useRouter();
  const [enrollment, setEnrollment] = useState<MfaEnrollment | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isPending, startTransition] = useTransition();

  function start() {
    startTransition(async () => {
      const result = await startMfaEnroll();
      if (result.ok) {
        setEnrollment(result.data);
        setMessage('');
      } else {
        setMessage(result.message);
      }
    });
  }

  function skip() {
    startTransition(async () => {
      const result = await skipMfaSetup();
      if (result.ok) {
        router.replace(next);
        router.refresh();
      } else {
        setMessage(result.message);
      }
    });
  }

  const skipButton = canSkip && (
    <div className="flex flex-col gap-1">
      <Button disabled={isPending} onClick={skip}>
        {t('skip')}
      </Button>
      <p className="text-xs text-neutral-500">{t('skipHint')}</p>
    </div>
  );

  function confirm(event: React.FormEvent) {
    event.preventDefault();
    if (!enrollment) return;
    startTransition(async () => {
      const result = await confirmMfaEnroll(enrollment.factorId, code);
      if (result.ok) {
        router.replace(next);
        router.refresh();
      } else {
        setError(result.fieldErrors?.code ?? result.message);
      }
    });
  }

  if (!enrollment) {
    return (
      <div className="flex flex-col gap-4 rounded-card border border-neutral-200 bg-neutral-0 p-6">
        {message && <Notice tone="warning">{message}</Notice>}
        <Button variant="primary" disabled={isPending} onClick={start}>
          {isPending ? t('starting') : t('start')}
        </Button>
        {skipButton}
      </div>
    );
  }

  return (
    <form
      noValidate
      onSubmit={confirm}
      className="flex flex-col gap-5 rounded-card border border-neutral-200 bg-neutral-0 p-6"
    >
      <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm text-neutral-700">
        <li>{t('step1')}</li>
        <li>{t('step2')}</li>
        <li>{t('step3')}</li>
      </ol>
      {/* eslint-disable-next-line @next/next/no-img-element -- 서버가 만든 SVG 데이터 주소라 최적화할 것이 없다 */}
      <img
        src={enrollment.qrCode}
        alt={t('qrAlt')}
        width={176}
        height={176}
        className="self-center rounded-control border border-neutral-200 bg-white p-2"
      />
      <div className="flex flex-col gap-1 text-sm">
        <span className="text-neutral-600">{t('manualKey')}</span>
        <code className="rounded-control bg-neutral-100 px-3 py-2 break-all text-neutral-900">
          {enrollment.secret}
        </code>
      </div>
      <MfaCodeField
        id="mfa-enroll-code"
        value={code}
        error={error}
        onChange={(value) => {
          setCode(value);
          setError('');
        }}
      />
      <Button type="submit" variant="primary" disabled={isPending}>
        {isPending ? t('confirming') : t('confirm')}
      </Button>
      {skipButton}
    </form>
  );
}
