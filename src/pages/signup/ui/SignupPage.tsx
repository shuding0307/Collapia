import { getTranslations, setRequestLocale } from 'next-intl/server';

import { getAuthUser, getViewer } from '@/entities/viewer';
import { SignupForm } from '@/features/sign-up';
import { OnboardingStepper } from '@/features/onboarding';
import { Link, redirect, type Locale } from '@/shared/i18n';
import { PageContainer } from '@/shared/ui';
import { ResumeSignupPanel } from '@/widgets/resume-signup';

interface Props {
  params: Promise<{ locale: string }>;
}

// 01 계정 만들기. 카카오로 바로 가입하거나 이메일로 가입한다. 둘 다 다음은 역할 선택이다.
export async function SignupPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  // 이미 로그인했으면 가입 화면을 보여주지 않는다: 가입을 마치지 않았으면 이어서 할지 묻고, 아니면 홈으로.
  if ((await getAuthUser()) !== null) {
    if (await getViewer()) redirect({ href: '/', locale: locale as Locale });
    return <ResumeSignupPanel />;
  }
  const t = await getTranslations('signup.page');

  return (
    <PageContainer size="narrow" className="flex flex-col gap-6 py-10">
      <div className="flex flex-col gap-3">
        <OnboardingStepper current="account" />
        <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
        <p className="text-sm text-neutral-600">{t('subtitle')}</p>
      </div>
      <SignupForm />
      <p className="text-center text-sm text-neutral-600">
        {t('hasAccount')}{' '}
        <Link href="/login" className="font-medium text-neutral-900 underline underline-offset-4">
          {t('login')}
        </Link>
      </p>
    </PageContainer>
  );
}
