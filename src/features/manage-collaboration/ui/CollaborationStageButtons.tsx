'use client';

import { useTranslations } from 'next-intl';

import type { CollaborationStage, StepStatus } from '@/entities/collaboration';
import { ConfirmActionButton } from '@/shared/ui';

import { endCollaboration, startActivity } from '../api/collaborationActions.action';

interface StartProps {
  collaborationId: string;
  /** 모든 단계가 승인되면 켜진다 */
  enabled: boolean;
  stepStatuses: StepStatus[];
  onDone: () => void;
}

// "활동 시작": 누르면 "정식 활동을 시작할까요?" 확인 뒤 임명된다.
export function StartActivityButton({
  collaborationId,
  enabled,
  stepStatuses,
  onDone,
}: StartProps) {
  const t = useTranslations('collabs.stage');
  if (!enabled) {
    return (
      <button
        type="button"
        disabled
        className="inline-flex h-11 w-full items-center justify-center rounded-control border border-neutral-200 bg-neutral-100 text-sm font-medium text-neutral-400"
      >
        {t('start')}
      </button>
    );
  }
  return (
    <ConfirmActionButton
      variant="primary"
      label={t('start')}
      title={t('startTitle')}
      description={t('startBody')}
      confirmLabel={t('start')}
      cancelLabel={t('close')}
      onConfirm={() => startActivity(collaborationId, stepStatuses)}
      onDone={onDone}
    />
  );
}

interface EndProps {
  collaborationId: string;
  enabled: boolean;
  stage: CollaborationStage;
  onDone: () => void;
}

// "협업 종료": 종료한 협업은 다시 열 수 없다.
export function EndCollaborationButton({ collaborationId, enabled, stage, onDone }: EndProps) {
  const t = useTranslations('collabs.stage');
  if (!enabled) {
    return (
      <button
        type="button"
        disabled
        className="inline-flex h-11 items-center justify-center rounded-control border border-neutral-200 bg-neutral-0 px-4 text-sm font-medium text-neutral-400"
      >
        {t('end')}
      </button>
    );
  }
  return (
    <ConfirmActionButton
      label={t('end')}
      title={t('endTitle')}
      description={t('endBody')}
      confirmLabel={t('end')}
      cancelLabel={t('close')}
      onConfirm={() => endCollaboration(collaborationId, stage)}
      onDone={onDone}
    />
  );
}
