import type { MetadataRoute } from 'next';

// 웹 앱 매니페스트: iPhone 은 홈 화면에 추가한 앱에서만 푸시를 받는다 (NOTIFICATIONS 1-2장).
// 색은 docs/DESIGN.md 의 페이지 배경(중립 50)과 포인트 색(accent)이다. 매니페스트는 토큰을 못 써서 값을 적는다.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'COLLAPIA',
    short_name: 'COLLAPIA',
    start_url: '/',
    display: 'standalone',
    background_color: '#F7F8FA',
    theme_color: '#6D42F5',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  };
}
