import { Building2, Camera, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { isPrelaunchMode } from '@/shared/config/prelaunch';
import { Link } from '@/shared/i18n';

import { openOnboardingRoles, type OnboardingRole } from '../model/types';

const ICONS = { creator: Camera, company: Building2, manager: Users } as const;

// 01-1 역할 선택. 한 번 고르면 바꿀 수 없어서 안내를 함께 보여 준다.
export function RoleCards() {
  const t = useTranslations('onboarding.role');
  return (
    <ul className="grid gap-3 md:grid-cols-3">
      {openOnboardingRoles(isPrelaunchMode()).map((role: OnboardingRole) => {
        const Icon = ICONS[role];
        return (
          <li key={role}>
            <Link
              href={{ pathname: '/onboarding/info', query: { role } }}
              className="flex h-full flex-col gap-3 rounded-card border border-neutral-200 bg-neutral-0 p-5 transition-colors hover:border-neutral-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <Icon aria-hidden size={24} strokeWidth={1.5} className="text-neutral-900" />
              <span className="text-base font-semibold text-neutral-900">
                {t(`options.${role}.title`)}
              </span>
              <span className="text-sm leading-relaxed text-neutral-600">
                {t(`options.${role}.description`)}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
