import { cn } from '../lib';

interface Props {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  level?: 'h2' | 'h3';
  className?: string;
}

export function SectionHeading({
  title,
  description,
  action,
  level: Heading = 'h2',
  className,
}: Props) {
  return (
    <div className={cn('flex items-start justify-between gap-4', className)}>
      <div className="flex flex-col gap-1">
        <Heading className="text-base font-semibold text-neutral-900">{title}</Heading>
        {description && <p className="text-sm text-neutral-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}
