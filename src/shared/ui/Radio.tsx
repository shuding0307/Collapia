import { cn } from '../lib';

interface Props extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: React.ReactNode;
}

export function Radio({ label, className, ...rest }: Props) {
  return (
    <label
      className={cn('flex cursor-pointer items-center gap-2 text-sm text-neutral-900', className)}
    >
      <input type="radio" className="size-4 shrink-0 accent-accent" {...rest} />
      <span>{label}</span>
    </label>
  );
}
