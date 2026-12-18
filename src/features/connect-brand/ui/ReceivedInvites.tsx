'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { ReceivedInvite } from '@/entities/org';

import { ReceivedInviteCard } from './ReceivedInviteCard';

interface Props {
  initial: ReceivedInvite[];
}

// 받은 초대 목록만 따로 쓰는 곳 (회사 계정의 승인 대기 화면). 수락하면 화면을 새로 읽어 합류 상태를 보여 준다.
export function ReceivedInvites({ initial }: Props) {
  const router = useRouter();
  const [invites, setInvites] = useState(initial);
  if (invites.length === 0) return null;
  return (
    <div className="flex flex-col gap-3">
      {invites.map((invite) => (
        <ReceivedInviteCard
          key={invite.id}
          invite={invite}
          onResolved={(item, accepted) => {
            setInvites((prev) => prev.filter((entry) => entry.id !== item.id));
            if (accepted) router.refresh();
          }}
        />
      ))}
    </div>
  );
}
