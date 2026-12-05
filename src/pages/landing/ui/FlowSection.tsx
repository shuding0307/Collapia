import { getTranslations } from 'next-intl/server';

import { Link } from '@/shared/i18n';
import { buttonStyles, Card } from '@/shared/ui';

import { LandingSection } from './LandingSection';

const STEPS = ['step1', 'step2', 'step3', 'step4'] as const;

interface Props {
  role: 'creator' | 'brand';
}

async function FlowColumn({ role }: Props) {
  const t = await getTranslations(`landing.flow.${role}`);
  return (
    <Card as="article" className="flex flex-col gap-6 p-6 md:p-8">
      <h3 className="text-lg font-semibold text-neutral-900">{t('label')}</h3>
      <ol className="flex flex-col gap-5">
        {STEPS.map((step, index) => (
          <li key={step} className="flex gap-4">
            <span
              aria-hidden
              className="flex size-7 shrink-0 items-center justify-center rounded-full border border-neutral-200 text-sm text-neutral-600 tabular-nums"
            >
              {index + 1}
            </span>
            <div className="flex flex-col gap-1">
              <p className="font-medium text-neutral-900">{t(`${step}.title`)}</p>
              <p className="text-sm leading-relaxed text-neutral-600">{t(`${step}.description`)}</p>
            </div>
          </li>
        ))}
      </ol>
      <Link href="/signup" className={buttonStyles({ className: 'mt-auto self-start' })}>
        {t('cta')}
      </Link>
    </Card>
  );
}

// 크리에이터와 브랜드, 두 쪽의 진행 순서 (스토리보드).
export async function FlowSection() {
  const t = await getTranslations('landing.flow');
  return (
    <LandingSection id="flow" tone="surface">
      <div className="flex flex-col gap-10">
        <h2
          id="flow-title"
          className="max-w-2xl text-2xl font-semibold text-neutral-900 md:text-3xl"
        >
          {t('title')}
        </h2>
        <div className="grid gap-4 md:grid-cols-2 md:gap-6">
          <FlowColumn role="creator" />
          <FlowColumn role="brand" />
        </div>
      </div>
    </LandingSection>
  );
}
