import { createNavigation } from 'next-intl/navigation';

import { routing } from './routing';

// 언어 접두사를 자동으로 붙이는 Link·redirect. 화면에서는 next/link 대신 이것을 쓴다.
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
