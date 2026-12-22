import { Download, ExternalLink, FileText } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { signJobAttachmentUrls } from '@/shared/api/uploads/jobAttachment.server';
import { Card } from '@/shared/ui';

interface Props {
  jobId: string;
}

const linkClass =
  'inline-flex items-center gap-1 text-sm text-neutral-600 underline underline-offset-2 hover:text-neutral-900';

// 공고 첨부 파일 (PDF · 이미지). 보는 사람의 로그인으로 서명 URL (10분)을 만들므로 쿠키를 읽는다 → 호출하는 쪽에서 <Suspense> 로 감싼다.
// 파일은 비공개 버킷이고 Storage 정책이 그 브랜드 멤버와 공개된 공고를 보는 로그인한 사람에게만 URL 을 만들어 준다.
export async function JobAttachments({ jobId }: Props) {
  const supabase = await createSupabaseServerClient();
  const { data: job } = await supabase
    .from('jobs')
    .select('attachment_paths, attachment_names')
    .eq('id', jobId)
    .maybeSingle();
  if (!job || job.attachment_paths.length === 0) return null;

  const items = job.attachment_paths.map((path, index) => ({
    path,
    name: job.attachment_names[index] ?? path,
  }));
  const [t, urls] = await Promise.all([
    getTranslations('jobDetail.attachments'),
    signJobAttachmentUrls(items),
  ]);

  return (
    <Card as="section" className="flex flex-col gap-4 p-5 md:p-8">
      <h2 className="text-lg font-semibold text-neutral-900">{t('title')}</h2>
      <ul className="flex flex-col gap-3">
        {items.map((item, index) => {
          const url = urls[index];
          return (
            <li
              key={item.path}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1"
            >
              <span className="inline-flex min-w-0 items-center gap-2 text-sm text-neutral-900">
                <FileText aria-hidden size={16} strokeWidth={1.5} className="shrink-0" />
                <span className="truncate">{item.name}</span>
              </span>
              {url?.open ? (
                <span className="flex items-center gap-4">
                  <a
                    href={url.open}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClass}
                  >
                    {t('open')}
                    <ExternalLink aria-hidden size={14} strokeWidth={1.5} />
                  </a>
                  {url.download && (
                    <a href={url.download} className={linkClass}>
                      {t('download')}
                      <Download aria-hidden size={14} strokeWidth={1.5} />
                    </a>
                  )}
                </span>
              ) : (
                <span className="text-xs text-neutral-500">{t('unavailable')}</span>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
