import { MessageSquare } from 'lucide-react';

import { Link } from '@/shared/i18n';

// 헤더 알림 옆 채팅 아이콘.
export function ChatLink({ label }: { label: string }) {
  return (
    <Link
      href="/messages"
      aria-label={label}
      title={label}
      className="flex size-9 items-center justify-center rounded-full text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <MessageSquare aria-hidden size={18} strokeWidth={1.5} />
    </Link>
  );
}
