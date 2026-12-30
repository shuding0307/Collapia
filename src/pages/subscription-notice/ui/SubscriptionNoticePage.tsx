import { getTranslations } from 'next-intl/server';

import { Card, PageContainer, PageHeader, SectionHeading } from '@/shared/ui';

// 요금제별 포함 범위 (docs/policy/subscription.md). Free 는 영상 관리를 쓸 수 없다.
const PLANS = [
  { key: 'free', creators: null, videos: null },
  { key: 'basic', creators: 15, videos: 450 },
  { key: 'pro', creators: 50, videos: 1500 },
] as const;

const CELL = 'border-b border-neutral-200 px-4 py-3 text-left align-top';

// 영상 관리 구독 안내. 이용약관 제16조의4 의 30일 사전 고지 문안 (docs/legal/subscription-notice.md).
export async function SubscriptionNoticePage() {
  const t = await getTranslations('subscriptionNotice');
  const whatItems = t.raw('what.items') as string[];
  const cancelItems = t.raw('cancel.items') as string[];

  return (
    <PageContainer size="medium" className="flex flex-col gap-10">
      <PageHeader title={t('title')} description={t('lead')} />

      <Card as="section" aria-labelledby="notice-free" className="flex flex-col gap-2">
        <h2 id="notice-free" className="text-base font-semibold text-neutral-900">
          {t('free.title')}
        </h2>
        <p className="text-sm leading-relaxed text-neutral-600">{t('free.body')}</p>
      </Card>

      <section aria-labelledby="notice-what" className="flex flex-col gap-3">
        <SectionHeading title={<span id="notice-what">{t('what.title')}</span>} />
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm leading-relaxed text-neutral-600">
          {whatItems.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="notice-pricing" className="flex flex-col gap-3">
        <SectionHeading
          title={<span id="notice-pricing">{t('pricing.title')}</span>}
          description={t('pricing.note')}
        />
        <div className="overflow-x-auto rounded-card border border-neutral-200 bg-neutral-0">
          <table className="w-full min-w-[32rem] border-collapse text-sm">
            <caption className="sr-only">{t('pricing.caption')}</caption>
            <thead className="bg-neutral-50 text-neutral-600">
              <tr>
                <th scope="col" className={`${CELL} font-medium`}>
                  {t('pricing.plan')}
                </th>
                <th scope="col" className={`${CELL} font-medium`}>
                  {t('pricing.monthly')}
                </th>
                <th scope="col" className={`${CELL} font-medium`}>
                  {t('pricing.scope')}
                </th>
              </tr>
            </thead>
            <tbody className="text-neutral-900">
              {PLANS.map((plan) => (
                <tr key={plan.key} className="last:[&>*]:border-b-0">
                  <th scope="row" className={`${CELL} font-semibold`}>
                    {t(`pricing.plans.${plan.key}`)}
                  </th>
                  <td className={`${CELL} tabular-nums`}>{t(`pricing.price.${plan.key}`)}</td>
                  <td className={`${CELL} text-neutral-600 tabular-nums`}>
                    {plan.creators === null ? (
                      t('pricing.none')
                    ) : (
                      <>
                        {t('pricing.creators', { count: plan.creators })}
                        <br />
                        {t('pricing.videos', { count: plan.videos.toLocaleString('en-US') })}
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm leading-relaxed text-neutral-500">{t('pricing.currency')}</p>
        <p className="text-sm leading-relaxed text-neutral-500">{t('pricing.overage')}</p>
      </section>

      <section aria-labelledby="notice-schedule" className="flex flex-col gap-3">
        <SectionHeading title={<span id="notice-schedule">{t('schedule.title')}</span>} />
        <div className="overflow-x-auto rounded-card border border-neutral-200 bg-neutral-0">
          <table className="w-full min-w-[28rem] border-collapse text-sm">
            <caption className="sr-only">{t('schedule.caption')}</caption>
            <thead className="bg-neutral-50 text-neutral-600">
              <tr>
                <th scope="col" className={`${CELL} font-medium`}>
                  {t('schedule.date')}
                </th>
                <th scope="col" className={`${CELL} font-medium`}>
                  {t('schedule.what')}
                </th>
              </tr>
            </thead>
            <tbody className="text-neutral-900">
              <tr className="last:[&>*]:border-b-0">
                <th scope="row" className={`${CELL} font-semibold whitespace-nowrap`}>
                  {t('schedule.open')}
                </th>
                <td className={`${CELL} text-neutral-600`}>{t('schedule.openBody')}</td>
              </tr>
              <tr className="last:[&>*]:border-b-0">
                <th scope="row" className={`${CELL} font-semibold whitespace-nowrap`}>
                  {t('schedule.billing')}
                </th>
                <td className={`${CELL} text-neutral-600`}>{t('schedule.billingBody')}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-sm leading-relaxed text-neutral-500">{t('schedule.note')}</p>
      </section>

      <section aria-labelledby="notice-ending" className="flex flex-col gap-2">
        <SectionHeading title={<span id="notice-ending">{t('ending.title')}</span>} />
        <p className="text-sm leading-relaxed text-neutral-600">{t('ending.body')}</p>
      </section>

      <section aria-labelledby="notice-cancel" className="flex flex-col gap-3">
        <SectionHeading title={<span id="notice-cancel">{t('cancel.title')}</span>} />
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm leading-relaxed text-neutral-600">
          {cancelItems.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <div className="flex flex-col gap-2 border-t border-neutral-200 pt-6 text-sm leading-relaxed text-neutral-600">
        <p>{t('consent')}</p>
        <p>{t('contact')}</p>
      </div>
    </PageContainer>
  );
}
