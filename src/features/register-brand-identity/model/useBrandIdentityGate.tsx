'use client';

import { useState } from 'react';

import { BrandIdentityDialog } from '../ui/BrandIdentityDialog';

interface Options {
  orgSlug: string;
  orgName: string;
  initialRegistered: boolean;
}

// 선정 버튼 앞의 관문: 신원정보가 등록돼 있으면 바로 진행하고, 없으면 입력 창을 띄운 뒤 저장되면 이어서 진행한다.
export function useBrandIdentityGate({ orgSlug, orgName, initialRegistered }: Options) {
  const [isRegistered, setIsRegistered] = useState(initialRegistered);
  const [pending, setPending] = useState<{ proceed: () => void } | null>(null);

  function requestSelect(proceed: () => void) {
    if (isRegistered) proceed();
    else setPending({ proceed });
  }

  const dialog = (
    <BrandIdentityDialog
      isOpen={pending !== null}
      orgSlug={orgSlug}
      orgName={orgName}
      onClose={() => setPending(null)}
      onSaved={() => {
        const next = pending;
        setIsRegistered(true);
        setPending(null);
        next?.proceed();
      }}
    />
  );

  return { isRegistered, requestSelect, dialog };
}
