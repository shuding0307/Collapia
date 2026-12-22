import 'server-only';

import { readAdminFeedback } from './readAdminFeedback';

// DB 의 의견함. 관리자인지는 부르는 쪽이 먼저 확인한다.
export function listAdminFeedback() {
  return readAdminFeedback();
}
