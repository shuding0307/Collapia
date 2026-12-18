'use client';

import { useId, useState } from 'react';

import { PageContainer } from '@/shared/ui';
import { cn } from '@/shared/lib';

type Role = 'creator' | 'brand';

const ROLES: Role[] = ['creator', 'brand'];

interface Props {
  label: string;
  labels: Record<Role, string>;
  creator: React.ReactNode;
  brand: React.ReactNode;
}

// 크리에이터 / 브랜드 안내를 바꾸는 탭. 두 패널 모두 서버에서 그려 두고(SEO), 고르지 않은 쪽은 hidden 으로 숨긴다.
export function LandingRoleTabs({ label, labels, creator, brand }: Props) {
  const [role, setRole] = useState<Role>('creator');
  const baseId = useId();
  const panels: Record<Role, React.ReactNode> = { creator, brand };

  return (
    <>
      <PageContainer className="flex justify-center pt-8">
        <div
          role="tablist"
          aria-label={label}
          className="inline-flex gap-1 rounded-full border border-brand-light bg-neutral-0 p-1"
        >
          {ROLES.map((value) => {
            const isActive = value === role;
            return (
              <button
                key={value}
                type="button"
                role="tab"
                id={`${baseId}-${value}-tab`}
                aria-selected={isActive}
                aria-controls={`${baseId}-${value}-panel`}
                onClick={() => setRole(value)}
                className={cn(
                  'h-10 rounded-full px-4 text-[15px] transition-colors md:px-5',
                  isActive
                    ? 'bg-accent font-semibold text-neutral-0'
                    : 'font-medium text-neutral-600 hover:text-brand-deep',
                )}
              >
                {labels[value]}
              </button>
            );
          })}
        </div>
      </PageContainer>
      {ROLES.map((value) => (
        <div
          key={value}
          role="tabpanel"
          id={`${baseId}-${value}-panel`}
          aria-labelledby={`${baseId}-${value}-tab`}
          hidden={value !== role}
        >
          {panels[value]}
        </div>
      ))}
    </>
  );
}
