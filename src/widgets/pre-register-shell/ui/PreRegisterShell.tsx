import { ArrowLeft } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { Link } from '@/shared/i18n';
import { PageContainer } from '@/shared/ui';

interface Props {
  children: React.ReactNode;
}

// 사전 신청 폼 화면의 틀: 처음 화면으로 · 머리말(분류 · 제목 · 소개) · 폼 카드.
export async function PreRegisterShell({ children }: Props) {
  const t = await getTranslations('preRegister');

  return (
    <PageContainer size="medium" className="flex flex-col gap-8 py-10 break-keep md:py-16">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 self-start rounded-md text-sm text-neutral-600 hover:text-neutral-900"
      >
        <ArrowLeft aria-hidden size={16} strokeWidth={1.5} />
        {t('backToLanding')}
      </Link>
      <header className="flex flex-col gap-3">
        <p className="text-sm font-medium text-accent">{t('creator.eyebrow')}</p>
        <h1 className="text-3xl leading-tight font-semibold tracking-tight text-neutral-900 md:text-4xl">
          {t('creator.title')}
        </h1>
        <p className="max-w-xl text-base leading-relaxed text-neutral-600 md:text-lg">
          {t('creator.lead')}
        </p>
      </header>
      <div className="rounded-card border border-neutral-200 bg-neutral-0 p-6 md:p-8">
        {children}
      </div>
    </PageContainer>
  );
}
