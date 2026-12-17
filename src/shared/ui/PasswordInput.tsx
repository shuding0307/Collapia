'use client';

import { Eye, EyeOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { cn } from '../lib';
import { Input } from './Input';

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'>;

// 비밀번호 칸 + 오른쪽 눈 아이콘. 누르면 입력한 비밀번호를 보이거나 다시 가린다 (2026-12-17, 수현).
export function PasswordInput({ className, ...rest }: Props) {
  const t = useTranslations('common');
  const [isVisible, setIsVisible] = useState(false);
  const Icon = isVisible ? EyeOff : Eye;

  return (
    <div className="relative">
      <Input {...rest} type={isVisible ? 'text' : 'password'} className={cn('pr-11', className)} />
      <button
        type="button"
        aria-label={isVisible ? t('hidePassword') : t('showPassword')}
        aria-pressed={isVisible}
        aria-controls={rest.id}
        onClick={() => setIsVisible((prev) => !prev)}
        className="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded-r-control text-neutral-500 hover:text-neutral-900"
      >
        <Icon aria-hidden size={18} strokeWidth={1.5} />
      </button>
    </div>
  );
}
