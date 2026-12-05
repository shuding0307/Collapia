import { MessageSquarePlus } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { Link } from '@/shared/i18n';

// PC 오른쪽 아래 (모바일은 프로필 메뉴에서 연다) "의견 보내기" (spec/feedback.md). 로그인한 사용자 화면에만 둔다.
// TODO(9단계 의견함): 지금은 /me/feedback 으로 이동만 한다. 작성 창(스크린샷 첨부)은 그때 붙인다.
export async function FeedbackFab() {
  const t = await getTranslations('feedback');
  return (
    <Link
      href="/me/feedback"
      className="fixed right-6 bottom-6 z-30 hidden h-11 items-center gap-2 rounded-control border border-neutral-200 bg-neutral-0 px-4 text-sm font-medium text-neutral-900 transition-colors hover:border-neutral-300 hover:bg-neutral-50 md:inline-flex"
    >
      <MessageSquarePlus aria-hidden size={16} strokeWidth={1.5} />
      {t('fab')}
    </Link>
  );
}
