import { Play } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { ReferenceVideo } from '../model/types';

interface Props {
  videos: ReferenceVideo[];
}

// 레퍼런스 영상 타일 (9:16). 지금은 새 탭으로 여는 링크이고, 플랫폼 플레이어 임베드는 4단계 링크 파이프라인에서 붙인다.
export function ReferenceVideos({ videos }: Props) {
  const t = useTranslations('jobDetail');
  const tJob = useTranslations('job');
  if (videos.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-3">
      {videos.map((video, index) => (
        <li key={video.url} className="w-36 md:w-44">
          <a
            href={video.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t('referenceOpen', {
              n: index + 1,
              platform: tJob(`platform.${video.platform}`),
            })}
            className="flex aspect-[9/16] flex-col items-center justify-center gap-2 rounded-card border border-neutral-200 bg-neutral-100 text-sm text-neutral-600 transition-colors hover:border-neutral-300 hover:bg-neutral-200"
          >
            <Play aria-hidden size={20} strokeWidth={1.5} />
            <span>{t('referenceItem', { n: index + 1 })}</span>
            <span className="text-xs text-neutral-500">{tJob(`platform.${video.platform}`)}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
