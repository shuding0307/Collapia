import { useTranslations } from 'next-intl';

import type { CollaborationStage } from '@/entities/collaboration';
import { Badge, type BadgeTone } from '@/shared/ui';

const TONE: Record<CollaborationStage, BadgeTone> = {
  agreement: 'neutral',
  warmup: 'neutral',
  review: 'accent',
  active: 'success',
  ended: 'neutral',
};

// 협업 단계 배지: 웜업 중 / 확인 대기 / 활동 중 / 종료. 상태색은 글자·테두리에만 쓴다.
export function StageBadge({ stage }: { stage: CollaborationStage }) {
  const t = useTranslations('collabs.stage');
  return <Badge tone={TONE[stage]}>{t(stage)}</Badge>;
}
