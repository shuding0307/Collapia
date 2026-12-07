import { cn } from '../lib';
import { Chip } from './Chip';

interface Option<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  legend: React.ReactNode;
  name: string;
  options: readonly Option<T>[];
  values: readonly T[];
  /** checkbox: 여러 개 · radio: 하나만 */
  type?: 'checkbox' | 'radio';
  isRequired?: boolean;
  hint?: React.ReactNode;
  error?: string;
  className?: string;
  onChange: (values: T[]) => void;
}

// 라벨 하나에 칩 여러 개가 붙는 선택 묶음 (여러 개 고르기 · 하나 고르기). 오류 문구를 아래에 붙인다.
export function ChipGroup<T extends string>({
  legend,
  name,
  options,
  values,
  type = 'checkbox',
  isRequired,
  hint,
  error,
  className,
  onChange,
}: Props<T>) {
  function handleToggle(value: T, isChecked: boolean) {
    if (type === 'radio') return onChange([value]);
    onChange(isChecked ? [...values, value] : values.filter((item) => item !== value));
  }

  return (
    <fieldset
      className={cn('flex flex-col gap-2', className)}
      aria-invalid={error ? true : undefined}
    >
      <legend className="mb-1.5 text-sm font-medium text-neutral-900">
        {legend}
        {isRequired && (
          <span aria-hidden className="ml-0.5 text-danger">
            *
          </span>
        )}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <Chip
            key={option.value}
            type={type}
            name={name}
            value={option.value}
            label={option.label}
            checked={values.includes(option.value)}
            onChange={(event) => handleToggle(option.value, event.target.checked)}
          />
        ))}
      </div>
      {hint && !error && <p className="text-xs text-neutral-500">{hint}</p>}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}
