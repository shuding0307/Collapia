export const PHOTO_MAX = 3;
export const NOTE_MAX = 500;
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const PHOTO_MAX_BYTES = 10 * 1024 * 1024;

// 계정 링크는 허용 SNS(TikTok·Instagram·YouTube)의 https 주소만 (policy/collaboration 제출과 확인)
const SOCIAL_HOSTS = ['tiktok.com', 'instagram.com', 'youtube.com', 'youtu.be'];

export function isSocialLink(value: string) {
  try {
    const url = new URL(value.trim());
    const host = url.hostname.replace(/^www\./, '').replace(/^m\./, '');
    return (
      url.protocol === 'https:' &&
      SOCIAL_HOSTS.some((item) => host === item || host.endsWith(`.${item}`))
    );
  } catch {
    return false;
  }
}
