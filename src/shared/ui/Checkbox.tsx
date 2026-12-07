import { cn } from '../lib';

interface Props extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: React.ReactNode;
  description?: React.ReactNode;
}

export function Checkbox({ label, description, className, ...rest }: Props) {
  return (
    <label
      className={cn('flex cursor-pointer items-start gap-2.5 text-sm text-neutral-900', className)}
    >
      <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-accent" {...rest} />
      <span className="flex flex-col gap-0.5">
        <span>{label}</span>
        {description && <span className="text-xs text-neutral-500">{description}</span>}
      </span>
    </label>
  );
}
