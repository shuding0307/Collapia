'use client';

import { X } from 'lucide-react';

import { useRouter } from '@/shared/i18n';

interface Props {
  label: string;
  fallbackHref: string;
}

// 지원자 패널 등 직전 화면에서 들어왔으면 그 화면으로, 바로 열었으면 fallbackHref 로 돌아간다.
export function CloseProfileButton({ label, fallbackHref }: Props) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => (window.history.length > 1 ? router.back() : router.push(fallbackHref))}
      className="inline-flex w-fit items-center gap-1 text-sm text-neutral-600 underline underline-offset-4 hover:text-neutral-900"
    >
      <X aria-hidden size={14} strokeWidth={1.5} />
      {label}
    </button>
  );
}
