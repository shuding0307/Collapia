import { Info, TriangleAlert } from 'lucide-react';

import { cn } from '../lib';

interface Props {
  tone?: 'info' | 'warning';
  title?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

// 안내 · 주의 문구 상자. 큰 면을 상태색으로 채우지 않고 아이콘 색으로만 구분한다.
export function Notice({ tone = 'info', title, children, className }: Props) {
  const Icon = tone === 'warning' ? TriangleAlert : Info;
  return (
    <div
      role={tone === 'warning' ? 'alert' : 'note'}
      className={cn(
        'flex gap-2.5 rounded-control border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-neutral-600',
        className,
      )}
    >
      <Icon
        aria-hidden
        size={16}
        strokeWidth={1.5}
        className={cn('mt-0.5 shrink-0', tone === 'warning' ? 'text-warning' : 'text-neutral-500')}
      />
      <div className="flex flex-col gap-0.5 leading-relaxed">
        {title && <strong className="font-medium text-neutral-900">{title}</strong>}
        <div>{children}</div>
      </div>
    </div>
  );
}
