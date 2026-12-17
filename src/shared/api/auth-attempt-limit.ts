import 'server-only';

import { consumeRateLimit } from '@/shared/lib';

import { getRequestIp } from './request-ip';

// 로그인 · 가입 · 비밀번호 찾기 · 인증 메일 다시 보내기: IP 당 분당 5회 (policy/reports-and-sanctions 이용 한도).
// 서버 인스턴스 메모리로 세서 인스턴스마다 따로 센다 (shared/lib/rate-limit 의 TODO). 모든 인스턴스를 합친 한도는 Vercel 방화벽 규칙(dev-plan 7-1 ②)이 맡는다.
// 가입·로그인에는 Turnstile 도 있어서 이 한도는 사람이 아닌 대량 시도를 한 번 더 늦추는 용도다.
const AUTH_ATTEMPTS_PER_MINUTE = 5;

/** 한도 안이면 true 를 돌려주고 한 번 센다. 같은 IP 라도 행동(login, signup …)마다 따로 센다 */
export async function allowAuthAttempt(action: 'login' | 'signup' | 'reset' | 'resend') {
  const ip = await getRequestIp();
  return consumeRateLimit(`auth:${action}:${ip}`, {
    limit: AUTH_ATTEMPTS_PER_MINUTE,
    windowMs: 60_000,
  });
}
