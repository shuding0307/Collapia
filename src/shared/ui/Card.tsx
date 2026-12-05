import { cn } from '../lib';

interface Props extends React.HTMLAttributes<HTMLElement> {
  as?: 'section' | 'div' | 'article' | 'aside';
}

export function Card({ as: Tag = 'div', className, ...rest }: Props) {
  return (
    <Tag
      className={cn('rounded-card border border-neutral-200 bg-neutral-0 p-6', className)}
      {...rest}
    />
  );
}
