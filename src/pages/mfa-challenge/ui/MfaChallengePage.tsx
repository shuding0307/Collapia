import { getTranslations, setRequestLocale } from 'next-intl/server';

import { getViewer } from '@/entities/viewer';
import { MfaChallengeForm } from '@/features/manage-mfa';
import { redirect, type Locale } from '@/shared/i18n';
import { loginHref, safeNextPath } from '@/shared/lib';
import { PageContainer } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// 로그인 뒤 2단계 인증: 인증 앱의 6자리 숫자를 입력한다. 관리자·브랜드 관리 화면이 MFA 를 안 마친 세션을 여기로 보낸다.
// params · searchParams · 쿠키를 읽으므로 호출하는 쪽의 <Suspense> 안에서 쓴다.
export async function MfaChallengePage({ params, searchParams }: Props) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  setRequestLocale(locale as Locale);
  const rawNext = query.next;
  const next = safeNextPath(typeof rawNext === 'string' ? rawNext : undefined);

  const viewer = await getViewer();
  if (!viewer) redirect({ href: loginHref('/login/mfa'), locale: locale as Locale });
  const t = await getTranslations('mfa.challenge');

  return (
    <PageContainer size="narrow" className="flex flex-col gap-6 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
        <p className="text-sm leading-relaxed text-neutral-600">{t('subtitle')}</p>
      </div>
      <MfaChallengeForm next={next} />
    </PageContainer>
  );
}
