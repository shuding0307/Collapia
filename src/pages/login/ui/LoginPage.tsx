import { getTranslations, setRequestLocale } from 'next-intl/server';

import { getAuthUser, getViewer } from '@/entities/viewer';
import { LoginForm } from '@/features/log-in';
import { Link, redirect, type Locale } from '@/shared/i18n';
import { safeNextPath } from '@/shared/lib';
import { Notice, PageContainer } from '@/shared/ui';
import { ResumeSignupPanel } from '@/widgets/resume-signup';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// 로그인. 카카오로 바로 들어가거나 이메일로 들어간다. 로그인이 필요한 화면에서 왔으면 `next` 로 돌아간다.
export async function LoginPage({ params, searchParams }: Props) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  setRequestLocale(locale as Locale);
  const rawNext = query.next;
  const next = safeNextPath(typeof rawNext === 'string' ? rawNext : undefined);
  // 이미 로그인했으면 로그인 화면을 보여주지 않는다: 가입을 마치지 않았으면 이어서 할지 묻고, 아니면 가려던 곳(없으면 홈)으로.
  if ((await getAuthUser()) !== null) {
    if (await getViewer()) redirect({ href: next, locale: locale as Locale });
    return <ResumeSignupPanel />;
  }
  const t = await getTranslations('login.page');

  return (
    <PageContainer size="narrow" className="flex flex-col gap-6 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
        <p className="text-sm text-neutral-600">{t('subtitle')}</p>
      </div>
      {/* 카카오로 로그인 버튼은 잠시 숨김 (수현, 2026-12-06). 다시 켤 때 KakaoLoginButton 을 되살린다. */}
      {query.reset === '1' && <Notice>{t('resetDone')}</Notice>}
      {query.error === 'link' && <Notice tone="warning">{t('linkExpired')}</Notice>}
      <LoginForm next={next} />
      <p className="text-center text-sm">
        <Link
          href="/forgot-password"
          className="text-neutral-600 underline underline-offset-4 hover:text-neutral-900"
        >
          {t('forgot')}
        </Link>
      </p>
      <p className="text-center text-sm text-neutral-600">
        {t('noAccount')}{' '}
        <Link href="/signup" className="font-medium text-neutral-900 underline underline-offset-4">
          {t('signup')}
        </Link>
      </p>
    </PageContainer>
  );
}
