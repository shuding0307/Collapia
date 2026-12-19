import { getTranslations } from 'next-intl/server';

import { SignOutButton } from '@/features/sign-out';
import { Link } from '@/shared/i18n';
import { buttonStyles, PageContainer } from '@/shared/ui';

// 가입을 하다 만 사람(계정은 있고 프로필이 없음)이 로그인·가입 화면을 열었을 때 보여준다.
// 말없이 온보딩으로 보내면 로그인 버튼이 동작하지 않는 것처럼 보여서, 이어서 할지 다른 계정으로 갈지 고르게 한다.
export async function ResumeSignupPanel() {
  const t = await getTranslations('signup.resume');

  return (
    <PageContainer size="narrow" className="flex flex-col gap-6 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
        <p className="text-sm text-neutral-600">{t('description')}</p>
      </div>
      <div className="flex flex-col gap-3">
        <Link href="/onboarding" className={buttonStyles({ variant: 'primary' })}>
          {t('continue')}
        </Link>
        <SignOutButton className={buttonStyles({ className: 'w-full justify-center' })} />
      </div>
      <p className="text-sm text-neutral-500">{t('signOutHint')}</p>
    </PageContainer>
  );
}
