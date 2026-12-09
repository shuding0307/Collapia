import 'server-only';

import { isUuid } from '@/shared/lib';

import { listAdminJobs as listMock } from './listAdminJobs.query';
import { readAdminJobs } from './readAdminJobs';

// 실제 관리자 계정(uuid)은 DB 의 공고를, 미리보기 역할은 목업을 읽는다. 관리자인지는 부르는 쪽이 먼저 확인한다.
export function listAdminJobs(viewerId: string) {
  return isUuid(viewerId) ? readAdminJobs() : listMock();
}

// 처리할 공고 하나
export async function getAdminJob(id: string) {
  if (!isUuid(id)) return (await listMock()).find((item) => item.id === id) ?? null;
  return (await readAdminJobs({ id }))[0] ?? null;
}
