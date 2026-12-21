import { platformOfLink, type PlatformKey } from '@/shared/lib';

import type { Collaboration } from '../model/types';

export interface ActivityAccount {
  platform: PlatformKey | null;
  link: string;
}

// 크리에이터가 낸 활동 계정 (제출한 활동 계정 등록 단계의 링크). 플랫폼을 저장하지 않은 예전 데이터는 링크 주소로 알아낸다.
// 단계가 없는 예전 데이터는 대표 계정 링크 하나만 돌려준다.
export function activityAccounts(
  collaboration: Pick<Collaboration, 'steps' | 'accountLink'>,
): ActivityAccount[] {
  const fromSteps = collaboration.steps.flatMap((step) =>
    step.kind === 'account' && step.submission?.link
      ? [
          {
            platform: step.platform ?? platformOfLink(step.submission.link),
            link: step.submission.link,
          },
        ]
      : [],
  );
  if (fromSteps.length > 0) return fromSteps;
  return collaboration.accountLink
    ? [{ platform: platformOfLink(collaboration.accountLink), link: collaboration.accountLink }]
    : [];
}
