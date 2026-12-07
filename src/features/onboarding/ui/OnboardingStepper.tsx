import { useTranslations } from 'next-intl';

import { StepIndicator } from '@/shared/ui';

import type { OnboardingRole } from '../model/types';

interface Props {
  /** 역할을 고르기 전이면 비워 둔다 */
  role?: OnboardingRole;
  current: 'account' | 'role' | 'info';
}

const CURRENT_INDEX = { account: 0, role: 1, info: 2 } as const;

// 가입 → 역할 선택 → 기본 정보. 회사만 마지막에 인증 단계가 하나 더 있다 (spec/onboarding.md).
export function OnboardingStepper({ role, current }: Props) {
  const t = useTranslations('onboarding.steps');
  const steps = [t('account'), t('role'), t('info')];
  if (role === 'company') steps.push(t('verify'));
  return <StepIndicator steps={steps} currentIndex={CURRENT_INDEX[current]} label={t('label')} />;
}
