import { useTranslations } from 'next-intl';

import { Link } from '@/shared/i18n';
import { Avatar, Card } from '@/shared/ui';

import type { OrgManager } from '../model/types';

interface Props {
  managers: OrgManager[];
  /** 목록 아래 (owner·admin 에게만 보이는 초대·요청 확인) */
  footer?: React.ReactNode;
}

// 이 브랜드의 공고를 대신 올리는 매니저·에이전시. 매니저가 올린 공고에는 "브랜드 · 담당 매니저 이름"이 함께 보인다.
export function OrgManagersCard({ managers, footer }: Props) {
  const t = useTranslations('org.managers');

  return (
    <Card
      as="section"
      aria-labelledby="org-managers-title"
      className="flex flex-col gap-4 p-5 md:p-6"
    >
      <h2 id="org-managers-title" className="text-lg font-semibold text-neutral-900">
        {t('title')}
      </h2>
      {managers.length === 0 ? (
        <p className="text-sm text-neutral-500">{t('empty')}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {managers.map((manager) => (
            <li key={manager.id} className="flex items-center gap-3">
              <Avatar name={manager.name} />
              <div className="flex min-w-0 flex-col">
                <Link
                  href={`/managers/${manager.id}`}
                  className="truncate font-medium text-neutral-900 underline-offset-2 hover:underline"
                >
                  {manager.name}
                  {manager.agencyName && (
                    <span className="font-normal text-neutral-600"> · {manager.agencyName}</span>
                  )}
                </Link>
                <span className="text-sm text-neutral-500">{t(`via.${manager.connectedVia}`)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
      {footer}
    </Card>
  );
}
