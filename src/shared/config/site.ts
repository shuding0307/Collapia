// 사이트의 대표 주소 (공유 미리보기 · canonical · hreflang 의 기준). 운영은 NEXT_PUBLIC_SITE_URL 에 https://도메인 을 넣는다.
// 비어 있으면 Vercel 운영 주소, 그것도 없으면 로컬 주소를 쓴다. 미리보기 배포가 운영 주소를 가리키지 않게 한다.
export function getSiteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');
  if (explicit) return explicit;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  return vercel ? `https://${vercel}` : 'http://localhost:3000';
}

export const SITE_NAME = 'COLLAPIA';
