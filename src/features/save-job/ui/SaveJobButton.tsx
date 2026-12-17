'use client';

import { Bookmark } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { cn } from '@/shared/lib';
import { buttonStyles } from '@/shared/ui';

import { setJobSaved } from '../api/saveJob.action';

interface Props {
  jobId: string;
  /** 처음 저장 상태 (서버가 읽은 값) */
  initialSaved: boolean;
  /** 모바일 하단 바에서는 짧은 글자("저장")로 */
  isCompact?: boolean;
  className?: string;
}

// 관심 공고 저장·해제. 누르면 바로 바꿔 보여주고, 저장에 실패하면 되돌린다.
export function SaveJobButton({ jobId, initialSaved, isCompact = false, className }: Props) {
  const t = useTranslations('jobDetail.actions');
  const [isSaved, setIsSaved] = useState(initialSaved);
  const [isPending, startTransition] = useTransition();

  function toggle() {
    const next = !isSaved;
    setIsSaved(next);
    startTransition(async () => {
      const result = await setJobSaved(jobId, next);
      if (!result.ok) setIsSaved(!next);
    });
  }

  return (
    <button
      type="button"
      aria-pressed={isSaved}
      disabled={isPending}
      onClick={toggle}
      className={cn(buttonStyles({ className }), isSaved && 'border-accent text-accent')}
    >
      <Bookmark aria-hidden size={16} strokeWidth={1.5} className={cn(isSaved && 'fill-current')} />
      {isSaved ? t('saved') : isCompact ? t('saveShort') : t('save')}
    </button>
  );
}
