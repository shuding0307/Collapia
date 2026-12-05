'use client';

import { useTranslations } from 'next-intl';
import { useTransition } from 'react';

import type { PreviewRole } from '@/entities/viewer';
import { useRouter } from '@/shared/i18n';

import { setPreviewRole } from '../api/setPreviewRole.action';

interface Props {
  roles: readonly PreviewRole[];
  currentRole: PreviewRole;
}

export function PreviewRoleSwitch({ roles, currentRole }: Props) {
  const t = useTranslations('previewRole');
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const role = event.target.value as PreviewRole;
    startTransition(async () => {
      await setPreviewRole(role);
      router.refresh();
    });
  }

  return (
    <label className="fixed bottom-20 left-4 z-30 flex items-center gap-2 rounded-control border border-dashed border-neutral-300 bg-neutral-0 px-3 py-2 text-xs text-neutral-500 md:bottom-6 md:left-20">
      {t('label')}
      <select
        value={currentRole}
        onChange={handleChange}
        disabled={isPending}
        className="rounded-md border border-neutral-200 bg-neutral-0 px-1.5 py-1 text-xs text-neutral-900"
      >
        {roles.map((role) => (
          <option key={role} value={role}>
            {t(role)}
          </option>
        ))}
      </select>
    </label>
  );
}
