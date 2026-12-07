// GTM dataLayer 로 이벤트를 보낸다 (GTM 이 없으면 쌓이기만 하고 아무 일도 없다).
// 개인정보(이름 · 이메일 · 회사명 등)는 절대 넣지 않는다. 이벤트 목록은 docs/architecture/SECURITY.md 8장.
type DataLayerEvent = { event: string } & Record<string, string | number | boolean>;

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

export function pushDataLayerEvent(payload: DataLayerEvent) {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer ?? [];
  window.dataLayer.push(payload);
}
