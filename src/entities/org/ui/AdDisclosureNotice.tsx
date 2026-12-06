import { useTranslations } from 'next-intl';

import { Link } from '@/shared/i18n';
import { Notice } from '@/shared/ui';

interface Props {
  /** full: 가입 때 전체 고지, short: 공고 게시 때 짧은 고지 */
  variant?: 'full' | 'short';
}

// 회사·매니저에게 "광고 표기와 계약이 필수"임을 분명히 알리는 고지 박스 (policy/ad-disclosure 회사에 알리기).
export function AdDisclosureNotice({ variant = 'full' }: Props) {
  const t = useTranslations('adDisclosure.notice');
  return (
    <Notice title={t('title')}>
      {t(variant === 'full' ? 'body' : 'bodyShort')}{' '}
      <Link
        href="/guide/brands/ad-disclosure"
        target="_blank"
        className="whitespace-nowrap text-neutral-900 underline underline-offset-4"
      >
        {t('guideLink')}
      </Link>
    </Notice>
  );
}
