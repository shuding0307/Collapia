import { ShieldCheck, TriangleAlert, type LucideIcon } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { Card, Reveal } from '@/shared/ui';

const ITEMS: { key: 'verified' | 'report'; icon: LucideIcon }[] = [
  { key: 'verified', icon: ShieldCheck },
  { key: 'report', icon: TriangleAlert },
];

// 안전한 협업 환경: 기업 인증 · 신고.
export async function CreatorTrust() {
  const t = await getTranslations('landing.creator.trust');

  return (
    <section
      aria-labelledby="creator-trust-title"
      className="grid items-center gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
    >
      <Reveal className="flex flex-col gap-2.5">
        <h2
          id="creator-trust-title"
          className="text-2xl leading-snug font-semibold text-neutral-900 md:text-[28px] md:leading-snug"
        >
          {t('title')}
        </h2>
        <p className="text-[15px] leading-relaxed text-neutral-600">{t('description')}</p>
      </Reveal>
      <ul className="grid gap-3 sm:grid-cols-2">
        {ITEMS.map(({ key, icon: Icon }, index) => (
          <Reveal as="li" key={key} index={index + 1}>
            <Card className="flex h-full flex-col gap-2 p-5">
              <Icon aria-hidden size={28} strokeWidth={1.5} className="text-accent" />
              <h3 className="mt-1 font-semibold text-neutral-900">{t(`${key}.title`)}</h3>
              <p className="text-[13px] leading-relaxed text-neutral-600">
                {t(`${key}.description`)}
              </p>
            </Card>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
