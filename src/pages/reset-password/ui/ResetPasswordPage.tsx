import { getTranslations, setRequestLocale } from 'next-intl/server';

import { getAuthUser } from '@/entities/viewer';
import { NewPasswordForm } from '@/features/reset-password';
import { Link, type Locale } from '@/shared/i18n';
import { buttonStyles, Notice, PageContainer } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string }>;
}

// 새 비밀번호 정하기. 재설정 메일의 링크로 들어와 세션이 생긴 사람만 쓸 수 있고, 아니면 메일을 다시 받도록 안내한다.
export async function ResetPasswordPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const [t, user] = await Promise.all([getTranslations('resetPassword.reset'), getAuthUser()]);
  // 재설정 메일 링크로 들어오면 /api/auth/callback 이 세션을 만들어 둔다. 세션이 없으면 링크가 없거나 만료된 것이다.
  const isValid = user !== null;

  return (
    <PageContainer size="narrow" className="flex flex-col gap-6 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
        {isValid && <p className="text-sm text-neutral-600">{t('subtitle')}</p>}
      </div>
      {isValid ? (
        <NewPasswordForm />
      ) : (
        <div className="flex flex-col gap-4">
          <Notice tone="warning" title={t('invalidTitle')}>
            {t('invalidBody')}
          </Notice>
          <Link href="/forgot-password" className={buttonStyles({ variant: 'primary' })}>
            {t('requestAgain')}
          </Link>
        </div>
      )}
    </PageContainer>
  );
}
