import 'server-only';

import { headers } from 'next/headers';

// 요청한 사람의 IP (횟수 제한 키로만 쓰고 저장하지 않는다). Vercel 은 x-forwarded-for 첫 값이 실제 접속 IP 다.
export async function getRequestIp() {
  const list = await headers();
  const forwarded = list.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || list.get('x-real-ip') || 'unknown';
}
