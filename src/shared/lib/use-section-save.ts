'use client';

import { useEffect, useState, useTransition } from 'react';

import type { ActionResult } from '@/shared/lib';

type Status = 'idle' | 'saved' | 'error';

// 섹션 하나의 저장 상태: 서버 액션을 부르고, 성공 표시와 칸별 오류 문구를 들고 있는다.
// values 를 넘기면 "마지막으로 저장한(또는 처음 불러온) 값과 달라졌는지"(isDirty)를 알려 준다.
// 저장 버튼은 변경이 있을 때만 켠다. 저장이 끝나면 저장을 누른 순간의 값이 새 기준이 된다.
// 저장 뒤 서버가 임시 id 를 실제 id 로 바꿔 값이 달라지는 섹션은 onSaved 에서 rebase() 를 불러, 고친 값을 새 기준으로 잡는다.
export function useSectionSave<T = null>(
  run: () => Promise<ActionResult<T>>,
  onSaved?: (data: T) => void,
  values?: unknown,
) {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const current = JSON.stringify(values ?? null);
  const [baseline, setBaseline] = useState(current);
  const [shouldRebase, setShouldRebase] = useState(false);

  // onSaved 가 값을 바꾼 뒤(임시 id → 실제 id)의 값을 새 기준으로 잡는다
  useEffect(() => {
    if (!shouldRebase) return;
    setBaseline(current);
    setShouldRebase(false);
  }, [shouldRebase, current]);

  function save() {
    const snapshot = current;
    startTransition(async () => {
      const result = await run();
      if (result.ok) {
        setStatus('saved');
        onSaved?.(result.data);
        setMessage('');
        setFieldErrors({});
        // 저장 중에 더 고친 값이 있으면 그 변경은 아직 저장 전이라 기준에 넣지 않는다
        setBaseline(snapshot);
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

  function rebase() {
    setShouldRebase(true);
  }

  const isDirty = values === undefined ? true : current !== baseline;

  return { save, reset, rebase, isPending, status, message, fieldErrors, isDirty };
}
