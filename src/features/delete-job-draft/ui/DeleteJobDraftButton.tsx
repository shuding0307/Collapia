'use client';

import { useTranslations } from 'next-intl';

import { useRouter } from '@/shared/i18n';
import { ConfirmActionButton } from '@/shared/ui';

import { deleteJobDraft } from '../api/deleteJobDraft.action';

interface Props {
  jobId: string;
  title: string;
  className?: string;
}

// 내 공고 목록의 임시저장 "삭제": 한 번 더 묻고 지운다. 지운 임시저장은 되돌릴 수 없다.
export function DeleteJobDraftButton({ jobId, title, className }: Props) {
  const t = useTranslations('deleteJobDraft');
  const router = useRouter();
  return (
    <ConfirmActionButton
      label={t('button')}
      title={t('title', { job: title || t('untitled') })}
      description={t('description')}
      confirmLabel={t('confirm')}
      cancelLabel={t('cancel')}
      className={className}
      onConfirm={() => deleteJobDraft(jobId)}
      onDone={() => router.refresh()}
    />
  );
}
