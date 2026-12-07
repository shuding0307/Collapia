import Script from 'next/script';

import { getGtmId } from '@/shared/config/analytics';

// Google Tag Manager (GA4 는 GTM 컨테이너 안에서 연결). NEXT_PUBLIC_GTM_ID 가 없으면 그리지 않는다.
// 하이드레이션 뒤에 불러와서(afterInteractive) 정적 렌더링 · 첫 화면 속도에 영향을 주지 않는다.
export function GoogleTagManager() {
  const gtmId = getGtmId();
  if (!gtmId) return null;

  return (
    <>
      <Script id="gtm-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});`}
      </Script>
      <Script
        id="gtm-script"
        strategy="afterInteractive"
        src={`https://www.googletagmanager.com/gtm.js?id=${gtmId}`}
      />
    </>
  );
}
