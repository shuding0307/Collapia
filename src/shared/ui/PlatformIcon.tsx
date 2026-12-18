import type { SVGProps } from 'react';

import type { PlatformKey } from '@/shared/lib';

interface Props extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  platform: PlatformKey;
  size?: number;
}

// 플랫폼 아이콘. lucide 에 브랜드 아이콘이 없어서 lucide 와 같은 선 스타일(24 격자, 선 두께 1.5, 텍스트 색)로 직접 그렸다.
// 장식이라 aria-hidden 이고, 이름은 옆 글자나 부모의 aria-label 이 맡는다.
export function PlatformIcon({ platform, size = 16, ...props }: Props) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {platform === 'instagram' && (
        <>
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.2" cy="6.8" r="0.6" fill="currentColor" />
        </>
      )}
      {platform === 'youtube' && (
        <>
          <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
          <path d="m10 9.5 5 2.5-5 2.5z" />
        </>
      )}
      {platform === 'tiktok' && (
        <path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.4 2.6 2.1 4.2 5 4.5" />
      )}
    </svg>
  );
}
