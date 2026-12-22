'use client';

import { ExternalLink, Play, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { getReferenceEmbed } from '../lib/referenceEmbed';
import type { ReferenceVideo } from '../model/types';

interface Props {
  videos: ReferenceVideo[];
}

const linkClass =
  'inline-flex items-center gap-1 text-sm text-neutral-600 underline underline-offset-2 hover:text-neutral-900';

// 레퍼런스 영상 타일 (9:16). 플레이어로 바꿀 수 있는 링크는 타일을 누르면 그 자리에서 플랫폼 플레이어(iframe)가 펼쳐지고
// (2026-12-20, 수현. 세로 플레이어는 Instagram · TikTok 임베드의 최소 너비 약 325px 에 맞춘다), 바꿀 수 없는 링크(TikTok 단축 링크 등)는 새 탭으로 여는 링크로 둔다. 펼치기 전에는 아무것도 불러오지 않는다.
export function ReferenceVideos({ videos }: Props) {
  const t = useTranslations('jobDetail');
  const tJob = useTranslations('job');
  const [openUrls, setOpenUrls] = useState<ReadonlySet<string>>(new Set());
  if (videos.length === 0) return null;

  function toggle(url: string) {
    setOpenUrls((prev) => {
      const next = new Set(prev);
      if (!next.delete(url)) next.add(url);
      return next;
    });
  }

  return (
    <ul className="flex flex-wrap items-start gap-3">
      {videos.map((video, index) => {
        const platform = tJob(`platform.${video.platform}`);
        const embed = getReferenceEmbed(video.platform, video.url);
        const tile = (
          <>
            <Play aria-hidden size={20} strokeWidth={1.5} />
            <span>{t('referenceItem', { n: index + 1 })}</span>
            <span className="text-xs text-neutral-500">{platform}</span>
          </>
        );
        // 펼치기 전 타일은 펼친 플레이어와 같은 크기 · 비율이다 (펼쳐도 자리가 커지거나 줄지 않는다). 새 탭 링크 타일은 작게 둔다.
        const isPortrait = embed?.orientation === 'portrait';
        const sizeClass = isPortrait ? 'w-[21rem] max-w-full' : 'w-full max-w-md';
        const tileClass = `flex w-full flex-col items-center justify-center gap-2 rounded-card border border-neutral-200 bg-neutral-100 text-sm text-neutral-600 transition-colors hover:border-neutral-300 hover:bg-neutral-200 ${
          !embed || isPortrait ? 'aspect-[9/16]' : 'aspect-video'
        }`;

        if (!embed) {
          return (
            <li key={video.url} className="w-36 md:w-44">
              <a
                href={video.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t('referenceOpen', { n: index + 1, platform })}
                className={tileClass}
              >
                {tile}
              </a>
            </li>
          );
        }

        if (!openUrls.has(video.url)) {
          return (
            <li key={video.url} className={sizeClass}>
              <button
                type="button"
                onClick={() => toggle(video.url)}
                aria-expanded={false}
                aria-label={t('referencePlay', { n: index + 1, platform })}
                className={tileClass}
              >
                {tile}
              </button>
            </li>
          );
        }

        return (
          <li key={video.url} className={sizeClass}>
            <div className="flex flex-col gap-2">
              <iframe
                title={t('referencePlayer', { n: index + 1, platform })}
                src={embed.src}
                loading="lazy"
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className={`w-full rounded-card border border-neutral-200 bg-neutral-100 ${
                  isPortrait ? 'aspect-[9/16]' : 'aspect-video'
                }`}
              />
              <div className="flex items-center justify-between gap-3">
                <a href={video.url} target="_blank" rel="noopener noreferrer" className={linkClass}>
                  {t('referenceNewTab')}
                  <ExternalLink aria-hidden size={14} strokeWidth={1.5} />
                </a>
                <button
                  type="button"
                  onClick={() => toggle(video.url)}
                  aria-expanded
                  className={linkClass}
                >
                  <X aria-hidden size={14} strokeWidth={1.5} />
                  {t('referenceClose')}
                </button>
              </div>
              <p className="text-xs text-neutral-500">{t('referenceFail')}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
