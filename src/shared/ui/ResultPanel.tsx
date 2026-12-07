import { CircleCheck, Info } from 'lucide-react';

import { cn } from '../lib';

interface Props {
  tone?: 'success' | 'info';
  title: React.ReactNode;
  description?: React.ReactNode;
  /** 아래에 붙는 링크 · 버튼 */
  action?: React.ReactNode;
  className?: string;
}

// 폼을 보낸 뒤 결과 (완료 · 안내). 폼이 있던 카드 안에 그대로 놓는다. 아이콘 색으로만 상태를 나타낸다.
export function ResultPanel({ tone = 'success', title, description, action, className }: Props) {
  const Icon = tone === 'success' ? CircleCheck : Info;
  return (
    <div role="status" className={cn('flex flex-col items-start gap-3', className)}>
      <Icon
        aria-hidden
        size={24}
        strokeWidth={1.5}
        className={tone === 'success' ? 'text-success' : 'text-neutral-500'}
      />
      <h2 className="text-xl font-semibold text-neutral-900">{title}</h2>
      {description && <p className="leading-relaxed text-neutral-600">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
