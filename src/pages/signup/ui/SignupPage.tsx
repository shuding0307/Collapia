import { getTranslations, setRequestLocale } from 'next-intl/server';

import { SignupForm } from '@/features/sign-up';
import { OnboardingStepper } from '@/features/onboarding';
import { Link, type Locale } from '@/shared/i18n';
import { buttonStyles, PageContainer, TextDivider } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string }>;
}

// 01 계정 만들기. 카카오로 바로 가입하거나 이메일로 가입한다. 둘 다 다음은 역할 선택이다.
export async function SignupPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations('signup.page');

  return (
    <PageContainer size="narrow" className="flex flex-col gap-6 py-10">
      <div className="flex flex-col gap-3">
        <OnboardingStepper current="account" />
        <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
        <p className="text-sm text-neutral-600">{t('subtitle')}</p>
      </div>
      {/* 카카오 로그인은 3단계에서 Supabase Auth 로 붙인다. 지금은 가입을 마친 것으로 보고 역할 선택으로 보낸다. */}
      <Link href="/onboarding" className={buttonStyles({ isFullWidth: true })}>
        {t('kakao')}
      </Link>
      <TextDivider>{t('orEmail')}</TextDivider>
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
