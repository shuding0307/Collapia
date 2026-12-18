import { useLocale } from 'next-intl';

import { useLanguageLabel } from '@/shared/i18n';
import { Avatar } from '@/shared/ui';

import type { CreatorSummary } from '../model/types';

interface Props {
  creator: Pick<CreatorSummary, 'name' | 'country' | 'languages'>;
  /** 국가·언어 뒤에 이어 붙일 것 (얼굴 노출, 프로필 링크 등) */
  meta?: React.ReactNode;
  /** 오른쪽 (상태 배지) */
  trailing?: React.ReactNode;
}

// 상세 패널 맨 위의 크리에이터 머리글: 아바타, 활동명, 국가·언어.
export function CreatorPanelHeader({ creator, meta, trailing }: Props) {
  const locale = useLocale();
  const languageLabel = useLanguageLabel();
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });

  return (
    <div className="flex items-center gap-3">
      <Avatar name={creator.name} size="lg" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-base font-semibold text-neutral-900">{creator.name}</p>
        <p className="text-sm text-neutral-600">
          {regionNames.of(creator.country) ?? creator.country} ·{' '}
          {creator.languages.map((code) => languageLabel(code)).join(', ')}
          {meta && <> · {meta}</>}
        </p>
      </div>
      {trailing}
    </div>
  );
}
