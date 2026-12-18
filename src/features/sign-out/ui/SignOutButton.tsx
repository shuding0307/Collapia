'use client';

import { LogOut } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useTransition } from 'react';

import { useRouter } from '@/shared/i18n';

import { signOut } from '../api/signOut.action';

interface Props {
  className?: string;
}

export function SignOutButton({ className }: Props) {
  const t = useTranslations('profileMenu');
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      await signOut();
      router.replace('/');
      router.refresh();
    });
  }

  return (
    <button type="button" onClick={handleClick} disabled={isPending} className={className}>
      <LogOut aria-hidden size={16} strokeWidth={1.5} />
      {t('signOut')}
    </button>
  );
}
