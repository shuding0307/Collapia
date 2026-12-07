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
      <PageContainer className="pt-10 md:pt-12">
        <div
          role="tablist"
          aria-label={label}
          className="inline-flex gap-1 rounded-control border border-neutral-200 bg-neutral-100 p-1"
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
                  'h-10 rounded-control px-4 text-[15px] transition-colors',
                  isActive
                    ? 'bg-neutral-0 font-semibold text-neutral-900 ring-1 ring-neutral-200'
                    : 'font-medium text-neutral-500 hover:text-neutral-900',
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
