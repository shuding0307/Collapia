import { cn } from '../lib';
import { FIELD_CLASS } from './field-styles';

type Props = React.InputHTMLAttributes<HTMLInputElement>;

export function Input({ className, ...rest }: Props) {
  return <input className={cn(FIELD_CLASS, 'h-11', className)} {...rest} />;
}
