import type { Metadata } from 'next';
import { Suspense } from 'react';

import { ChatPage, ChatSkeleton } from '@/pages/chat';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// 채팅은 로그인한 사람마다 다르고 색인하지 않는다.
export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<ChatSkeleton />}>
      <ChatPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}
