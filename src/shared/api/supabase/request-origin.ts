import 'server-only';

import { headers } from 'next/headers';

// 지금 요청이 들어온 주소의 origin (메일 링크가 돌아올 주소를 만들 때 쓴다). 프록시 뒤에서는 x-forwarded-* 를 따른다.
export async function getRequestOrigin() {
  const list = await headers();
  const host = list.get('x-forwarded-host') ?? list.get('host') ?? 'localhost:3000';
  const protocol =
    list.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
  return `${protocol}://${host}`;
}
