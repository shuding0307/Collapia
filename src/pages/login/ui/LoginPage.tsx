import { getTranslations, setRequestLocale } from 'next-intl/server';

import { LoginForm, safeNextPath } from '@/features/log-in';
import { Link, type Locale } from '@/shared/i18n';
import { MOCK_ACCOUNTS, MOCK_PASSWORD } from '@/entities/viewer';
import { buttonStyles, Notice, PageContainer, TextDivider } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// 로그인. 카카오로 바로 들어가거나 이메일로 들어간다. 로그인이 필요한 화면에서 왔으면 `next` 로 돌아간다.
export async function LoginPage({ params, searchParams }: Props) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  setRequestLocale(locale as Locale);
  const t = await getTranslations('login.page');
  const rawNext = query.next;
  const next = safeNextPath(typeof rawNext === 'string' ? rawNext : undefined);

  return (
    <PageContainer size="narrow" className="flex flex-col gap-6 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
        <p className="text-sm text-neutral-600">{t('subtitle')}</p>
      </div>
      {/* 카카오 로그인은 3단계에서 Supabase Auth 로 붙인다. 지금은 로그인한 것으로 보고 돌아갈 곳으로 보낸다. */}
      <Link href={next} className={buttonStyles({ isFullWidth: true })}>
        {t('kakao')}
      </Link>
      <TextDivider>{t('orEmail')}</TextDivider>
      {query.reset === '1' && <Notice>{t('resetDone')}</Notice>}
      <LoginForm next={next} />
      <p className="text-center text-sm">
        <Link
          href="/forgot-password"
          className="text-neutral-600 underline underline-offset-4 hover:text-neutral-900"
        >
          {t('forgot')}
        </Link>
      </p>
      {process.env.NODE_ENV !== 'production' && (
        <Notice title={t('devHintTitle')}>
          {MOCK_ACCOUNTS.map((account) => account.email).join(' · ')} / {MOCK_PASSWORD}
        </Notice>
      )}
      <p className="text-center text-sm text-neutral-600">
        {t('noAccount')}{' '}
        <Link href="/signup" className="font-medium text-neutral-900 underline underline-offset-4">
          {t('signup')}
        </Link>
      </p>
    </PageContainer>
  );
}
