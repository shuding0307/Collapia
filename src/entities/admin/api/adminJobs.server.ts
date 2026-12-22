import 'server-only';

import { readAdminJobs } from './readAdminJobs';

// DB 의 공고. 관리자인지는 부르는 쪽이 먼저 확인한다.
export function listAdminJobs() {
  return readAdminJobs();
}

// 처리할 공고 하나
export async function getAdminJob(id: string) {
  return (await readAdminJobs({ id }))[0] ?? null;
}
