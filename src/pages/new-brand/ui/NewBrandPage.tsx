import { ArrowLeft } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { NewBrandForm } from '@/features/create-brand';
import { getViewer } from '@/entities/viewer';
import { Link, redirect, type Locale } from '@/shared/i18n';
import { loginHref } from '@/shared/lib';
import { Notice, PageContainer } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string }>;
}

// 새 브랜드 등록. 매니저만 들어올 수 있다. 쿠키를 읽으므로 호출하는 쪽의 <Suspense> 안에서 쓴다.
export async function NewBrandPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const typedLocale = locale as Locale;

  const viewer = await getViewer();
  if (!viewer) redirect({ href: loginHref('/me/brands/new'), locale: typedLocale });
  if (viewer?.role !== 'manager') redirect({ href: '/', locale: typedLocale });

  const t = await getTranslations('newBrand');

  return (
    <PageContainer size="narrow" className="flex flex-col gap-6">
      <Link
        href="/me/brands"
        className="inline-flex w-fit items-center gap-1 text-sm text-neutral-600 underline underline-offset-4 hover:text-neutral-900"
      >
        <ArrowLeft aria-hidden size={14} strokeWidth={1.5} />
        {t('back')}
      </Link>
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
        <p className="text-sm leading-relaxed text-neutral-600">{t('intro')}</p>
      </div>
      <Notice>{t('notice')}</Notice>
      <NewBrandForm defaultCountry={typedLocale === 'ko' ? 'KR' : 'US'} />
    </PageContainer>
  );
}
