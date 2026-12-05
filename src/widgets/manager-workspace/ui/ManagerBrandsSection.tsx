import { getTranslations } from 'next-intl/server';

import { Link } from '@/shared/i18n';
import { Avatar, Badge, buttonStyles, Card } from '@/shared/ui';

import { viewerOwnsManager } from './viewerIsManager';

export interface ManagerBrandRow {
  slug: string;
  name: string;
  industry: string;
  isVerified: boolean;
  /** 지금 게시 중인 공고 수 */
  openJobCount: number;
  status: 'requested' | 'connected';
}

interface Props {
  managerId: string;
  brands: ManagerBrandRow[];
  /** 미인증 브랜드가 동시에 게시할 수 있는 공고 수 */
  unverifiedLimit: number;
}

// 대행 중인 브랜드. 다른 사람에게는 연결된 브랜드만 보이고, 본인에게는 연결 요청 중인 브랜드와 게시 가능 여부·버튼이 함께 보인다.
export async function ManagerBrandsSection({ managerId, brands, unverifiedLimit }: Props) {
  const [t, isOwner] = await Promise.all([
    getTranslations('managerPage.brands'),
    viewerOwnsManager(managerId),
  ]);
  const rows = isOwner ? brands : brands.filter((brand) => brand.status === 'connected');

  return (
    <Card
      as="section"
      aria-labelledby="manager-brands-title"
      className="flex flex-col gap-4 p-5 md:p-6"
    >
      <h2 id="manager-brands-title" className="text-lg font-semibold text-neutral-900">
        {t('title')}
      </h2>
      {rows.length === 0 ? (
        <p className="text-sm text-neutral-500">{t('empty')}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-neutral-200">
          {rows.map((brand) => {
            const detail = !isOwner
              ? brand.industry
              : brand.status === 'requested'
                ? t('requestedLine', { name: brand.name })
                : brand.isVerified
                  ? t('connectedVerified')
                  : t('connectedUnverified', { count: brand.openJobCount, limit: unverifiedLimit });
            return (
              <li
                key={brand.slug}
                className="relative flex items-center gap-4 py-4 first:pt-0 last:pb-0"
              >
                <Avatar name={brand.name} shape="square" size="lg" />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <Link
                    href={`/brands/${brand.slug}`}
                    className="font-semibold text-neutral-900 after:absolute after:inset-0 hover:underline"
                  >
                    {brand.name}
                    <span className="font-normal text-neutral-600"> ({brand.industry})</span>
                  </Link>
                  <p className="text-sm text-neutral-600">{detail}</p>
                </div>
                <Badge className={brand.status === 'requested' ? 'border-dashed' : undefined}>
                  {t(`status.${brand.status}`)}
                </Badge>
              </li>
            );
          })}
        </ul>
      )}
      {isOwner && (
        <div className="flex flex-wrap gap-2">
          <Link href="/me/brands" className={buttonStyles()}>
            {t('connectBrand')}
          </Link>
          <Link href="/me/verify" className={buttonStyles()}>
            {t('applyVerification')}
          </Link>
        </div>
      )}
    </Card>
  );
}
