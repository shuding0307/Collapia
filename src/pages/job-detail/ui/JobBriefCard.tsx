import { getLocale, getTranslations } from 'next-intl/server';

import {
  AdminTranslatedText,
  ShowOriginalButton,
  TranslatableText,
} from '@/features/translate-job-content';
import { ReferenceVideos, type JobDetail } from '@/entities/job';
import { Card, ExpandableText } from '@/shared/ui';

interface Props {
  job: JobDetail;
}

// 브리프 (모바일은 3줄로 접힘) + 레퍼런스 영상.
export async function JobBriefCard({ job }: Props) {
  const [t, locale] = await Promise.all([getTranslations('jobDetail'), getLocale()]);
  const translatedLang = locale === 'ko' ? 'ko' : 'en';
  const brief = job.adminOriginal ? (
    <AdminTranslatedText
      translated={job.brief}
      translatedLang={job.contentLang}
      original={job.adminOriginal.brief}
      originalLang={job.adminOriginal.lang}
    />
  ) : job.translation ? (
    <TranslatableText
      original={job.brief}
      originalLang={job.contentLang}
      translated={job.translation.brief}
      translatedLang={translatedLang}
    />
  ) : (
    job.brief
  );

  return (
    <Card as="section" className="flex flex-col gap-5 p-5 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-neutral-900">{t('brief')}</h2>
        {job.adminOriginal && <ShowOriginalButton />}
      </div>
      <ExpandableText
        moreLabel={t('expand.more')}
        lessLabel={t('expand.less')}
        className="leading-relaxed whitespace-pre-line text-neutral-700"
      >
        {brief}
      </ExpandableText>
      {job.referenceVideos.length > 0 && (
        <div className="flex flex-col gap-3">
          <h3 className="font-semibold text-neutral-900">{t('references')}</h3>
          <ReferenceVideos videos={job.referenceVideos} />
        </div>
      )}
    </Card>
  );
}
