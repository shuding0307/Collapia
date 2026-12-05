import { Suspense } from 'react';

import { FeedbackFab } from '@/features/send-feedback';
import { PreviewRoleSwitch } from '@/features/switch-preview-role';
import { getViewer, PREVIEW_ROLES } from '@/entities/viewer';

import { SiteFooter } from './SiteFooter';
import { MobileTabBar } from './MobileTabBar';
import { SiteHeader } from './SiteHeader';

interface Props {
  variant?: 'full' | 'minimal';
  children: React.ReactNode;
}

const IS_PREVIEW = process.env.NODE_ENV !== 'production';

// 쿠키(로그인 정보)를 읽는 부분만 Suspense 로 감싸 본문은 정적으로 둔다 (ARCHITECTURE 4-1).
async function ViewerChrome({ variant }: { variant: 'full' | 'minimal' }) {
  const viewer = await getViewer();
  return (
    <>
      <SiteHeader variant={variant} viewer={viewer} />
      {variant === 'full' && viewer && <FeedbackFab />}
      {variant === 'full' && <MobileTabBar viewer={viewer} />}
      {IS_PREVIEW && (
        <PreviewRoleSwitch roles={PREVIEW_ROLES} currentRole={viewer?.role ?? 'guest'} />
      )}
    </>
  );
}

export function SiteShell({ variant = 'full', children }: Props) {
  return (
    <div className="flex min-h-screen flex-col">
      <Suspense fallback={<SiteHeader variant={variant} />}>
        <ViewerChrome variant={variant} />
      </Suspense>
      <main className="flex-1 py-6 pb-24 md:py-10">{children}</main>
      <SiteFooter />
    </div>
  );
}
