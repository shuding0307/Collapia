import { useTranslations } from 'next-intl';

import { cn } from '@/shared/lib';

import type { ApplicationStatus } from '../model/types';

interface Props {
  status: Extract<ApplicationStatus, 'applied' | 'reviewing' | 'selected'>;
}

// 지원 완료 → 검토 중 → 선정 3칸 진행 막대 (PC). 끝난 지원은 막대 없이 안내 문구만, 모바일은 상태 칩만 보여준다 (M5).
export function ApplicationProgress({ status }: Props) {
  const t = useTranslations('application.progress');
  const reached = { applied: 1, reviewing: 2, selected: 3 }[status];
  const labels = [
    t('applied'),
    t('reviewing'),
    status === 'selected' ? t('selected') : t('result'),
  ];

  return (
    <ol className="hidden grid-cols-3 gap-1.5 md:grid">
      {labels.map((label, index) => (
        <li key={label} className="flex flex-col gap-1.5">
          <span
            aria-hidden
            className={cn(
              'h-1 rounded-full',
              index < reached ? 'bg-neutral-900' : 'bg-neutral-200',
            )}
          />
          <span
            className={cn('text-sm', index < reached ? 'text-neutral-900' : 'text-neutral-500')}
            aria-current={index === reached - 1 ? 'step' : undefined}
          >
            {label}
          </span>
        </li>
      ))}
    </ol>
  );
}
