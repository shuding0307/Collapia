import { ChevronDown } from 'lucide-react';

import { cn } from '../lib';
import { FIELD_CLASS } from './field-styles';

type Props = React.SelectHTMLAttributes<HTMLSelectElement>;

export function Select({ className, children, ...rest }: Props) {
  return (
    <div className={cn('relative', className)}>
      <select className={cn(FIELD_CLASS, 'h-11 appearance-none pr-9')} {...rest}>
        {children}
      </select>
      <ChevronDown
        aria-hidden
        size={16}
        strokeWidth={1.5}
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-neutral-500"
      />
    </div>
  );
}
