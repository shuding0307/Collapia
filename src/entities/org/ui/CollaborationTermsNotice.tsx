import { useTranslations } from 'next-intl';

import { Notice } from '@/shared/ui';

interface Props {
  /** full: 가입 때 전체 고지, short: 공고 게시 때 짧은 고지 */
  variant?: 'full' | 'short';
}

// 회사·매니저에게 "표준 협업 조건 동의가 필요하고 COLLAPIA 는 계약 당사자가 아님"을 알리는 고지 박스 (policy/collaboration-agreement).
export function CollaborationTermsNotice({ variant = 'full' }: Props) {
  const t = useTranslations('brandTerms.notice');
  return <Notice title={t('title')}>{t(variant === 'full' ? 'body' : 'bodyShort')}</Notice>;
}
