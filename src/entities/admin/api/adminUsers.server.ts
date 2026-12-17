import 'server-only';

import { isUuid } from '@/shared/lib';

import { listAdminUsers as listMock } from './listAdminUsers.query';
import { readAdminUsers } from './readAdminUsers';

// 실제 관리자 계정(uuid)은 DB 의 회원을, 미리보기 역할은 목업을 읽는다. 관리자인지는 부르는 쪽이 먼저 확인한다.
export function listAdminUsers(viewerId: string) {
  return isUuid(viewerId) ? readAdminUsers() : listMock();
}

// 처리할 회원 하나
export async function getAdminUser(id: string) {
  if (!isUuid(id)) return (await listMock()).find((item) => item.id === id) ?? null;
  return (await readAdminUsers({ id }))[0] ?? null;
}
