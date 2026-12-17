import type { Metadata } from 'next';

import { SITE_NAME } from '../config/site';
import { routing } from '../i18n/routing';

const OG_LOCALE = { ko: 'ko_KR', en: 'en_US' } as const;

interface Options {
  locale: string;
  /** 언어 접두사를 뺀 경로 ("/" · "/jobs/abc") */
  path: string;
  title?: string;
  description?: string;
}

// 공유 미리보기 · 검색 결과에 맞게 줄바꿈을 접고 길이를 줄인 설명
export function snippet(text: string | null | undefined, max = 140) {
  const flat = (text ?? '').replace(/\s+/g, ' ').trim();
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat;
}

function localizedPath(locale: string, path: string) {
  const prefix = locale === routing.defaultLocale ? '' : `/${locale}`;
  return path === '/' ? prefix || '/' : `${prefix}${path}`;
}

// 검색 · 공유용 메타: canonical, 언어별 주소(hreflang), 공유 미리보기(Open Graph · 트위터 카드).
// openGraph 를 직접 지정한 화면은 파일 기반 공유 이미지(app/[locale]/opengraph-image.tsx)를 물려받지 못해서 여기서 같은 이미지를 명시한다.
// 상대 주소는 루트 metadataBase 로 풀린다.
export function pageMetadata({ locale, path, title, description }: Options): Metadata {
  const languages = Object.fromEntries(
    routing.locales.map((value) => [value, localizedPath(value, path)]),
  );
  const url = localizedPath(locale, path);
  const image = {
    url: localizedPath(locale, '/opengraph-image'),
    width: 1200,
    height: 630,
    alt: SITE_NAME,
  };
  const known = locale in OG_LOCALE ? OG_LOCALE[locale as keyof typeof OG_LOCALE] : undefined;
  return {
    ...(title ? { title } : {}),
    ...(description ? { description } : {}),
    alternates: {
      canonical: url,
      languages: { ...languages, 'x-default': localizedPath(routing.defaultLocale, path) },
    },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      url,
      locale: known,
      images: [image],
      ...(title ? { title } : {}),
      ...(description ? { description } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      images: [image.url],
      ...(title ? { title } : {}),
      ...(description ? { description } : {}),
    },
  };
}
