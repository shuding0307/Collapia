'use client';

import { cn } from '../lib';

interface Props {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** 스크린리더용 이름 (눈에 보이는 라벨이 따로 있으면 aria-labelledby 를 쓴다) */
  label?: string;
  labelledBy?: string;
  disabled?: boolean;
}

// 켜기/끄기 스위치 (설정 화면). 키보드로 켜고 끌 수 있고 role="switch" 로 읽힌다.
export function Switch({ checked, onChange, label, labelledBy, disabled = false }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      aria-labelledby={labelledBy}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60',
        checked ? 'border-accent bg-accent' : 'border-neutral-300 bg-neutral-200',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'inline-block size-5 rounded-full bg-neutral-0 transition-transform',
          checked ? 'translate-x-[1.3rem]' : 'translate-x-0.5',
        )}
      />
    </button>
  );
}
