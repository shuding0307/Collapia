import 'server-only';

import { readMyFeedback } from './readMyFeedback';

// 내가 보낸 의견 (DB)
export function listMyFeedback(viewerId: string) {
  return readMyFeedback(viewerId);
}
