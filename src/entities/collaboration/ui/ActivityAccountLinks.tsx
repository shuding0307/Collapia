import { ExternalLink } from 'lucide-react';

import { toSocialHandle } from '@/shared/lib';
import { PlatformIcon } from '@/shared/ui';

import type { ActivityAccount } from '../lib/activityAccounts';

interface Props {
  accounts: ActivityAccount[];
  /** 계정이 하나도 없을 때 보이는 글자 */
  empty: string;
}

// 협업 목록의 "활동 계정": 플랫폼 아이콘 + 계정 이름 링크를 플랫폼마다 하나씩 (2026-12-18).
// 플랫폼을 알 수 없는 링크는 아이콘 대신 바깥 링크 아이콘을 쓴다.
export function ActivityAccountLinks({ accounts, empty }: Props) {
  if (accounts.length === 0) return <span>{empty}</span>;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 align-middle">
      {accounts.map((account) => {
        const handle = toSocialHandle(account.link);
        return (
          <span key={account.link}>
            <a
              href={account.link}
              target="_blank"
              rel="noopener noreferrer"
              title={handle}
              className="inline-flex items-center gap-1 underline-offset-2 hover:underline"
            >
              {account.platform ? (
                <PlatformIcon platform={account.platform} size={14} />
              ) : (
                <ExternalLink aria-hidden size={14} strokeWidth={1.5} />
              )}
              {handle}
            </a>
          </span>
        );
      })}
    </span>
  );
}
