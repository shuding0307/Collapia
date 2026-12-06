import { getTranslations, setRequestLocale } from 'next-intl/server';

import { ForgotPasswordForm } from '@/features/reset-password';
import { Link, type Locale } from '@/shared/i18n';
import { PageContainer } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string }>;
}

// 비밀번호 찾기. 가입한 이메일로 재설정 링크를 보낸다.
export async function ForgotPasswordPage({ params }: Props) {
  setRequestLocale((await params).locale as Locale);
  const t = await getTranslations('resetPassword.forgot');
  return (
    <PageContainer size="narrow" className="flex flex-col gap-6 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
        <p className="text-sm text-neutral-600">{t('subtitle')}</p>
      </div>
      <ForgotPasswordForm />
      <p className="text-center text-sm text-neutral-600">
        <Link href="/login" className="font-medium text-neutral-900 underline underline-offset-4">
          {t('backToLogin')}
        </Link>
      </p>
    </PageContainer>
  );
}
