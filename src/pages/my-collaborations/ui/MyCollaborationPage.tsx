import { ArrowLeft } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { getCreatorCollaboration } from '@/entities/collaboration/server';
import { getViewer } from '@/entities/viewer';
import { Link, redirect, type Locale } from '@/shared/i18n';
import { loginHref } from '@/shared/lib';
import { PageContainer } from '@/shared/ui';
import { CollaborationWorkspace } from '@/widgets/collaboration-workspace';

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

// 15 협업 상세 · 웜업 진행. 협업의 크리에이터 본인만 볼 수 있다. params · 쿠키를 읽으므로 호출하는 쪽의 <Suspense> 안에서 쓴다.
export async function MyCollaborationPage({ params }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale as Locale);
  const typedLocale = locale as Locale;

  const viewer = await getViewer();
  if (!viewer) redirect({ href: loginHref(`/me/collaborations/${id}`), locale: typedLocale });
  if (viewer?.role !== 'creator') redirect({ href: '/', locale: typedLocale });
  if (!viewer) return null;

  const [t, collaboration] = await Promise.all([
    getTranslations('myCollabs.detail'),
    getCreatorCollaboration(id, {
      id: viewer.id,
      handle: viewer.profileHref?.split('/').pop() ?? '',
    }),
  ]);
  if (!collaboration) notFound();

  return (
    <PageContainer size="wide" className="flex flex-col gap-4">
      <Link
        href="/me/collaborations"
        className="inline-flex w-fit items-center gap-1 text-sm text-neutral-600 underline underline-offset-4 hover:text-neutral-900"
      >
        <ArrowLeft aria-hidden size={14} strokeWidth={1.5} />
        {t('back')}
      </Link>
      <CollaborationWorkspace key={collaboration.id} initial={collaboration} />
    </PageContainer>
  );
}
