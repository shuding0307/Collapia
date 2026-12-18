// 로그인하지 않은 사람에게 여는 화면 (언어 접두사 없이). 여기 없는 화면은 모두 로그인이 필요하다 (policy/accounts).
// 주소로 바로 들어오면 proxy.ts 가 로그인으로 보내고, 화면 안의 링크를 누르면 로그인 안내 창(GuestLinkGate)이 열린다.

/** 이 주소만 연다. 하위 주소는 닫혀 있다 (`/jobs` 는 열고 `/jobs/[id]` 는 닫는다) */
const OPEN_PATHS: readonly string[] = ['/', '/jobs', '/terms', '/privacy'];

/** 하위 주소까지 연다 (로그인 · 가입 · 사전 신청) */
const OPEN_PREFIXES: readonly string[] = [
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/onboarding',
  '/pre-register',
];

/** 로그인하지 않아도 볼 수 있는 화면인지 (언어 접두사를 뺀 주소) */
export function isGuestPathAllowed(path: string) {
  return (
    OPEN_PATHS.includes(path) ||
    OPEN_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))
  );
}
