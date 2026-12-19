'use client';

import { createContext, useContext, useId, useState } from 'react';

import { cn } from '@/shared/lib';

type Role = 'creator' | 'brand';

const ROLES: Role[] = ['creator', 'brand'];

interface TabsContext {
  role: Role;
  setRole: (role: Role) => void;
  baseId: string;
  label: string;
  labels: Record<Role, string>;
}

const RoleTabsContext = createContext<TabsContext | null>(null);

// 탭 버튼 줄. 각 패널의 히어로(보라색 영역) 안에 놓는다.
export function RoleTabList({ className }: { className?: string }) {
  const ctx = useContext(RoleTabsContext);
  if (!ctx) return null;
  const { role, setRole, baseId, label, labels } = ctx;
  return (
    <div className={cn('flex justify-center', className)}>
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
    </div>
  );
}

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
    <RoleTabsContext.Provider value={{ role, setRole, baseId, label, labels }}>
      {/* 헤더가 고른 탭을 알 수 있게 표시를 남긴다 (사전 신청 모드에서 헤더의 가입·로그인 버튼이 브랜드 탭에서만 보인다) */}
      <div data-landing-role={role}>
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
      </div>
    </RoleTabsContext.Provider>
  );
}
