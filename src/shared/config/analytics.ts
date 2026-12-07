// Google Tag Manager 컨테이너 ID (GA4 는 GTM 안에서 설정한다). 비어 있으면 아무 스크립트도 넣지 않는다.
// NEXT_PUBLIC_ 값이라 빌드 때 코드에 들어간다. 로컬 · 미리보기에서는 비워 두어 통계에 섞이지 않게 한다.
export function getGtmId() {
  const id = process.env.NEXT_PUBLIC_GTM_ID?.trim();
  return id && /^GTM-[A-Z0-9]+$/.test(id) ? id : null;
}
