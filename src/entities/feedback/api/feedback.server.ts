import 'server-only';

import { isUuid } from '@/shared/lib';

import { listMyFeedback as listMock } from './listMyFeedback.query';
import { readMyFeedback } from './readMyFeedback';

// 로그인한 실제 계정(uuid)은 DB 를, 미리보기 역할은 목업을 읽는다.
export function listMyFeedback(viewerId: string) {
  return isUuid(viewerId) ? readMyFeedback(viewerId) : listMock(viewerId);
}
