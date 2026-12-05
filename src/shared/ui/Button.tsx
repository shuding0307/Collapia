import { buttonStyles, type ButtonSize, type ButtonVariant } from './button-styles';

interface Props extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isFullWidth?: boolean;
}

export function Button({ variant, size, isFullWidth, className, type = 'button', ...rest }: Props) {
  return (
    <button
      type={type}
      className={buttonStyles({ variant, size, isFullWidth, className })}
      {...rest}
    />
  );
}
