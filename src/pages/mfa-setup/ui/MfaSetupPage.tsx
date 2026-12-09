import { getTranslations, setRequestLocale } from 'next-intl/server';

import { getViewer } from '@/entities/viewer';
import { MfaEnrollForm } from '@/features/manage-mfa';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { Link, redirect, type Locale } from '@/shared/i18n';
import { isUuid, loginHref, safeNextPath } from '@/shared/lib';
import { Notice, PageContainer } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// 2단계 인증(인증 앱) 등록. 관리자와 회사 owner 는 필수라서 관리자·브랜드 관리 화면이 여기로 보낸다 (SECURITY 2장).
// 이미 등록했으면 상태만 보여준다. params · searchParams · 쿠키를 읽으므로 호출하는 쪽의 <Suspense> 안에서 쓴다.
export async function MfaSetupPage({ params, searchParams }: Props) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  setRequestLocale(locale as Locale);
  const typedLocale = locale as Locale;
  const rawNext = query.next;
  const next = safeNextPath(typeof rawNext === 'string' ? rawNext : undefined);

  const viewer = await getViewer();
  if (!viewer) redirect({ href: loginHref('/me/security'), locale: typedLocale });
  const t = await getTranslations('mfa.setup');

  let isEnrolled = false;
  if (viewer && isUuid(viewer.id)) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.mfa.listFactors();
    isEnrolled = (data?.totp ?? []).some((factor) => factor.status === 'verified');
  }

  return (
    <PageContainer size="narrow" className="flex flex-col gap-6 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
        <p className="text-sm leading-relaxed text-neutral-600">{t('subtitle')}</p>
      </div>
      {isEnrolled ? (
        <>
          <Notice>{t('enrolled')}</Notice>
          <Link
            href={next}
            className="text-sm font-medium text-neutral-900 underline underline-offset-4"
          >
            {t('continue')}
          </Link>
        </>
      ) : (
        <MfaEnrollForm next={next} />
      )}
    </PageContainer>
  );
}
