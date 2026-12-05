'use client';

import { useState, useTransition } from 'react';

import type { ActionResult } from '@/shared/lib';

// 온보딩 폼 공통: 서버 액션을 부르고, 실패하면 필드별 오류와 상단 메시지를 보여 준다. 성공하면 서버가 다음 화면으로 이동시킨다.
export function useOnboardingSubmit() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [isPending, startTransition] = useTransition();

  function submit(run: () => Promise<ActionResult<null>>) {
    startTransition(async () => {
      const result = await run();
      if (result && !result.ok) {
        setErrors(result.fieldErrors ?? {});
        setMessage(result.message);
      }
    });
  }

  function clearError(field: string) {
    setErrors((current) => {
      if (!(field in current)) return current;
      const rest = { ...current };
      delete rest[field];
      return rest;
    });
  }

  return { errors, message, isPending, submit, clearError };
}
