import { BadgeCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Badge } from '@/shared/ui';

interface Props {
  /** 도메인 메일로 인증했으면 확인된 도메인 */
  domain: string | null;
}

// 인증된 브랜드에만 쓴다. 미인증 브랜드는 아무것도 그리지 않는다 (policy/brand-verification).
export function OrgVerifiedBadge({ domain }: Props) {
  const t = useTranslations('org');
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      <Badge icon={<BadgeCheck aria-hidden size={12} strokeWidth={1.5} />}>{t('verified')}</Badge>
      {domain && (
        <span className="text-xs text-neutral-500">{t('domainVerified', { domain })}</span>
      )}
    </span>
  );
}
