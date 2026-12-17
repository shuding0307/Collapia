import 'server-only';

import { isUuid } from '@/shared/lib';

import { listVerificationRequests as listMock } from './listVerificationRequests.query';
import { readVerificationRequests } from './readVerificationRequests';

// 실제 관리자 계정(uuid)은 DB 의 인증 신청을, 미리보기 역할은 목업을 읽는다. 관리자인지는 부르는 쪽이 먼저 확인한다.
export function listVerificationRequests(viewerId: string) {
  return isUuid(viewerId) ? readVerificationRequests() : listMock();
}

// 처리할 신청 하나 (승인 체크리스트를 서버에서 다시 확인할 때)
export async function getVerificationRequest(id: string) {
  if (!isUuid(id)) return (await listMock()).find((item) => item.id === id) ?? null;
  return (await readVerificationRequests({ id }))[0] ?? null;
}
