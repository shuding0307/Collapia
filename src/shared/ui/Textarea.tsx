import { cn } from '../lib';
import { FIELD_CLASS } from './field-styles';

type Props = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export function Textarea({ className, rows = 4, ...rest }: Props) {
  return (
    <textarea
      rows={rows}
      className={cn(FIELD_CLASS, 'py-2.5 leading-relaxed', className)}
      {...rest}
    />
  );
}
