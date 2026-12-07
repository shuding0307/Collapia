'use client';

import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import type { PortfolioItem } from '@/entities/creator';
import { Link } from '@/shared/i18n';
import { cn } from '@/shared/lib';
import { buttonStyles } from '@/shared/ui';

import { useApplyForm } from '../model/ApplyFormContext';
import { MAX_PORTFOLIO_ITEMS } from '../model/application-input';

interface Props {
  items: PortfolioItem[];
}

// 포트폴리오에서 최대 3개 고르기. 9:16 타일을 누르면 선택된다.
export function PortfolioPicker({ items }: Props) {
  const t = useTranslations('apply.portfolio');
  const { initial, fieldErrors } = useApplyForm();
  const [selected, setSelected] = useState(initial.portfolioIds);
  const isFull = selected.length >= MAX_PORTFOLIO_ITEMS;

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3 text-sm text-neutral-600">
        <p>{t('empty')}</p>
        <Link href="/me/profile" className={buttonStyles({ size: 'sm' })}>
          {t('emptyAction')}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="grid grid-cols-3 gap-3 md:grid-cols-4">
        {items.map((item) => {
          const isSelected = selected.includes(item.id);
          return (
            <li key={item.id}>
              <label
                className={cn(
                  'flex cursor-pointer flex-col gap-2',
                  !isSelected && isFull && 'cursor-not-allowed opacity-50',
                )}
              >
                <input
                  type="checkbox"
                  name="portfolio"
                  value={item.id}
                  checked={isSelected}
                  disabled={!isSelected && isFull}
                  onChange={() =>
                    setSelected((prev) =>
                      prev.includes(item.id)
                        ? prev.filter((id) => id !== item.id)
                        : [...prev, item.id],
                    )
                  }
                  className="peer sr-only"
                />
                <span
                  className={cn(
                    'relative flex aspect-[9/16] items-center justify-center rounded-control border bg-neutral-100 text-sm text-neutral-500 transition-colors',
                    'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent',
                    isSelected
                      ? 'border-2 border-accent bg-accent-subtle text-accent'
                      : 'border-neutral-200',
                  )}
                >
                  {isSelected ? (
                    <span className="inline-flex items-center gap-1">
                      <Check aria-hidden size={16} strokeWidth={1.5} />
                      {t('selected')}
                    </span>
                  ) : (
                    t('thumbnail')
                  )}
                </span>
                <span className="text-sm text-neutral-900">{item.title}</span>
              </label>
            </li>
          );
        })}
      </ul>
      {isFull && (
        <p className="text-xs text-neutral-500">
          {t('limitReached', { max: MAX_PORTFOLIO_ITEMS })}
        </p>
      )}
      {fieldErrors.portfolio && (
        <p role="alert" className="text-xs text-danger">
          {fieldErrors.portfolio}
        </p>
      )}
    </div>
  );
}
