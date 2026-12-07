'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { buttonStyles, Notice } from '@/shared/ui';

import { startKakaoLogin } from '../api/kakaoLogin.action';

interface Props {
  next?: string;
}

// 카카오로 로그인 버튼. 카카오 로그인을 아직 쓸 수 없으면 안내를 보여준다.
export function KakaoLoginButton({ next }: Props) {
  const t = useTranslations('login.page');
  const [message, setMessage] = useState('');
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            const result = await startKakaoLogin(next);
            if (result && !result.ok) setMessage(result.message);
          })
        }
        className={buttonStyles({ isFullWidth: true })}
      >
        {t('kakao')}
      </button>
      {message && <Notice tone="warning">{message}</Notice>}
    </div>
  );
}
