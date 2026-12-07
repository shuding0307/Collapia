import { ArrowLeft } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { PRE_REGISTER_PATHS } from '@/shared/config/prelaunch';
import { Link } from '@/shared/i18n';
import { PageContainer } from '@/shared/ui';

type Role = 'creator' | 'brand';

interface Props {
  role: Role;
  children: React.ReactNode;
}

const OTHER_ROLE: Record<Role, Role> = { creator: 'brand', brand: 'creator' };

// 사전 신청 폼 화면의 틀: 처음 화면으로 · 머리말(분류 · 제목 · 소개) · 폼 카드 · 다른 폼으로 가는 링크.
export async function PreRegisterShell({ role, children }: Props) {
  const t = await getTranslations('preRegister');

  return (
    <PageContainer size="medium" className="flex flex-col gap-8 py-10 break-keep md:py-16">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 self-start rounded-md text-sm text-neutral-600 hover:text-neutral-900"
      >
        <ArrowLeft aria-hidden size={16} strokeWidth={1.5} />
        {t('backToLanding')}
      </Link>
      <header className="flex flex-col gap-3">
        <p className="text-sm font-medium text-accent">{t(`${role}.eyebrow`)}</p>
        <h1 className="text-3xl leading-tight font-semibold tracking-tight text-neutral-900 md:text-4xl">
          {t(`${role}.title`)}
        </h1>
        <p className="max-w-xl text-base leading-relaxed text-neutral-600 md:text-lg">
          {t(`${role}.lead`)}
        </p>
      </header>
      <div className="rounded-card border border-neutral-200 bg-neutral-0 p-6 md:p-8">
        {children}
      </div>
      <p className="text-sm text-neutral-600">
        {t(`${role}.switchPrompt`)}{' '}
        <Link
          href={PRE_REGISTER_PATHS[OTHER_ROLE[role]]}
          className="font-medium text-accent underline underline-offset-2 hover:text-accent-hover"
        >
          {t(`${role}.switchLink`)}
        </Link>
      </p>
    </PageContainer>
  );
}
