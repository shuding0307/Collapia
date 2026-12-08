import { getLocale, getTranslations, setRequestLocale } from 'next-intl/server';

import type { FeedbackStatus } from '@/entities/feedback';
import { listMyFeedback } from '@/entities/feedback/server';
import { getViewer } from '@/entities/viewer';
import { SendFeedbackButton } from '@/features/send-feedback';
import { redirect, type Locale } from '@/shared/i18n';
import { Badge, Card, EmptyState, PageContainer, PageHeader, type BadgeTone } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string }>;
}

const STATUS_TONE: Record<FeedbackStatus, BadgeTone> = {
  new: 'neutral',
  reviewing: 'warning',
  planned: 'accent',
  done: 'success',
  closed: 'neutral',
};

// 내가 보낸 의견: 보낸 의견의 처리 상태와 운영팀 답변을 본다 (spec/feedback.md 1장). 관리자는 의견함(A7)을 쓴다.
// 쿠키를 읽으므로 호출하는 쪽의 <Suspense> 안에서 쓴다.
export async function MyFeedbackPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);

  const viewer = await getViewer();
  if (!viewer) redirect({ href: '/login?next=/me/feedback', locale: locale as Locale });
  if (viewer?.role === 'admin') redirect({ href: '/admin/feedback', locale: locale as Locale });
  if (!viewer) return null;

  const [t, activeLocale, items] = await Promise.all([
    getTranslations('myFeedback'),
    getLocale(),
    listMyFeedback(viewer.id),
  ]);
  const formatDay = (day: string) =>
    new Intl.DateTimeFormat(activeLocale, { dateStyle: 'medium', timeZone: 'UTC' }).format(
      new Date(`${day}T00:00:00Z`),
    );

  return (
    <PageContainer size="medium" className="flex flex-col gap-6">
      <PageHeader title={t('title')} description={t('subtitle')} action={<SendFeedbackButton />} />
      {items.length === 0 ? (
        <EmptyState title={t('empty.title')} description={t('empty.description')} />
      ) : (
        <ul className="flex flex-col gap-4">
          {items.map((item) => (
            <li key={item.id}>
              <Card as="article" className="flex flex-col gap-3 p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>{t(`kinds.${item.kind}`)}</Badge>
                  <Badge tone={STATUS_TONE[item.status]}>{t(`statuses.${item.status}`)}</Badge>
                  <span className="text-sm text-neutral-500 tabular-nums md:ml-auto">
                    {formatDay(item.createdOn)}
                  </span>
                </div>
                <p className="text-sm leading-relaxed whitespace-pre-wrap text-neutral-900">
                  {item.body}
                </p>
                {item.screenshotCount > 0 && (
                  <p className="text-xs text-neutral-500">
                    {t('screenshots', { count: item.screenshotCount })}
                  </p>
                )}
                {item.replies.length > 0 ? (
                  <ul className="flex flex-col gap-2 border-t border-neutral-200 pt-3">
                    {item.replies.map((reply) => (
                      <li key={reply.id} className="flex flex-col gap-1 text-sm">
                        <span className="text-xs text-neutral-500">
                          {t('replyFrom', { date: formatDay(reply.at) })}
                        </span>
                        <span className="whitespace-pre-wrap text-neutral-900">{reply.text}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="border-t border-neutral-200 pt-3 text-sm text-neutral-500">
                    {t('noReply')}
                  </p>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </PageContainer>
  );
}
