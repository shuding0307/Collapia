import { getTranslations, setRequestLocale } from 'next-intl/server';

import { NewPasswordForm } from '@/features/reset-password';
import { Link, type Locale } from '@/shared/i18n';
import { buttonStyles, Notice, PageContainer } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// 새 비밀번호 정하기. 재설정 메일의 링크(`token`)로만 들어올 수 있고, 링크가 없거나 유효하지 않으면 다시 받도록 안내한다.
// 목업: token=expired 면 만료된 링크로 본다. 3단계에서 Supabase 의 복구 세션으로 바꾼다.
export async function ResetPasswordPage({ params, searchParams }: Props) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  setRequestLocale(locale as Locale);
  const t = await getTranslations('resetPassword.reset');
  const token = typeof query.token === 'string' ? query.token : '';
  const isValid = token !== '' && token !== 'expired';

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
