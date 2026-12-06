import { getTranslations, setRequestLocale } from 'next-intl/server';

import { OnboardingStepper } from '@/features/onboarding';
import { VerifyEmailPanel } from '@/features/sign-up';
import { redirect, type Locale } from '@/shared/i18n';
import { PageContainer } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// 가입 뒤 이메일 인증 안내. 이메일이 없는 주소로 오면 가입 화면으로 보낸다.
export async function SignupVerifyPage({ params, searchParams }: Props) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  setRequestLocale(locale as Locale);
  const email = typeof query.email === 'string' ? query.email : '';
  if (email === '') redirect({ href: '/signup', locale: locale as Locale });
  const t = await getTranslations('signup.verify');

  return (
    <PageContainer size="narrow" className="flex flex-col gap-6 py-10">
      <div className="flex flex-col gap-3">
        <OnboardingStepper current="account" />
        <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
      </div>
      <VerifyEmailPanel email={email} />
    </PageContainer>
  );
}
