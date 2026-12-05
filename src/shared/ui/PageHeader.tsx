import { cn } from '../lib';

interface Props {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export function PageHeader({ title, description, action, className }: Props) {
  return (
    <div className={cn('flex items-end justify-between gap-6', className)}>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold text-neutral-900">{title}</h1>
        {description && <p className="text-sm text-neutral-600">{description}</p>}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}
