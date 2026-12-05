import { useLocale, useTranslations } from 'next-intl';

import { Link } from '@/shared/i18n';
import { Avatar, Tag } from '@/shared/ui';

import type { CreatorSearchCard } from '../model/search';

interface Props {
  creator: CreatorSearchCard;
}

// 06 크리에이터 카드: 사진, 활동명, 국가·언어, 카테고리만. 카드를 누르면 06-1 프로필로 간다.
export function CreatorSearchCardItem({ creator }: Props) {
  const tCategory = useTranslations('editProfile.categories');
  const locale = useLocale();
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });
  const languageNames = new Intl.DisplayNames(locale, { type: 'language' });
  const languages = creator.languages.map((code) => languageNames.of(code) ?? code).join(', ');

  return (
    <Link
      href={`/creators/${creator.id}`}
      className="flex h-full flex-col gap-4 rounded-card border border-neutral-200 bg-neutral-0 p-5 transition-colors hover:border-neutral-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <div className="flex items-center gap-4">
        <Avatar name={creator.displayName} size="lg" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-base font-semibold text-neutral-900">
            {creator.displayName}
          </span>
          <span className="text-sm text-neutral-600">
            {regionNames.of(creator.country) ?? creator.country} · {languages}
          </span>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {creator.categories.map((category) => (
          <Tag key={category}>{tCategory(category)}</Tag>
        ))}
      </div>
    </Link>
  );
}
