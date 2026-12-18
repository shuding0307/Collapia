import { Suspense } from 'react';

import { GuestLinkGate } from '@/features/prompt-login';
import { FeedbackFab } from '@/features/send-feedback';
import { PreviewRoleSwitch } from '@/features/switch-preview-role';
import { getAuthUser, getViewer, IS_PREVIEW_ROLE_ENABLED, PREVIEW_ROLES } from '@/entities/viewer';
import { isCompanySignupOpen, isPrelaunchMode } from '@/shared/config/prelaunch';

import { SiteFooter } from './SiteFooter';
import { MobileTabBar } from './MobileTabBar';
import { SiteHeader } from './SiteHeader';

interface Props {
  variant?: 'full' | 'minimal';
  /** 본문 위아래 여백 없이 섹션이 화면 가로 끝까지 닿게 (랜딩) */
  isFlush?: boolean;
  children: React.ReactNode;
}

// 쿠키(로그인 정보)를 읽는 부분만 Suspense 로 감싸 본문은 정적으로 둔다 (ARCHITECTURE 4-1).
// 사전 신청 모드(회사 가입을 열기 전)에서는 로그인 · 메뉴 · 역할 미리보기 없이 로고와 언어 버튼만 둔다 (쿠키도 읽지 않는다).
async function ViewerChrome({ variant }: { variant: 'full' | 'minimal' }) {
  const viewer = await getViewer();
  // 온보딩 전인 계정은 viewer 가 null 이어도 로그인한 상태다
  const isGuest = !viewer && !(await getAuthUser());
  return (
    <>
      <SiteHeader variant={variant} viewer={viewer} />
      {variant === 'full' && viewer && viewer.role !== 'admin' && <FeedbackFab />}
      {variant === 'full' && <MobileTabBar viewer={viewer} />}
      {isGuest && <GuestLinkGate />}
      {IS_PREVIEW_ROLE_ENABLED && (
        <PreviewRoleSwitch roles={PREVIEW_ROLES} currentRole={viewer?.role ?? 'guest'} />
      )}
    </>
  );
}

export function SiteShell({ variant = 'full', isFlush = false, children }: Props) {
  return (
    <div className="flex min-h-screen flex-col">
      {isPrelaunchMode() && !isCompanySignupOpen() ? (
        <SiteHeader variant="prelaunch" />
      ) : (
        <Suspense fallback={<SiteHeader variant={variant} />}>
          <ViewerChrome variant={variant} />
        </Suspense>
      )}
      <main className={isFlush ? 'flex-1 pb-14 md:pb-0' : 'flex-1 py-6 pb-24 md:py-10'}>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
