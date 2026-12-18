import { routing } from './routing';

const LOCALE_PREFIX = new RegExp(`^/(${routing.locales.join('|')})(?=/|$)`);

// 주소를 언어 접두사와 나머지로 나눈다. `/en/jobs/` → { locale: 'en', path: '/jobs' }
export function splitLocalePath(pathname: string) {
  const locale = LOCALE_PREFIX.exec(pathname)?.[1];
  const path = (locale ? pathname.slice(locale.length + 1) : pathname).replace(/\/+$/, '') || '/';
  return { locale, path };
}
