import { Suspense } from 'react';

import { GuestLinkGate } from '@/features/prompt-login';
import { FeedbackFab } from '@/features/send-feedback';
import { getAuthUser, getViewer } from '@/entities/viewer';
import { SUBSCRIPTION_NOTICE_ENABLED } from '@/shared/config/features';

import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';
import { SubscriptionNoticeBanner } from './SubscriptionNoticeBanner';

interface Props {
  variant?: 'full' | 'minimal';
  /** 본문 위아래 여백 없이 섹션이 화면 가로 끝까지 닿게 (랜딩) */
  isFlush?: boolean;
  children: React.ReactNode;
}

// 쿠키(로그인 정보)를 읽는 부분만 Suspense 로 감싸 본문은 정적으로 둔다 (ARCHITECTURE 4-1).
async function ViewerChrome({ variant }: { variant: 'full' | 'minimal' }) {
  const viewer = await getViewer();
  // 온보딩 전인 계정은 viewer 가 null 이어도 로그인한 상태다
  const hasAccount = !viewer && (await getAuthUser()) !== null;
  const isGuest = !viewer && !hasAccount;
  return (
    <>
      <SiteHeader variant={variant} viewer={viewer} isSignupPending={hasAccount} />
      {SUBSCRIPTION_NOTICE_ENABLED &&
        variant === 'full' &&
        (viewer?.role === 'company' || viewer?.role === 'manager') && <SubscriptionNoticeBanner />}
      {variant === 'full' && viewer && viewer.role !== 'admin' && <FeedbackFab />}
      {isGuest && <GuestLinkGate />}
    </>
  );
}

export function SiteShell({ variant = 'full', isFlush = false, children }: Props) {
  return (
    <div className="flex min-h-screen flex-col">
      <Suspense fallback={<SiteHeader variant={variant} />}>
        <ViewerChrome variant={variant} />
      </Suspense>
      <main className={isFlush ? 'flex-1 pb-14 md:pb-0' : 'flex-1 py-6 pb-24 md:py-10'}>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
