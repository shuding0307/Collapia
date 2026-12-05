import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Badge, type BadgeTone } from '@/shared/ui';

import type { ApplicationStatus } from '../model/types';

interface Props {
  status: ApplicationStatus | 'offer';
}

const TONE: Record<Props['status'], BadgeTone> = {
  applied: 'neutral',
  reviewing: 'accent',
  selected: 'success',
  rejected: 'neutral',
  withdrawn: 'neutral',
  expired: 'neutral',
  offer: 'accent',
};

// 지원 상태 배지. 상태색은 글자·테두리에만 쓴다 (DESIGN 2장).
export function ApplicationStatusBadge({ status }: Props) {
  const t = useTranslations('application.status');
  return (
    <Badge
      tone={TONE[status]}
      icon={status === 'selected' ? <Check aria-hidden size={12} strokeWidth={1.5} /> : undefined}
      className="h-7 px-3 text-sm"
    >
      {t(status)}
    </Badge>
  );
}
