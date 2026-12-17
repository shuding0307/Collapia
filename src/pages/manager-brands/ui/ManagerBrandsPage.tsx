import { ArrowLeft } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { BrandLinksBoard } from '@/features/connect-brand';
import { getMyBrandLinks } from '@/entities/org/server';
import { getViewer } from '@/entities/viewer';
import { Link, redirect, type Locale } from '@/shared/i18n';
import { loginHref } from '@/shared/lib';
import { PageContainer } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string }>;
}

// 05-2 브랜드 연결 · 초대 받기. 매니저만 들어올 수 있다. 쿠키를 읽으므로 호출하는 쪽의 <Suspense> 안에서 쓴다.
export async function ManagerBrandsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const typedLocale = locale as Locale;

  const viewer = await getViewer();
  if (!viewer) redirect({ href: loginHref('/me/brands'), locale: typedLocale });
  if (viewer?.role !== 'manager') redirect({ href: '/', locale: typedLocale });

  const [t, links] = await Promise.all([
    getTranslations('brandLinks'),
    getMyBrandLinks(viewer?.id ?? ''),
  ]);

  return (
    <PageContainer size="medium" className="flex flex-col gap-6">
      <Link
        href={viewer?.profileHref ?? '/'}
        className="inline-flex w-fit items-center gap-1 text-sm text-neutral-600 underline underline-offset-4 hover:text-neutral-900"
      >
        <ArrowLeft aria-hidden size={14} strokeWidth={1.5} />
        {t('back')}
      </Link>
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
        <p className="text-sm leading-relaxed text-neutral-600">{t('intro')}</p>
      </div>
      <BrandLinksBoard initial={links} />
    </PageContainer>
  );
}
