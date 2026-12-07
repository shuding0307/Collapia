import type { SocialPlatform } from '@/entities/creator';
import { isDriveLink } from '@/shared/lib';

const HOSTS: Record<SocialPlatform, string[]> = {
  tiktok: ['tiktok.com'],
  instagram: ['instagram.com'],
  youtube: ['youtube.com', 'youtu.be'],
};

function parseHttps(url: string) {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' ? parsed : null;
  } catch {
    return null;
  }
}

function matchesHost(hostname: string, allowed: string[]) {
  return allowed.some((host) => hostname === host || hostname.endsWith(`.${host}`));
}

// 포트폴리오 링크: TikTok·Instagram·YouTube 영상, SNS 에 없는 영상은 구글 드라이브 (policy/content-and-retention). https 만.
export function classifyPortfolioUrl(url: string): SocialPlatform | 'drive' | null {
  if (isDriveLink(url)) return 'drive';
  const parsed = parseHttps(url);
  if (!parsed) return null;
  return (
    (Object.keys(HOSTS) as SocialPlatform[]).find((platform) =>
      matchesHost(parsed.hostname, HOSTS[platform]),
    ) ?? null
  );
}

// SNS 계정 링크는 고른 플랫폼의 주소여야 한다.
export function isSocialAccountUrl(platform: SocialPlatform, url: string) {
  const parsed = parseHttps(url);
  return parsed !== null && matchesHost(parsed.hostname, HOSTS[platform]);
}
