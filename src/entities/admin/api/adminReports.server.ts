import 'server-only';

import { isUuid } from '@/shared/lib';

import { listAdminReports as listMock } from './listAdminReports.query';
import { readAdminReports } from './readAdminReports';

// 실제 관리자 계정(uuid)은 DB 의 신고를, 미리보기 역할은 목업을 읽는다. 관리자인지는 부르는 쪽이 먼저 확인한다.
export function listAdminReports(viewerId: string) {
  return isUuid(viewerId) ? readAdminReports() : listMock();
}

// 처리할 신고 하나 (처리할 수 있는 일을 서버에서 다시 확인할 때)
export async function getAdminReport(id: string) {
  if (!isUuid(id)) return (await listMock()).find((item) => item.id === id) ?? null;
  return (await readAdminReports({ id }))[0] ?? null;
}
