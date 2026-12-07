// 사전 신청 모드 (출시 전). 켜면 랜딩과 사전 신청 폼만 열고 나머지 화면은 랜딩으로 보낸다 (proxy.ts).
// NEXT_PUBLIC_ 값은 빌드 때 코드에 들어가므로, 바꾸면 다시 배포해야 한다.
export function isPrelaunchMode() {
  return process.env.NEXT_PUBLIC_PRELAUNCH_MODE === 'true';
}

/** 사전 신청 폼 주소 (언어 접두사 없이) */
export const PRE_REGISTER_PATHS = {
  creator: '/pre-register/creator',
  brand: '/pre-register/brand',
} as const;

/** 사전 신청 모드에서 열어 두는 화면 (언어 접두사 없이). 그 밖의 화면은 랜딩으로 보낸다 */
export const PRELAUNCH_ALLOWED_PATHS: readonly string[] = [
  '/',
  ...Object.values(PRE_REGISTER_PATHS),
];

/** 사전 신청 동의 문구가 바뀌면 올린다. 신청 행마다 어떤 문구에 동의했는지 남긴다 */
export const PRE_REGISTER_CONSENT_VERSION = 'pre-register-2026-12-08';

/** 사전 신청 횟수 제한: IP 하나당 10분에 5번 (크리에이터 · 기업 폼을 합쳐 센다) */
export const PRE_REGISTER_RATE_LIMIT = { limit: 5, windowMs: 10 * 60 * 1000 } as const;
