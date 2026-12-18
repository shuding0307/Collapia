import { cn } from '../lib';

interface Props {
  label: React.ReactNode;
  htmlFor?: string;
  hint?: React.ReactNode;
  error?: string;
  isRequired?: boolean;
  className?: string;
  children: React.ReactNode;
}

// 라벨 · 입력 · 도움말 · 오류를 한 묶음으로 배치한다.
export function Field({ label, htmlFor, hint, error, isRequired, className, children }: Props) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={htmlFor} className="text-sm font-medium text-neutral-900">
        {label}
        {isRequired && (
          <span aria-hidden className="ml-0.5 text-danger">
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-neutral-500">{hint}</p>}
      {error && (
        <p role="alert" data-field-error className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
