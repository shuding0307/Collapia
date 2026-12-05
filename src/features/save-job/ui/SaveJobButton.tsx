'use client';

import { Bookmark } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { cn } from '@/shared/lib';
import { buttonStyles } from '@/shared/ui';

interface Props {
  /** 모바일 하단 바에서는 짧은 글자("저장")로 */
  isCompact?: boolean;
  className?: string;
}

// 관심 공고 저장. TODO(5단계): saveJob / unsaveJob Server Action 으로 바꾼다. 지금은 화면 안에서만 바뀐다.
export function SaveJobButton({ isCompact = false, className }: Props) {
  const t = useTranslations('jobDetail.actions');
  const [isSaved, setIsSaved] = useState(false);

  return (
    <button
      type="button"
      aria-pressed={isSaved}
      onClick={() => setIsSaved((prev) => !prev)}
      className={cn(buttonStyles({ className }), isSaved && 'border-accent text-accent')}
    >
      <Bookmark aria-hidden size={16} strokeWidth={1.5} className={cn(isSaved && 'fill-current')} />
      {isSaved ? t('saved') : isCompact ? t('saveShort') : t('save')}
    </button>
  );
}
