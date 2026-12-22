import 'server-only';

import { readAdminReports } from './readAdminReports';

// DB 의 신고. 관리자인지는 부르는 쪽이 먼저 확인한다.
export function listAdminReports() {
  return readAdminReports();
}

// 처리할 신고 하나 (처리할 수 있는 일을 서버에서 다시 확인할 때)
export async function getAdminReport(id: string) {
  return (await readAdminReports({ id }))[0] ?? null;
}
