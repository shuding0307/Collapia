import 'server-only';

import { readAdminUsers } from './readAdminUsers';

// DB 의 회원. 관리자인지는 부르는 쪽이 먼저 확인한다.
export function listAdminUsers() {
  return readAdminUsers();
}

// 처리할 회원 하나
export async function getAdminUser(id: string) {
  return (await readAdminUsers({ id }))[0] ?? null;
}
