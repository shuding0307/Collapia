import { getTranslations, setRequestLocale } from 'next-intl/server';

import {
  CompanyOnboarding,
  CreatorInfoForm,
  isOnboardingRole,
  ManagerInfoForm,
  OnboardingStepper,
} from '@/features/onboarding';
import { redirect, type Locale } from '@/shared/i18n';
import { requireOnboardingAccess } from '../lib/requireOnboardingAccess';
import { PageContainer } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ role?: string | string[] }>;
}

// 01-2 · 01-3 역할별 기본 정보. 역할이 없거나 알 수 없으면 역할 선택으로 돌려보낸다.
export async function InfoPage({ params, searchParams }: Props) {
  const [{ locale }, { role }] = await Promise.all([params, searchParams]);
  setRequestLocale(locale as Locale);
  const typedLocale = locale as Locale;
  await requireOnboardingAccess(typedLocale, '/onboarding');
  const roleValue = Array.isArray(role) ? role[0] : role;
  if (!isOnboardingRole(roleValue)) redirect({ href: '/onboarding', locale: typedLocale });
  if (!isOnboardingRole(roleValue)) return null;

  const t = await getTranslations(`onboarding.${roleValue}`);
  // 화면 언어를 거주 국가·사용 언어의 기본값으로 쓴다.
  const defaultCountry = typedLocale === 'ko' ? 'KR' : 'US';

  return (
    <PageContainer size="narrow" className="flex flex-col gap-6 py-10">
      <div className="flex flex-col gap-3">
        <OnboardingStepper role={roleValue} current="info" />
        <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
        {/* 크리에이터는 안내 문구 없이 제목만 (2026-12-22, 수현) */}
        {t.has('subtitle') && <p className="text-sm text-neutral-600">{t('subtitle')}</p>}
      </div>
      {roleValue === 'creator' && (
        <CreatorInfoForm defaultCountry={defaultCountry} defaultLanguage={typedLocale} />
      )}
      {roleValue === 'company' && <CompanyOnboarding defaultCountry={defaultCountry} />}
      {roleValue === 'manager' && <ManagerInfoForm />}
    </PageContainer>
  );
}
