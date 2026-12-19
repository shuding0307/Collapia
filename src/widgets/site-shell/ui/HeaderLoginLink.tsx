'use client';

import { Link, usePathname } from '@/shared/i18n';
import { buttonStyles } from '@/shared/ui';
import { loginHref } from '@/shared/lib';

interface Props {
  children: React.ReactNode;
  className?: string;
}

// 헤더의 "로그인": 보던 화면을 기억해 두었다가 로그인한 뒤 그곳으로 돌아온다. 로그인·가입 화면에서는 홈으로.
export function HeaderLoginLink({ children, className }: Props) {
  const pathname = usePathname();
  const isAuthScreen = ['/login', '/signup', '/forgot-password', '/reset-password'].includes(
    pathname,
  );
  return (
    <Link
      href={isAuthScreen ? '/login' : loginHref(pathname)}
      className={buttonStyles({ variant: 'ghost', size: 'sm', className })}
    >
      {children}
    </Link>
  );
}
