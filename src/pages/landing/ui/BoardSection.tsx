import { getTranslations } from 'next-intl/server';

import { Avatar, Card, Tag } from '@/shared/ui';

import { LandingSection } from './LandingSection';

type Column = 'applied' | 'reviewing' | 'selected' | 'rejected';

// 보드 예시용 이름. 화면 목업이라 실제 지원자가 아니다.
const COLUMNS: { key: Column; applicants: { name: string; platform: string }[] }[] = [
  {
    key: 'applied',
    applicants: [
      { name: '하늘', platform: 'TikTok' },
      { name: 'Emma', platform: 'Instagram' },
    ],
  },
  { key: 'reviewing', applicants: [{ name: '지우', platform: 'TikTok' }] },
  { key: 'selected', applicants: [{ name: 'Noah', platform: 'YouTube' }] },
  { key: 'rejected', applicants: [{ name: '민준', platform: 'Instagram' }] },
];

const POINTS = ['point1', 'point2', 'point3'] as const;

// 브랜드 쪽 지원자 관리 보드 (13)의 축소판과 그 설명.
export async function BoardSection() {
  const t = await getTranslations('landing.board');

  return (
    <LandingSection id="board" tone="surface">
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <Card className="order-2 bg-neutral-50 p-4 lg:order-1">
          <div role="group" aria-label={t('boardLabel')} className="grid grid-cols-2 gap-3">
            {COLUMNS.map(({ key, applicants }) => (
              <div key={key} className="flex flex-col gap-2">
                <p className="flex items-center justify-between px-1 text-sm font-medium text-neutral-900">
                  {t(key)}
                  <span className="text-xs font-normal text-neutral-500 tabular-nums">
                    {applicants.length}
                  </span>
                </p>
                {applicants.map((applicant) => (
                  <div
                    key={applicant.name}
                    className="flex items-center gap-2.5 rounded-control border border-neutral-200 bg-neutral-0 p-3"
                  >
                    <Avatar name={applicant.name} size="sm" />
                    <div className="flex min-w-0 flex-col gap-1">
                      <p className="truncate text-sm font-medium text-neutral-900">
                        {applicant.name}
                      </p>
                      <Tag className="self-start">{applicant.platform}</Tag>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </Card>

        <div className="order-1 flex flex-col gap-5 lg:order-2">
          <h2 id="board-title" className="text-2xl font-semibold text-neutral-900 md:text-3xl">
            {t('title')}
          </h2>
          <p className="max-w-xl leading-relaxed text-neutral-600">{t('description')}</p>
          <ul className="flex flex-col gap-2 text-sm leading-relaxed text-neutral-600">
            {POINTS.map((point) => (
              <li key={point} className="flex gap-2.5">
                <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-neutral-400" />
                {t(point)}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </LandingSection>
  );
}
