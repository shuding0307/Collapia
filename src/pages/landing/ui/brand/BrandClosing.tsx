import { Info, Settings, ShieldCheck } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { OrgVerifiedBadge } from '@/entities/org';
import { Card, PageContainer, Reveal } from '@/shared/ui';

import { BrandSignupLink } from './BrandHeroSection';

// 브랜드 인증 안내와 마지막 CTA 를 노트북 한 화면에 함께 보여준다.
export async function BrandClosing() {
  const t = await getTranslations('landing.brand');

  return (
    <div className="py-16 break-keep md:flex md:min-h-[720px] md:items-center md:py-10">
      <PageContainer className="flex flex-col gap-12">
        <section
          aria-labelledby="brand-trust-title"
          className="grid items-center gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
        >
          <Reveal className="flex flex-col gap-3">
            <h2
              id="brand-trust-title"
              className="text-2xl leading-snug font-semibold text-neutral-900 md:text-3xl md:leading-snug"
            >
              {t('trust.title')}
            </h2>
            <p className="text-base leading-relaxed text-neutral-600 md:whitespace-pre-line">
              {t('trust.description')}
            </p>
            <p className="mt-1 flex items-center gap-2 text-sm text-neutral-500">
              <Info aria-hidden size={16} strokeWidth={1.5} className="shrink-0 text-accent" />
              {t('trust.limit')}
            </p>
          </Reveal>
          <ul className="flex flex-col gap-3">
            <Reveal as="li" index={1}>
              <Card className="flex items-center justify-between gap-4 p-5">
                <div className="flex flex-col items-start gap-2.5">
                  <OrgVerifiedBadge domain={null} />
                  <h3 className="font-semibold text-neutral-900">{t('trust.badge')}</h3>
                </div>
                <ShieldCheck
                  aria-hidden
                  size={48}
                  strokeWidth={1.25}
                  className="shrink-0 text-accent"
                />
              </Card>
            </Reveal>
            <Reveal as="li" index={2}>
              <Card className="flex items-start gap-3.5 p-5">
                <Settings
                  aria-hidden
                  size={24}
                  strokeWidth={1.5}
                  className="mt-0.5 shrink-0 text-accent"
                />
                <div className="flex flex-col gap-1.5">
                  <h3 className="font-semibold text-neutral-900">{t('trust.terms.title')}</h3>
                  <p className="text-sm leading-relaxed text-neutral-600 md:whitespace-pre-line">
                    {t('trust.terms.description')}
                  </p>
                </div>
              </Card>
            </Reveal>
          </ul>
        </section>
        <Reveal>
          <section
            aria-labelledby="brand-cta-title"
            className="flex flex-col gap-5 rounded-2xl border border-neutral-200 bg-accent-subtle p-5 md:px-8 md:py-7 lg:flex-row lg:items-center lg:justify-between"
          >
            <div className="flex flex-col gap-2">
              <h2 id="brand-cta-title" className="text-2xl font-semibold text-neutral-900">
                {t('cta.title')}
              </h2>
              <p className="text-base leading-relaxed text-neutral-600">{t('cta.description')}</p>
            </div>
            <BrandSignupLink label={t('cta.primary')} className="self-start lg:self-auto" />
          </section>
        </Reveal>
      </PageContainer>
    </div>
  );
}
