import { useId } from 'react';

interface Props {
  className?: string;
}

// COLLAPIA 워드마크 (docs/DESIGN.md 7장). 원본·생성기: 프로젝트 brand/logo. 글자는 currentColor, 원은 브랜드 토큰을 따른다.
export function LogoWordmark({ className }: Props) {
  const clipId = useId();
  return (
    <svg
      viewBox="21 38.4 303 43.2"
      className={className}
      role="img"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="currentColor"
        d="M53.31 54.47H62.71C61.73 45.01 54.73 39.65 45.21 39.65C34.66 39.65 26.51 46.92 26.51 60.0C26.51 73.01 34.5 80.34 45.21 80.34C55.93 80.34 61.95 73.07 62.71 66.01L53.31 65.96C52.60 69.84 49.64 72.14 45.38 72.14C39.69 72.14 36.03 67.98 36.03 60.0C36.03 52.28 39.58 47.85 45.43 47.85C49.86 47.85 52.76 50.42 53.31 54.47Z M125.65 79.79H151.57V72.19H134.95V40.20H125.65Z M157.00 79.79H182.92V72.19H166.30V40.20H157.00Z M196.55 79.79 199.23 71.32H213.01L215.69 79.79H225.70L212.30 40.20H199.94L186.49 79.79ZM201.47 64.21 205.96 49.99H206.29L210.77 64.21Z M230.47 79.79H239.77V67.38H246.39C255.46 67.38 261.04 62.02 261.04 53.82C261.04 45.78 255.57 40.20 246.66 40.20H230.47ZM239.77 60.0V47.75H244.69C249.07 47.75 251.42 50.10 251.42 53.82C251.42 57.53 249.07 60.0 244.69 60.0Z M275.60 40.20H266.31V79.79H275.60Z M290.38 79.79 293.06 71.32H306.84L309.52 79.79H319.53L306.13 40.20H293.77L280.32 79.79ZM295.30 64.21 299.79 49.99H300.12L304.60 64.21Z"
      />
      <g transform="translate(56.62204044117647 22.735294117647058) scale(1.1645220588235294)">
        <defs>
          <clipPath id={clipId}>
            <circle cx="26.5" cy="32" r="17" />
          </clipPath>
        </defs>
        <circle cx="37.5" cy="32" r="17" fill="var(--color-brand-light)" />
        <circle cx="26.5" cy="32" r="17" fill="var(--color-accent)" />
        <circle
          cx="37.5"
          cy="32"
          r="17"
          fill="var(--color-brand-deep)"
          clipPath={`url(#${clipId})`}
        />
      </g>
    </svg>
  );
}
