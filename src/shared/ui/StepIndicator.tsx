import { cn } from '../lib';

interface Props {
  steps: string[];
  /** 지금 단계 (0부터). 이 단계까지 채워서 보여준다 */
  currentIndex: number;
  label: string;
  className?: string;
}

// 가입·온보딩 단계 표시: ① 계정 만들기 — ② 역할 선택 — ③ 기본 정보. 지금 단계만 굵게 쓴다.
export function StepIndicator({ steps, currentIndex, label, className }: Props) {
  return (
    <ol
      aria-label={label}
      className={cn('flex flex-wrap items-center gap-x-2 gap-y-2 text-sm', className)}
    >
      {steps.map((step, index) => {
        const isReached = index <= currentIndex;
        const isCurrent = index === currentIndex;
        return (
          <li
            key={step}
            aria-current={isCurrent ? 'step' : undefined}
            className="flex items-center gap-2"
          >
            <span
              aria-hidden
              className={cn(
                'flex size-6 items-center justify-center rounded-full border text-xs tabular-nums',
                isReached
                  ? 'border-neutral-900 bg-neutral-900 text-neutral-0'
                  : 'border-neutral-300 text-neutral-500',
              )}
            >
              {index + 1}
            </span>
            <span className={cn(isCurrent ? 'font-semibold text-neutral-900' : 'text-neutral-600')}>
              {step}
            </span>
            {index < steps.length - 1 && (
              <span aria-hidden className="mx-1 text-neutral-300">
                —
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
