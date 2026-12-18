import { getTranslations, setRequestLocale } from 'next-intl/server';

import { ReceivedInvites } from '@/features/connect-brand';
import { getMyBrandLinks, readMyJoinRequests } from '@/entities/org/server';
import { getViewer } from '@/entities/viewer';
import { Link, redirect, type Locale } from '@/shared/i18n';
import { loginHref } from '@/shared/lib';
import { Badge, buttonStyles, Card, PageContainer } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string }>;
}

// 기존 브랜드에 합류 요청을 보낸 회사 사람의 승인 대기 안내. 수락되면 스튜디오로 안내한다. 쿠키를 읽으므로 <Suspense> 안에서 쓴다.
export async function BrandPendingPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const typedLocale = locale as Locale;

  const viewer = await getViewer();
  if (!viewer) redirect({ href: loginHref('/me/brand-pending'), locale: typedLocale });
  if (viewer?.role !== 'company') redirect({ href: '/', locale: typedLocale });

  const [t, requests, links] = await Promise.all([
    getTranslations('brandPending'),
    readMyJoinRequests(viewer?.id ?? ''),
    getMyBrandLinks(viewer?.id ?? ''),
  ]);
  const joined = requests.some((request) => request.status === 'active');

  return (
    <PageContainer size="narrow" className="flex flex-col gap-6 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
        <p className="text-sm leading-relaxed text-neutral-600">{t('intro')}</p>
      </div>
      {links.invites.length > 0 && (
        <section aria-labelledby="pending-invites" className="flex flex-col gap-3">
          <h2 id="pending-invites" className="text-base font-semibold text-neutral-900">
            {t('invitesTitle')}
          </h2>
          <ReceivedInvites initial={links.invites} />
        </section>
      )}
      {requests.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {requests.map((request) => (
            <li key={request.orgName}>
              <Card className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-neutral-900">{request.orgName}</span>
                <Badge>{request.status === 'active' ? t('accepted') : t('waiting')}</Badge>
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-neutral-600">{t('empty')}</p>
      )}
      <Link href={joined ? '/studio/jobs' : '/'} className={buttonStyles({ variant: 'primary' })}>
        {joined ? t('acceptedCta') : t('home')}
      </Link>
    </PageContainer>
  );
}
