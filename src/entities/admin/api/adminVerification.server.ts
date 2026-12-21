import 'server-only';

import { readVerificationRequests } from './readVerificationRequests';

// DB 의 인증 신청. 관리자인지는 부르는 쪽이 먼저 확인한다.
export function listVerificationRequests() {
  return readVerificationRequests();
}

// 처리할 신청 하나 (승인 체크리스트를 서버에서 다시 확인할 때)
export async function getVerificationRequest(id: string) {
  return (await readVerificationRequests({ id }))[0] ?? null;
}
