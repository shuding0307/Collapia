import type { ActionResult } from '@/shared/lib';

import type { ApplicationInput } from './application-input';

type Failure = Extract<ActionResult<never>, { ok: false }>;

// 실패하면 입력값을 되돌려 준다. React 19 는 액션이 끝나면 폼을 비우기 때문에, 이 값으로 다시 채운다.
export type ApplyFormState = (Failure & { values: ApplicationInput }) | null;
