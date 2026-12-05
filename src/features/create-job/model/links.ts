import { isDriveLink } from '@/shared/lib';

const SOCIAL_HOSTS = ['tiktok.com', 'instagram.com', 'youtube.com', 'youtu.be'];

// 레퍼런스 영상 링크: TikTok·Instagram·YouTube, SNS 에 없으면 구글 드라이브 (https 만, policy/content-and-retention).
export function classifyVideoLink(url: string): 'social' | 'drive' | null {
  if (isDriveLink(url)) return 'drive';
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:') return null;
    return SOCIAL_HOSTS.some(
      (host) => parsed.hostname === host || parsed.hostname.endsWith(`.${host}`),
    )
      ? 'social'
      : null;
  } catch {
    return null;
  }
}
