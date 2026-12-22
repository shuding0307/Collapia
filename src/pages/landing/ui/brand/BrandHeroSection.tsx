import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { Link } from '@/shared/i18n';
import { buttonStyles, PageContainer } from '@/shared/ui';

import { RoleTabList } from '../LandingRoleTabs';
import { BrandHeroIllustration } from './BrandHeroIllustration';

export async function BrandHeroSection() {
  const t = await getTranslations('landing.brand.hero');

  return (
    <section
      aria-labelledby="brand-hero-title"
      className="border-b border-neutral-200 bg-accent-subtle pt-8 pb-14 break-keep md:flex md:min-h-[620px]"
    >
      <PageContainer className="flex flex-col gap-10 md:flex-1">
        <RoleTabList />
        <div className="flex flex-col gap-10 md:my-auto lg:flex-row lg:items-center lg:justify-between">
          <div className="reveal-on-load flex min-w-0 flex-col items-start gap-5">
            <h1
              id="brand-hero-title"
              className="text-3xl leading-tight font-semibold tracking-tight text-neutral-900 md:text-[44px] md:leading-[1.28] md:whitespace-pre-line"
            >
              {t.rich('title', {
                accent: (chunks) => <span className="text-accent">{chunks}</span>,
              })}
            </h1>
            <p className="text-base leading-relaxed text-neutral-600 md:text-lg md:whitespace-pre-line">
              {t('description')}
            </p>
            <BrandSignupLink label={t('primary')} className="mt-2" />
          </div>
          <BrandHeroIllustration />
        </div>
      </PageContainer>
    </section>
  );
}

// "무료로 공고 올리기": 가입부터 (회사 · 매니저 역할은 온보딩에서 고른다). 히어로와 마지막 CTA 가 같이 쓴다.
export function BrandSignupLink({ label, className }: { label: string; className?: string }) {
  return (
    <Link
      href="/signup"
      className={buttonStyles({
        variant: 'primary',
        className: `h-12 px-5 text-base ${className ?? ''}`,
      })}
    >
      {label}
      <ArrowRight aria-hidden size={16} strokeWidth={1.5} />
    </Link>
  );
}
