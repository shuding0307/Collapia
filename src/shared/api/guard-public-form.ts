import 'server-only';

import { consumeRateLimit, isSubmittedTooFast } from '@/shared/lib';

import { getRequestIp } from './request-ip';

interface Input {
  /** 함정 입력칸 값. 사람은 비워 둔다 */
  honeypot: unknown;
  /** 폼을 연 시각 (ms) */
  startedAt: unknown;
  /** 횟수 제한을 같이 셀 묶음 이름 */
  bucket: string;
  limit: number;
  windowMs: number;
}

export type PublicFormGuard = 'ok' | 'bot' | 'tooFast' | 'rateLimited';

// 로그인 없이 받는 공개 폼의 1차 봇 거르기: 함정 칸 → 너무 빠른 제출 → IP 횟수 제한 순서로 본다.
// 횟수 제한은 서버 인스턴스 메모리에만 있다 (shared/lib/rate-limit 의 TODO). 엣지 레이트리밋은 출시 준비 때 붙인다.
export async function guardPublicForm({
  honeypot,
  startedAt,
  bucket,
  limit,
  windowMs,
}: Input): Promise<PublicFormGuard> {
  if (typeof honeypot === 'string' && honeypot.trim() !== '') return 'bot';
  if (isSubmittedTooFast(startedAt)) return 'tooFast';
  const ip = await getRequestIp();
  if (!consumeRateLimit(`${bucket}:${ip}`, { limit, windowMs })) return 'rateLimited';
  return 'ok';
}
