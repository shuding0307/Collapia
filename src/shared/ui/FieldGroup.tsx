import { cn } from '../lib';

interface Props {
  legend: React.ReactNode;
  hint?: React.ReactNode;
  isRequired?: boolean;
  className?: string;
  children: React.ReactNode;
}

// 체크박스 · 라디오 · 칩처럼 라벨 하나에 여러 선택지가 붙는 묶음.
export function FieldGroup({ legend, hint, isRequired, className, children }: Props) {
  return (
    <fieldset className={cn('flex flex-col gap-2', className)}>
      <legend className="mb-1.5 text-sm font-medium text-neutral-900">
        {legend}
        {isRequired && (
          <span aria-hidden className="ml-0.5 text-danger">
            *
          </span>
        )}
      </legend>
      {children}
      {hint && <p className="text-xs text-neutral-500">{hint}</p>}
    </fieldset>
  );
}
