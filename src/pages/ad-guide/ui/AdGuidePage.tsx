import { getTranslations, setRequestLocale } from 'next-intl/server';

import { Link, type Locale } from '@/shared/i18n';
import { buttonStyles, PageContainer } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string }>;
}

const SECTIONS = ['rule', 'responsibility', 'whatWeDo', 'violation'] as const;
const ITEM_COUNT = { rule: 3, responsibility: 3, whatWeDo: 3, violation: 3 } as const;

// 회사용 광고 표기 안내 (공개, 검색엔진 노출). 가입·공고 등록의 고지 박스가 여기로 연결되고, 영업·소개 자료에서도 이 주소를 쓴다 (policy/ad-disclosure).
export async function AdGuidePage({ params }: Props) {
  setRequestLocale((await params).locale as Locale);
  const t = await getTranslations('adGuide');

  return (
    <PageContainer size="medium" className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
        <p className="text-base leading-relaxed text-neutral-700">{t('lead')}</p>
      </div>
      {SECTIONS.map((section) => (
        <section key={section} aria-labelledby={`guide-${section}`} className="flex flex-col gap-3">
          <h2 id={`guide-${section}`} className="text-lg font-semibold text-neutral-900">
            {t(`sections.${section}.title`)}
          </h2>
          <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed text-neutral-700">
            {Array.from({ length: ITEM_COUNT[section] }, (_, index) => (
              <li key={index}>{t(`sections.${section}.items.${index}`)}</li>
            ))}
          </ul>
        </section>
      ))}
      <p className="text-sm text-neutral-500">{t('disclaimer')}</p>
      <div>
        <Link href="/signup" className={buttonStyles({ variant: 'primary' })}>
          {t('cta')}
        </Link>
      </div>
    </PageContainer>
  );
}
