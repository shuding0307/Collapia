import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { ImageResponse } from 'next/og';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';

import { routing } from '@/shared/i18n';

// 링크를 공유했을 때 뜨는 대표 이미지 (카카오톡 · 슬랙 · 페이스북 · 트위터 공통, 1200x630). 모든 화면의 기본값이다.
// 글자는 Pretendard 를 직접 읽어 그린다 (한글 글리프가 필요해서 assets/fonts 에 둔다).
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const requested = (await params).locale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  const [font, wordmark] = await Promise.all([
    readFile(join(process.cwd(), 'assets/fonts/Pretendard-Bold.otf')),
    readFile(join(process.cwd(), 'public/brand/collapia-wordmark.svg'), 'utf8'),
  ]);
  const logo = `data:image/svg+xml;base64,${Buffer.from(wordmark).toString('base64')}`;

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 40,
        padding: '0 96px',
        background: '#ffffff',
        fontFamily: 'Pretendard',
      }}
    >
      <img src={logo} width={522} height={180} alt="" style={{ marginLeft: -40 }} />
      <div
        style={{
          display: 'flex',
          fontSize: 44,
          fontWeight: 700,
          color: '#12161d',
          lineHeight: 1.35,
        }}
      >
        {t('description')}
      </div>
    </div>,
    { ...size, fonts: [{ name: 'Pretendard', data: font, style: 'normal', weight: 700 }] },
  );
}
