import 'server-only';

import { isUuid } from '@/shared/lib';

import { listAdminFeedback as listMock } from './listAdminFeedback.query';
import { readAdminFeedback } from './readAdminFeedback';

// 실제 관리자 계정(uuid)은 DB 의 의견함을, 미리보기 역할은 목업을 읽는다. 관리자인지는 부르는 쪽이 먼저 확인한다.
export function listAdminFeedback(viewerId: string) {
  return isUuid(viewerId) ? readAdminFeedback() : listMock();
}
