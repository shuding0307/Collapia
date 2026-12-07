'use client';

import { ChevronDown } from 'lucide-react';
import { useId, useState } from 'react';

import { cn } from '../lib';

interface Props {
  label: React.ReactNode;
  isChecked: boolean;
  /** 펼쳐 볼 수 있는 자세한 안내 (없으면 펼치기 버튼을 그리지 않는다) */
  details?: React.ReactNode;
  detailsLabel?: string;
  error?: string;
  onChange: (isChecked: boolean) => void;
}

// 동의 체크박스 한 줄 + 펼쳐 보는 짧은 안내 (개인정보 수집 · 이용 동의 등).
export function ConsentCheckbox({
  label,
  isChecked,
  details,
  detailsLabel,
  error,
  onChange,
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const baseId = useId();
  const detailsId = `${baseId}-details`;
  const errorId = `${baseId}-error`;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start justify-between gap-3">
        <label className="flex cursor-pointer items-start gap-2.5 text-sm text-neutral-900">
          <input
            type="checkbox"
            checked={isChecked}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            onChange={(event) => onChange(event.target.checked)}
            className="mt-0.5 size-4 shrink-0 accent-accent"
          />
          <span>{label}</span>
        </label>
        {details && (
          <button
            type="button"
            aria-expanded={isOpen}
            aria-controls={detailsId}
            onClick={() => setIsOpen((prev) => !prev)}
            className="inline-flex shrink-0 items-center gap-1 rounded-md text-xs text-neutral-500 hover:text-neutral-900"
          >
            {detailsLabel}
            <ChevronDown
              aria-hidden
              size={16}
              strokeWidth={1.5}
              className={cn('transition-transform', isOpen && 'rotate-180')}
            />
          </button>
        )}
      </div>
      {details && isOpen && (
        <div
          id={detailsId}
          className="ml-6.5 rounded-control border border-neutral-200 bg-neutral-50 p-3 text-xs leading-relaxed text-neutral-600"
        >
          {details}
        </div>
      )}
      {error && (
        <p id={errorId} role="alert" className="ml-6.5 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
