// Cloudflare Turnstile 사이트 키 (브라우저에 노출돼도 되는 값). 비워 두면 위젯을 안 그리고 토큰도 안 보낸다 (Supabase 쪽 CAPTCHA 도 꺼 둔 상태).
// Next 가 빌드 때 문자열로 바꿔 넣으므로 process.env 를 직접 참조한다.
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || undefined;
