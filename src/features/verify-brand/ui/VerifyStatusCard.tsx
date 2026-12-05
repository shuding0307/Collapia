import { BadgeCheck, Clock } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Link } from '@/shared/i18n';
import { buttonStyles, Card } from '@/shared/ui';

import type { VerifyOutcome } from '../model/types';

interface Props {
  outcome: VerifyOutcome;
  /** 이어서 갈 곳 (회사: 공고 등록, 매니저: 연결한 브랜드) */
  nextHref: string;
  nextLabel: string;
}

// 제출 뒤 상태: 바로 승인(도메인 확인) 또는 관리자 검토 중. 검토 중에도 공고 게시·지원자 관리·채팅은 그대로 쓴다.
export function VerifyStatusCard({ outcome, nextHref, nextLabel }: Props) {
  const t = useTranslations('verify.status');
  const isApproved = outcome.status === 'approved';
  const Icon = isApproved ? BadgeCheck : Clock;

  return (
    <Card as="section" aria-live="polite" className="flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <Icon
          aria-hidden
          size={24}
          strokeWidth={1.5}
          className="mt-0.5 shrink-0 text-neutral-900"
        />
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold text-neutral-900">
            {isApproved ? t('approvedTitle') : t('pendingTitle')}
          </h2>
          <p className="text-sm leading-relaxed text-neutral-600">
            {isApproved
              ? t('approvedBody', { domain: outcome.domain })
              : outcome.reviewNote === 'domainCheck'
                ? t('pendingDomainCheck')
                : t('pendingBody')}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={nextHref} className={buttonStyles({ variant: 'primary' })}>
          {nextLabel}
        </Link>
      </div>
    </Card>
  );
}
