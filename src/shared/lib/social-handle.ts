// "https://www.tiktok.com/@haneul.ugc" → "@haneul.ugc" (핸들이 없으면 첫 경로, 주소가 아니면 입력 그대로)
export function toSocialHandle(url: string) {
  try {
    const parsed = new URL(url.trim());
    const parts = parsed.pathname.replace(/\/+$/, '').split('/').filter(Boolean);
    return parts.find((part) => part.startsWith('@')) ?? parts[0] ?? parsed.hostname;
  } catch {
    return url;
  }
}
