'use client';

import { useTranslations } from 'next-intl';

import { useRouter } from '@/shared/i18n';
import { ConfirmActionButton } from '@/shared/ui';

import { closeJob } from '../api/closeJob.action';

interface Props {
  jobId: string;
  title: string;
  className?: string;
}

// 내 공고 목록·공고 상세의 "마감하기": 한 번 더 묻고 마감한다. 마감한 공고는 새 지원을 받지 않는다.
export function CloseJobButton({ jobId, title, className }: Props) {
  const t = useTranslations('closeJob');
  const router = useRouter();
  return (
    <ConfirmActionButton
      label={t('button')}
      title={t('title', { job: title })}
      description={t('description')}
      confirmLabel={t('confirm')}
      cancelLabel={t('cancel')}
      className={className}
      onConfirm={() => closeJob(jobId)}
      onDone={() => router.refresh()}
    />
  );
}
