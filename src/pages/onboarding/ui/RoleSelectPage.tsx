import { getTranslations, setRequestLocale } from 'next-intl/server';

import { OnboardingStepper, RoleCards } from '@/features/onboarding';
import { requireOnboardingAccess } from '../lib/requireOnboardingAccess';
import type { Locale } from '@/shared/i18n';
import { Notice, PageContainer } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string }>;
}

// 01-1 역할 선택. 한 번 고르면 바꿀 수 없다 (정책: 계정·역할).
export async function RoleSelectPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  await requireOnboardingAccess(locale as Locale, '/onboarding');
  const t = await getTranslations('onboarding.role');

  return (
    <PageContainer size="medium" className="flex flex-col gap-6 py-10">
      <div className="flex flex-col gap-3">
        <OnboardingStepper current="role" />
        <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
        <p className="text-sm text-neutral-600">{t('subtitle')}</p>
      </div>
      <RoleCards />
      <Notice>{t('notice')}</Notice>
    </PageContainer>
  );
}
