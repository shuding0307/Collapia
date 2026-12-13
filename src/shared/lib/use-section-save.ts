'use client';

import { useState, useTransition } from 'react';

import type { ActionResult } from '@/shared/lib';

type Status = 'idle' | 'saved' | 'error';

// 섹션 하나의 저장 상태: 서버 액션을 부르고, 성공 표시와 칸별 오류 문구를 들고 있는다.
export function useSectionSave<T = null>(
  run: () => Promise<ActionResult<T>>,
  onSaved?: (data: T) => void,
) {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function save() {
    startTransition(async () => {
      const result = await run();
      if (result.ok) {
        setStatus('saved');
        onSaved?.(result.data);
        setMessage('');
        setFieldErrors({});
      } else {
        setStatus('error');
        setMessage(result.message);
        setFieldErrors(result.fieldErrors ?? {});
      }
    });
  }

  function reset() {
    if (status !== 'idle') setStatus('idle');
  }

  return { save, reset, isPending, status, message, fieldErrors };
}
