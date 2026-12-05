import type { Metadata } from 'next';
import { Suspense } from 'react';

import { listMockConversationIds } from '@/entities/chat';
import { ChatPage, ChatSkeleton } from '@/pages/chat';

interface Props {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = { robots: { index: false } };

export function generateStaticParams() {
  return listMockConversationIds().map((id) => ({ id }));
}

export default function Page({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<ChatSkeleton />}>
      <ChatPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}
