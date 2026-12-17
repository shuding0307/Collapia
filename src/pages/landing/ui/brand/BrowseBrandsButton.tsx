'use client';

import { useState } from 'react';

import { buttonStyles } from '@/shared/ui';

interface Props {
  label: string;
  comingSoon: string;
}

// 브랜드 둘러보기는 아직 열지 않아서, 누르면 이동하지 않고 준비 중이라고 알린다.
export function BrowseBrandsButton({ label, comingSoon }: Props) {
  const [shown, setShown] = useState(false);

  return (
    <div className="flex flex-col gap-1">
      <button type="button" className={buttonStyles()} onClick={() => setShown(true)}>
        {label}
      </button>
      <p role="status" className="min-h-5 text-sm text-neutral-600">
        {shown ? comingSoon : ''}
      </p>
    </div>
  );
}
